import { TourPackage, TourPricing } from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  addMoney,
  multiplyMoney,
  percentageOfMoney,
  roundMoney,
} from "../../utils/money.js";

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

  if (input.roomSharingOption) {
    const share = (rule.roomSharingOptions || []).find(
      (o) => o.option === input.roomSharingOption
    );
    if (!share) {
      throw new ApiError(
        400,
        `Room sharing option ${input.roomSharingOption} is not configured`
      );
    }
    const shareCost = multiplyMoney(share.supplementPerPerson, payingTravellers);
    additionalCharges = addMoney(additionalCharges, shareCost);
    selectedAccommodationOption = {
      roomSharingOption: share.option,
      supplementCost: shareCost,
    };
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
    selectedTransportOption,
    optionalActivities: selectedOptionalActivities,
    breakdown: {
      basePrice,
      additionalCharges,
      subtotalBeforeTax,
      taxes,
      gstPercentage,
      finalEstimatedAmount,
    },
  };
};
