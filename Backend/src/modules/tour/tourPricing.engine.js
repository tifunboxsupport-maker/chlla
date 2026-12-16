import {
  AccommodationCategory,
  RoomCategory,
  TourAddon,
  TourPackage,
  TourPricing,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  addMoney,
  multiplyMoney,
  percentageOfMoney,
  roundMoney,
} from "../../utils/money.js";

const LEGACY_ROOM_CAPACITY = { SINGLE: 1, TWIN: 2, TRIPLE: 3, QUAD: 4 };

const computeUnitCharge = ({
  unitPrice,
  pricingUnit = "PER_BOOKING",
  quantity = 1,
  payingTravellers = 1,
  roomsNeeded = 1,
  durationDays = 1,
}) => {
  const safePrice = Number(unitPrice || 0);
  const safeQty = Math.max(1, Number(quantity || 1));
  switch (pricingUnit) {
    case "PER_PERSON":
      return multiplyMoney(safePrice, Math.max(1, payingTravellers) * safeQty);
    case "PER_ROOM":
      return multiplyMoney(safePrice, Math.max(1, roomsNeeded) * safeQty);
    case "PER_DAY":
      return multiplyMoney(safePrice, Math.max(1, durationDays) * safeQty);
    case "PER_VEHICLE":
    case "PER_BOOKING":
    default:
      return multiplyMoney(safePrice, safeQty);
  }
};

const TIER_PRIORITY = {
  DATE_SPECIFIC: 50,
  HOLIDAY: 40,
  SEASONAL: 30,
  WEEKEND: 20,
  BASE: 10,
};

export const resolveTourPricingRule = async (tourPackageId, travelDate) => {
  const rules = await TourPricing.find({ tourPackageId, isActive: true });
  if (rules.length === 0) {
    throw new ApiError(404, "No active pricing configured for this tour package");
  }

  const refDate = new Date(travelDate);
  const matching = rules.filter((r) => {
    if (r.effectiveFrom && refDate < new Date(r.effectiveFrom)) return false;
    if (r.effectiveTo && refDate > new Date(r.effectiveTo)) return false;
    if (
      Array.isArray(r.applicableDays) &&
      r.applicableDays.length > 0 &&
      !r.applicableDays.includes(refDate.getUTCDay())
    ) {
      return false;
    }
    return true;
  });

  if (matching.length === 0) {
    throw new ApiError(
      404,
      "No pricing rule applies to the selected travel date"
    );
  }

  matching.sort(
    (a, b) =>
      (TIER_PRIORITY[b.pricingTier] || 0) - (TIER_PRIORITY[a.pricingTier] || 0)
  );
  return matching[0];
};

