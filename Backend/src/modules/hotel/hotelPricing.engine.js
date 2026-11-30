import {
  Hotel,
  HotelPricingRule,
  RoomInventory,
  RoomType,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  addMoney,
  multiplyMoney,
  percentageOfMoney,
  roundMoney,
} from "../../utils/money.js";

export const toUtcMidnight = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0)
  );
};

export const enumerateStayNights = (checkIn, checkOut) => {
  const start = toUtcMidnight(checkIn);
  const end = toUtcMidnight(checkOut);
  if (end <= start) {
    throw new ApiError(400, "checkOut date must be after checkIn date");
  }

  const nights = [];
  const cursor = new Date(start);
  while (cursor < end) {
    nights.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
};

const TIER_PRIORITY = { HOLIDAY: 30, SEASONAL: 20, WEEKEND: 10 };

const resolveNightRate = ({ date, roomType, inventoryDoc, pricingRules }) => {
  if (inventoryDoc?.priceOverride !== null && inventoryDoc?.priceOverride !== undefined) {
    return roundMoney(inventoryDoc.priceOverride);
  }

  const matching = pricingRules.filter((r) => {
    if (r.roomTypeId && r.roomTypeId.toString() !== roomType._id.toString()) {
      return false;
    }
    if (r.effectiveFrom && date < toUtcMidnight(r.effectiveFrom)) return false;
    if (r.effectiveTo && date > toUtcMidnight(r.effectiveTo)) return false;
    if (
      Array.isArray(r.applicableDays) &&
      r.applicableDays.length > 0 &&
      !r.applicableDays.includes(date.getUTCDay())
    ) {
      return false;
    }
    return true;
  });

  if (matching.length > 0) {
    matching.sort((a, b) => {
      const tierDiff =
        (TIER_PRIORITY[b.pricingTier] || 0) -
        (TIER_PRIORITY[a.pricingTier] || 0);
      if (tierDiff !== 0) return tierDiff;
      return (b.roomTypeId ? 1 : 0) - (a.roomTypeId ? 1 : 0);
    });
    return roundMoney(matching[0].nightlyRateOverride);
  }

  return roundMoney(roomType.basePricePerNight);
};

export const calculateHotelStayAvailabilityAndPrice = async ({
  hotelId,
  roomTypeId,
  checkIn,
  checkOut,
  rooms = 1,
  adults = 2,
  children = 0,
  extraAdults = 0,
  extraChildren = 0,
  extraBeds = 0,
  mealPlan = "ROOM_ONLY",
}) => {
  const hotel = await Hotel.findOne({
    _id: hotelId,
    status: "APPROVED",
    isActive: true,
    deletedAt: null,
  });
  if (!hotel) {
    throw new ApiError(404, "Approved active hotel not found");
  }

  const roomType = await RoomType.findOne({
    _id: roomTypeId,
    hotelId: hotel._id,
    isActive: true,
    deletedAt: null,
  });
  if (!roomType) {
    throw new ApiError(404, "Active room type not found for this hotel");
  }

  if (adults > roomType.maxAdults * rooms) {
    throw new ApiError(
      400,
      `Adults (${adults}) exceed room capacity (${roomType.maxAdults * rooms})`
    );
  }
  if (children > roomType.maxChildren * rooms) {
    throw new ApiError(
      400,
      `Children (${children}) exceed room capacity (${roomType.maxChildren * rooms})`
    );
  }

  const nights = enumerateStayNights(checkIn, checkOut);
  const numberOfNights = nights.length;

  const inventoryDocs = await RoomInventory.find({
    roomTypeId: roomType._id,
    date: { $in: nights },
  });

  const invByIso = new Map(
    inventoryDocs.map((doc) => [doc.date.toISOString(), doc])
  );

  for (let i = 0; i < nights.length; i += 1) {
    const nightDate = nights[i];
    const inv = invByIso.get(nightDate.toISOString());
    if (!inv) {
      return {
        available: false,
        reason: `No inventory configured for ${nightDate.toISOString().slice(0, 10)}`,
      };
    }
    if (inv.availableRooms < rooms) {
      return {
        available: false,
        reason: `Insufficient rooms on ${nightDate.toISOString().slice(0, 10)} (${inv.availableRooms} available, ${rooms} requested)`,
      };
    }
    if (numberOfNights < (inv.minStayNights || 1)) {
      return {
        available: false,
        reason: `Minimum stay of ${inv.minStayNights} night(s) required`,
      };
    }
    if (numberOfNights > (inv.maxStayNights || 365)) {
      return {
        available: false,
        reason: `Maximum stay of ${inv.maxStayNights} night(s) exceeded`,
      };
    }
    if (i === 0 && inv.closedToArrival) {
      return { available: false, reason: "Hotel is closed to arrival on check-in date" };
    }
    if (i === nights.length - 1 && inv.closedToDeparture) {
      return { available: false, reason: "Hotel is closed to departure on check-out date" };
    }
  }

  const pricingRules = await HotelPricingRule.find({
    hotelId: hotel._id,
    isActive: true,
  });

  let totalRoomCharge = 0;
  const nightlyRates = [];
  for (const nightDate of nights) {
    const inv = invByIso.get(nightDate.toISOString());
    const rate = resolveNightRate({
      date: nightDate,
      roomType,
      inventoryDoc: inv,
      pricingRules,
    });
    const nightTotal = multiplyMoney(rate, rooms);
    totalRoomCharge = addMoney(totalRoomCharge, nightTotal);
    nightlyRates.push({
      date: nightDate.toISOString().slice(0, 10),
      ratePerRoom: rate,
      rooms,
      subtotal: nightTotal,
    });
  }

  let mealCharges = 0;
  if (mealPlan && mealPlan !== "ROOM_ONLY") {
    const planOption = (roomType.mealPlans || []).find(
      (m) => m.plan === mealPlan
    );
    if (!planOption) {
      throw new ApiError(400, `Meal plan ${mealPlan} is not offered for this room`);
    }
    mealCharges = multiplyMoney(
      multiplyMoney(planOption.pricePerNight, numberOfNights),
      rooms
    );
  }

  const extraGuestCharges = addMoney(
    multiplyMoney(
      multiplyMoney(roomType.extraAdultCharge || 0, extraAdults),
      numberOfNights
    ),
    multiplyMoney(
      multiplyMoney(roomType.extraChildCharge || 0, extraChildren),
      numberOfNights
    ),
    extraBeds > 0
      ? roomType.extraBedAvailable
        ? multiplyMoney(
            multiplyMoney(roomType.extraBedCharge || 0, extraBeds),
            numberOfNights
          )
        : (() => {
            throw new ApiError(400, "Extra bed is not available for this room");
          })()
      : 0
  );

  const additionalFees = multiplyMoney(
    multiplyMoney(roomType.additionalFeePerNight || 0, numberOfNights),
    rooms
  );

  const subtotalBeforeTax = addMoney(
    totalRoomCharge,
    mealCharges,
    extraGuestCharges,
    additionalFees
  );

  const gstPercentage = roomType.taxConfig?.gstEnabled
    ? Number(roomType.taxConfig.gstPercentage || 0)
    : 0;
  const taxes =
    gstPercentage > 0
      ? percentageOfMoney(subtotalBeforeTax, gstPercentage)
      : 0;

  const totalPayableAmount = addMoney(subtotalBeforeTax, taxes);

  return {
    available: true,
    currency: "INR",
    numberOfNights,
    rooms,
    averageRoomRatePerNight: roundMoney(
      totalRoomCharge / (numberOfNights * rooms)
    ),
    nightlyRates,
    breakdown: {
      roomCharge: totalRoomCharge,
      mealPlan,
      mealCharges,
      extraGuestCharges,
      additionalFees,
      subtotalBeforeTax,
      taxes,
      gstPercentage,
      totalPayableAmount,
    },
  };
};