export const calculateTourPriceEstimate = async (input) => {
  const tour = await TourPackage.findOne({
    _id: input.tourPackageId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  });
  if (!tour) {
    throw new ApiError(404, "Approved published tour package not found");
  }

  const rule = await resolveTourPricingRule(tour._id, input.travelDate);

  const payingTravellers = input.adults + input.children;
  let adultSubtotal = 0;

  if (
    input.adults === 1 &&
    input.children === 0 &&
    rule.singlePersonPrice !== null &&
    rule.singlePersonPrice !== undefined
  ) {
    adultSubtotal = roundMoney(rule.singlePersonPrice);
  } else if (
    input.adults === 2 &&
    input.children === 0 &&
    rule.couplePrice !== null &&
    rule.couplePrice !== undefined
  ) {
    adultSubtotal = roundMoney(rule.couplePrice);
  } else if (
    payingTravellers >= (rule.minGroupSizeForDiscount || 6) &&
    rule.groupPricePerPerson !== null &&
    rule.groupPricePerPerson !== undefined
  ) {
    adultSubtotal = multiplyMoney(rule.groupPricePerPerson, input.adults);
  } else {
    adultSubtotal = multiplyMoney(rule.adultPrice, input.adults);
  }

  const childSubtotal = multiplyMoney(rule.childPrice || 0, input.children);
  const infantSubtotal = multiplyMoney(rule.infantPrice || 0, input.infants);
  const basePrice = addMoney(adultSubtotal, childSubtotal, infantSubtotal);

  let additionalCharges = 0;
  let selectedAccommodationOption = null;
  let selectedTransportOption = null;
  const selectedOptionalActivities = [];

  if (
    input.roomSharingOption &&
    !input.selectedAccommodationCategoryId &&
    !input.selectedRoomCategoryId &&
    (rule.roomSharingOptions || []).length > 0
  ) {
    const share = (rule.roomSharingOptions || []).find(
      (o) => o.option === input.roomSharingOption
    );
    if (share) {
      const shareCost = multiplyMoney(share.supplementPerPerson, payingTravellers);
      additionalCharges = addMoney(additionalCharges, shareCost);
      selectedAccommodationOption = {
        roomSharingOption: share.option,
        supplementCost: shareCost,
      };
    }
  }

  if (input.selectedHotelUpgradeIndex !== undefined) {
    const upgrade = tour.linkedHotels?.[input.selectedHotelUpgradeIndex];
    if (!upgrade || !upgrade.isOptionalUpgrade) {
      throw new ApiError(400, "Invalid hotel upgrade selection");
    }
    const upgCost = multiplyMoney(upgrade.upgradePrice, payingTravellers);
    additionalCharges = addMoney(additionalCharges, upgCost);
    selectedAccommodationOption = {
      ...(selectedAccommodationOption || {}),
      hotelUpgradeCost: upgCost,
    };
  }

  if (input.selectedTransportUpgradeIndex !== undefined) {
    const tUpgrade = tour.linkedTransport?.[input.selectedTransportUpgradeIndex];
    if (!tUpgrade || !tUpgrade.isOptionalUpgrade) {
      throw new ApiError(400, "Invalid transport upgrade selection");
    }
    const tCost = roundMoney(tUpgrade.upgradePrice);
    additionalCharges = addMoney(additionalCharges, tCost);
    selectedTransportOption = {
      serviceDescription: tUpgrade.serviceDescription,
      transportUpgradeCost: tCost,
    };
  }

  for (const code of input.selectedActivityCodes || []) {
    const act = (rule.optionalActivities || []).find((a) => a.code === code);
    if (!act) {
      throw new ApiError(400, `Unknown optional activity code: ${code}`);
    }
    const actCost = multiplyMoney(act.pricePerPerson, payingTravellers);
    additionalCharges = addMoney(additionalCharges, actCost);
    selectedOptionalActivities.push({
      code: act.code,
      name: act.name,
      cost: actCost,
    });
  }

  if (rule.additionalFeePerPerson > 0) {
    additionalCharges = addMoney(
      additionalCharges,
      multiplyMoney(rule.additionalFeePerPerson, payingTravellers)
    );
  }

  let selectedRoomCategory = null;
  if (input.selectedRoomCategoryId) {
    selectedRoomCategory = await RoomCategory.findOne({
      _id: input.selectedRoomCategoryId,
      isActive: true,
    }).lean();
    if (!selectedRoomCategory) {
      throw new ApiError(400, "Selected room category is not available");
    }
  }

  const roomCap =
    selectedRoomCategory?.maxOccupancy ||
    LEGACY_ROOM_CAPACITY[input.roomSharingOption] ||
    2;
  const roomsNeeded = Math.max(1, Math.ceil(Math.max(1, payingTravellers) / roomCap));

  let accommodationCharge = 0;
  let selectedAccommodationDetail = null;

  if (input.selectedAccommodationCategoryId) {
    const accCat = await AccommodationCategory.findOne({
      _id: input.selectedAccommodationCategoryId,
      isActive: true,
    }).lean();
    if (!accCat) {
      throw new ApiError(400, "Selected accommodation category is not available");
    }

    const enabledTourAccOptions = (tour.accommodationOptions || []).filter(
      (opt) => opt.isEnabled !== false
    );
    let matchedTourAcc = null;
    if (enabledTourAccOptions.length > 0) {
      matchedTourAcc = enabledTourAccOptions.find(
        (opt) =>
          opt.accommodationCategoryId?.toString() ===
          accCat._id.toString()
      );
      if (!matchedTourAcc) {
        throw new ApiError(
          400,
          "Selected accommodation category is not configured for this tour"
        );
      }
    }

    const accUnitPrice = matchedTourAcc
      ? Number(matchedTourAcc.additionalPrice || 0)
      : Number(accCat.defaultPrice || 0);
    const accPricingUnit = matchedTourAcc?.pricingUnit || accCat.pricingUnit || "PER_BOOKING";
    const accCost = computeUnitCharge({
      unitPrice: accUnitPrice,
      pricingUnit: accPricingUnit,
      quantity: 1,
      payingTravellers,
      roomsNeeded,
      durationDays: tour.durationDays,
    });

    let roomCost = 0;
    let roomUnitPrice = 0;
    let roomPricingUnit = "PER_BOOKING";

    if (selectedRoomCategory) {
      const allowedByTour =
        matchedTourAcc && Array.isArray(matchedTourAcc.roomCategoryIds) && matchedTourAcc.roomCategoryIds.length > 0
          ? matchedTourAcc.roomCategoryIds.some(
              (rid) => rid.toString() === selectedRoomCategory._id.toString()
            )
          : true;
      if (!allowedByTour) {
        throw new ApiError(
          400,
          "Selected room category is not available for this accommodation option"
        );
      }

      const roomOverride = (tour.roomCategoryOverrides || []).find(
        (ov) => ov.roomCategoryId?.toString() === selectedRoomCategory._id.toString()
      );
      if (roomOverride && roomOverride.isEnabled === false) {
        throw new ApiError(400, "Selected room category is disabled for this tour");
      }

      roomUnitPrice = roomOverride
        ? Number(roomOverride.additionalPrice || 0)
        : Number(selectedRoomCategory.defaultPrice || 0);
      roomPricingUnit =
        roomOverride?.pricingUnit || selectedRoomCategory.pricingUnit || "PER_BOOKING";
      roomCost = computeUnitCharge({
        unitPrice: roomUnitPrice,
        pricingUnit: roomPricingUnit,
        quantity: 1,
        payingTravellers,
        roomsNeeded,
        durationDays: tour.durationDays,
      });
    }

    accommodationCharge = addMoney(accCost, roomCost);
    additionalCharges = addMoney(additionalCharges, accommodationCharge);
    selectedAccommodationDetail = {
      accommodationCategoryId: accCat._id,
      accommodationCategoryName: accCat.name,
      accommodationUnitPrice: accUnitPrice,
      accommodationPricingUnit: accPricingUnit,
      accommodationCost: accCost,
      roomCategoryId: selectedRoomCategory?._id || null,
      roomCategoryName: selectedRoomCategory?.name || null,
      roomUnitPrice,
      roomPricingUnit,
      roomCost,
      roomsNeeded,
      totalCost: accommodationCharge,
    };
  } else if (selectedRoomCategory) {
    const roomOverride = (tour.roomCategoryOverrides || []).find(
      (ov) => ov.roomCategoryId?.toString() === selectedRoomCategory._id.toString()
    );
    if (roomOverride && roomOverride.isEnabled === false) {
      throw new ApiError(400, "Selected room category is disabled for this tour");
    }
    const roomUnitPrice = roomOverride
      ? Number(roomOverride.additionalPrice || 0)
      : Number(selectedRoomCategory.defaultPrice || 0);
    const roomPricingUnit =
      roomOverride?.pricingUnit || selectedRoomCategory.pricingUnit || "PER_BOOKING";
    const roomCost = computeUnitCharge({
      unitPrice: roomUnitPrice,
      pricingUnit: roomPricingUnit,
      quantity: 1,
      payingTravellers,
      roomsNeeded,
      durationDays: tour.durationDays,
    });
    accommodationCharge = roomCost;
    additionalCharges = addMoney(additionalCharges, roomCost);
    selectedAccommodationDetail = {
      accommodationCategoryId: null,
      accommodationCategoryName: null,
      accommodationUnitPrice: 0,
      accommodationPricingUnit: "PER_BOOKING",
      accommodationCost: 0,
      roomCategoryId: selectedRoomCategory._id,
      roomCategoryName: selectedRoomCategory.name,
      roomUnitPrice,
      roomPricingUnit,
      roomCost,
      roomsNeeded,
      totalCost: roomCost,
    };
  }

  let addonsTotal = 0;
  const selectedAddonsDetails = [];
  const requestedAddons = Array.isArray(input.selectedAddons)
    ? input.selectedAddons
    : [];

  if (requestedAddons.length > 0) {
    const addonIds = requestedAddons.map((a) => a.addonId).filter(Boolean);
    const addonDocs = await TourAddon.find({
      _id: { $in: addonIds },
      isActive: true,
    })
      .populate("categoryId", "name")
      .lean();
    const addonMap = new Map(addonDocs.map((doc) => [doc._id.toString(), doc]));

    for (const item of requestedAddons) {
      const addonDoc = addonMap.get(String(item.addonId));
      if (!addonDoc) {
        throw new ApiError(400, "One or more selected add-ons are invalid or inactive");
      }
      if (
        addonDoc.scope === "TOUR_SPECIFIC" &&
        !(addonDoc.tourPackageIds || []).some(
          (tid) => tid.toString() === tour._id.toString()
        )
      ) {
        throw new ApiError(
          400,
          `Add-on "${addonDoc.displayName || addonDoc.name}" is not available for this tour`
        );
      }

      const override = (addonDoc.tourOverrides || []).find(
        (ov) => ov.tourPackageId?.toString() === tour._id.toString()
      );
      if (override && override.isEnabled === false) {
        throw new ApiError(
          400,
          `Add-on "${addonDoc.displayName || addonDoc.name}" is disabled for this tour`
        );
      }

      const unitPrice =
        override && override.price !== null && override.price !== undefined
          ? Number(override.price)
          : Number(addonDoc.defaultPrice || 0);
      const maxQty = override?.maxQuantity || addonDoc.maxQuantity || 10;
      const requestedQty = Math.max(1, Number(item.quantity || 1));
      const finalQty = addonDoc.allowQuantity === false ? 1 : requestedQty;

      if (finalQty > maxQty) {
        throw new ApiError(
          400,
          `Maximum quantity for "${addonDoc.displayName || addonDoc.name}" is ${maxQty}`
        );
      }

      const totalCost = computeUnitCharge({
        unitPrice,
        pricingUnit: addonDoc.pricingUnit,
        quantity: finalQty,
        payingTravellers,
        roomsNeeded,
        durationDays: tour.durationDays,
      });
      addonsTotal = addMoney(addonsTotal, totalCost);
      additionalCharges = addMoney(additionalCharges, totalCost);
      selectedAddonsDetails.push({
        addonId: addonDoc._id,
        code: addonDoc.code,
        name: addonDoc.displayName || addonDoc.name,
        categoryName: addonDoc.categoryId?.name || "Add-on",
        pricingUnit: addonDoc.pricingUnit,
        unitPrice,
        quantity: finalQty,
        totalCost,
      });
    }
  }

  const subtotalBeforeTax = addMoney(basePrice, additionalCharges);
  const gstPercentage = rule.taxConfig?.gstEnabled
    ? Number(rule.taxConfig.gstPercentage || 0)
    : 0;
  const taxes =
    gstPercentage > 0
      ? percentageOfMoney(subtotalBeforeTax, gstPercentage)
      : 0;

  const finalEstimatedAmount = addMoney(subtotalBeforeTax, taxes);

  return {
    currency: rule.currency,
    selectedPackage: {
      id: tour._id,
      name: tour.name,
      durationDays: tour.durationDays,
      durationNights: tour.durationNights,
    },
    selectedTravelDate: input.travelDate,
    travellers: {
      adults: input.adults,
      children: input.children,
      infants: input.infants,
    },
    selectedAccommodationOption,
    selectedAccommodationDetail,
    selectedTransportOption,
    optionalActivities: selectedOptionalActivities,
    selectedAddonsDetails,
    breakdown: {
      basePrice,
      accommodationCharge,
      addonsTotal,
      additionalCharges,
      subtotalBeforeTax,
      taxes,
      gstPercentage,
      finalEstimatedAmount,
    },
  };
};
