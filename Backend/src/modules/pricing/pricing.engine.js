import { Vehicle, VehiclePricing } from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  addMoney,
  multiplyMoney,
  percentageOfMoney,
  roundMoney,
  subtractMoney,
} from "../../utils/money.js";

const TIER_WEIGHT = {
  BASE: 100,
  WEEKEND: 200,
  SEASONAL: 300,
  HOLIDAY: 400,
  SPECIAL_EVENT: 500,
  PROMOTIONAL: 600,
};

const computeRuleScore = (rule, vehicle, city) => {
  let score = TIER_WEIGHT[rule.pricingTier] || 100;

  if (
    rule.vehicleId &&
    rule.vehicleId.toString() === vehicle._id.toString()
  ) {
    score += 80;
  }
  if (
    rule.supplierId &&
    rule.supplierId.toString() === vehicle.supplierId.toString()
  ) {
    score += 40;
  }
  if (
    rule.categoryId &&
    rule.categoryId.toString() === vehicle.categoryId._id.toString()
  ) {
    score += 20;
  }
  if (city && rule.city && rule.city.toLowerCase() === city.toLowerCase()) {
    score += 10;
  }

  score += Number(rule.priority || 0);
  return score;
};

const isRuleApplicableOnDate = (rule, refDate) => {
  if (rule.effectiveFrom && refDate < rule.effectiveFrom) return false;
  if (rule.effectiveTo && refDate > rule.effectiveTo) return false;
  if (
    Array.isArray(rule.applicableDays) &&
    rule.applicableDays.length > 0 &&
    !rule.applicableDays.includes(refDate.getDay())
  ) {
    return false;
  }
  return true;
};

export const resolveApplicablePricingRule = async ({
  vehicle,
  serviceType,
  operatingMode,
  city,
  refDate,
}) => {
  const normalizedCity = (city || vehicle.city || "").trim();

  const candidates = await VehiclePricing.find({
    serviceType,
    operatingMode,
    isActive: true,
    approvalStatus: "APPROVED",
    deletedAt: null,
    $or: [
      { vehicleId: vehicle._id },
      {
        vehicleId: null,
        categoryId: vehicle.categoryId._id,
        supplierId: vehicle.supplierId,
      },
      {
        vehicleId: null,
        categoryId: vehicle.categoryId._id,
        supplierId: null,
      },
    ],
  });

  const eligible = candidates.filter((rule) => {
    if (
      rule.city &&
      normalizedCity &&
      rule.city.toLowerCase() !== normalizedCity.toLowerCase()
    ) {
      return false;
    }
    return isRuleApplicableOnDate(rule, refDate);
  });

  if (eligible.length === 0) {
    throw new ApiError(
      404,
      `No active approved pricing rule found for ${serviceType} (${operatingMode})`
    );
  }

  eligible.sort((a, b) => {
    const scoreDiff =
      computeRuleScore(b, vehicle, normalizedCity) -
      computeRuleScore(a, vehicle, normalizedCity);
    if (scoreDiff !== 0) return scoreDiff;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  return eligible[0];
};

const buildPolicySummary = (policies = {}) => {
  const includedCharges = [];
  const excludedCharges = [];

  for (const [key, value] of Object.entries({
    fuel: policies.fuelPolicy || "INCLUDED",
    toll: policies.tollPolicy || "EXCLUDED",
    parking: policies.parkingPolicy || "EXCLUDED",
    stateTax: policies.stateTaxPolicy || "EXCLUDED",
  })) {
    if (value === "INCLUDED") {
      includedCharges.push({ item: key, policy: value });
    } else {
      excludedCharges.push({ item: key, policy: value });
    }
  }

  return { includedCharges, excludedCharges };
};

export const calculateVehicleFareEstimate = async (input) => {
  const vehicle = await Vehicle.findOne({
    _id: input.vehicleId,
    verificationStatus: "VERIFIED",
    operationalStatus: "ACTIVE",
    deletedAt: null,
  }).populate("categoryId", "name slug isActive");

  if (!vehicle || !vehicle.categoryId || vehicle.categoryId.isActive === false) {
    throw new ApiError(404, "Eligible verified active vehicle not found");
  }

  if (!vehicle.serviceTypes.includes(input.serviceType)) {
    throw new ApiError(
      400,
      `Vehicle does not support service type ${input.serviceType}`
    );
  }

  if (
    vehicle.operatingMode !== "BOTH" &&
    vehicle.operatingMode !== input.operatingMode
  ) {
    throw new ApiError(
      400,
      `Vehicle does not support operating mode ${input.operatingMode}`
    );
  }

  const start = new Date(input.startDateTime);
  const end = input.endDateTime ? new Date(input.endDateTime) : null;
  if (end && end <= start) {
    throw new ApiError(400, "endDateTime must be after startDateTime");
  }

  const derivedHours = end
    ? Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60)))
    : input.rentalHours || 0;

  const derivedDays =
    input.numberOfDays ||
    (end
      ? Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
      : 1);

  const rule = await resolveApplicablePricingRule({
    vehicle,
    serviceType: input.serviceType,
    operatingMode: input.operatingMode,
    city: input.city || vehicle.city,
    refDate: start,
  });

  const actualDistanceKm = Number(input.estimatedDistanceKm || 0);
  let billableDistanceKm = actualDistanceKm;
  let baseFare = 0;
  let distanceCharges = 0;
  let durationCharges = 0;
  let driverCharges = 0;
  let extraKm = 0;
  let extraHours = 0;

  switch (input.serviceType) {
    case "ONE_WAY":
    case "AIRPORT_TRANSFER": {
      baseFare = roundMoney(rule.baseFare);
      billableDistanceKm = Math.max(actualDistanceKm, rule.minimumDistanceKm || 0);
      distanceCharges = multiplyMoney(rule.perKmRate, billableDistanceKm);
      const waiting = multiplyMoney(rule.waitingChargePerHour, input.waitingHours || 0);
      durationCharges = waiting;
      const rawTrip = addMoney(baseFare, distanceCharges);
      if (rule.minimumFare > 0 && rawTrip < rule.minimumFare) {
        distanceCharges = subtractMoney(rule.minimumFare, baseFare);
      }
      break;
    }

    case "ROUND_TRIP":
    case "OUTSTATION": {
      baseFare = roundMoney(rule.baseFare);
      const minTripDistance = multiplyMoney(rule.minimumDailyKm || 0, derivedDays);
      billableDistanceKm = Math.max(actualDistanceKm, minTripDistance);
      distanceCharges = multiplyMoney(rule.perKmRate, billableDistanceKm);

      if (input.operatingMode === "WITH_DRIVER") {
        const dayAllowance = multiplyMoney(rule.driverAllowancePerDay, derivedDays);
        const nightTotal = multiplyMoney(rule.nightAllowance, input.nightCount || 0);
        const outstationTotal =
          input.serviceType === "OUTSTATION"
            ? multiplyMoney(rule.outstationAllowancePerDay, derivedDays)
            : 0;
        driverCharges = addMoney(dayAllowance, nightTotal, outstationTotal);
      }
      break;
    }

    case "LOCAL_RENTAL":
    case "HOURLY_RENTAL": {
      if (input.packageName && rule.localPackages?.length > 0) {
        const pkg = rule.localPackages.find(
          (p) => p.name.toLowerCase() === input.packageName.toLowerCase()
        );
        if (!pkg) {
          throw new ApiError(400, `Local package '${input.packageName}' not found`);
        }
        baseFare = roundMoney(pkg.packageFare);
        const usedHours = derivedHours || pkg.hours;
        extraHours = Math.max(0, usedHours - pkg.hours);
        extraKm = Math.max(0, actualDistanceKm - pkg.includedKm);
        durationCharges = addMoney(
          multiplyMoney(rule.extraHourCharge, extraHours),
          multiplyMoney(rule.waitingChargePerHour, input.waitingHours || 0)
        );
        distanceCharges = multiplyMoney(rule.extraKmCharge, extraKm);
      } else {
        baseFare = roundMoney(rule.baseFare);
        const billableHours = Math.max(derivedHours || 1, rule.minimumRentalHours || 1);
        durationCharges = addMoney(
          multiplyMoney(rule.perHourRate, billableHours),
          multiplyMoney(rule.waitingChargePerHour, input.waitingHours || 0)
        );
        extraKm = Math.max(0, actualDistanceKm - (rule.includedKm || 0));
        distanceCharges =
          rule.includedKm > 0
            ? multiplyMoney(rule.extraKmCharge, extraKm)
            : multiplyMoney(rule.perKmRate, actualDistanceKm);
      }
      break;
    }

    case "DAILY_RENTAL":
    case "MULTI_DAY_RENTAL": {
      baseFare = roundMoney(rule.baseFare);
      durationCharges = multiplyMoney(rule.perDayRate, derivedDays);
      const totalIncludedKm = (rule.includedKm || 0) * derivedDays;
      extraKm =
        totalIncludedKm > 0 ? Math.max(0, actualDistanceKm - totalIncludedKm) : 0;
      distanceCharges =
        totalIncludedKm > 0
          ? multiplyMoney(rule.extraKmCharge, extraKm)
          : multiplyMoney(rule.perKmRate, actualDistanceKm);

      if (input.operatingMode === "WITH_DRIVER") {
        driverCharges = multiplyMoney(rule.driverAllowancePerDay, derivedDays);
      }
      break;
    }
  }

  // Extras & additional driver
  let extraCharges = 0;
  const itemizedExtras = [];

  if (input.operatingMode === "SELF_DRIVE" && input.additionalDrivers > 0) {
    const addDriverCost = multiplyMoney(
      rule.additionalDriverCharge,
      input.additionalDrivers
    );
    extraCharges = addMoney(extraCharges, addDriverCost);
    itemizedExtras.push({
      code: "ADDITIONAL_DRIVER",
      name: `Additional Driver x${input.additionalDrivers}`,
      amount: addDriverCost,
    });
  }

  for (const extraCode of input.selectedExtras || []) {
    const catalogItem = (rule.extrasCatalog || []).find(
      (e) => e.code === extraCode
    );
    if (!catalogItem) {
      throw new ApiError(400, `Unknown extra service code: ${extraCode}`);
    }
    let itemAmount = roundMoney(catalogItem.amount);
    if (catalogItem.chargeType === "PER_DAY") {
      itemAmount = multiplyMoney(catalogItem.amount, derivedDays);
    } else if (catalogItem.chargeType === "PER_HOUR") {
      itemAmount = multiplyMoney(catalogItem.amount, derivedHours || 1);
    }
    extraCharges = addMoney(extraCharges, itemAmount);
    itemizedExtras.push({
      code: catalogItem.code,
      name: catalogItem.name,
      amount: itemAmount,
    });
  }

  const grossSubtotal = addMoney(
    baseFare,
    distanceCharges,
    durationCharges,
    driverCharges,
    extraCharges
  );

  // Discounts
  let discountAmount = 0;
  if (rule.discountConfig?.discountType === "PERCENTAGE") {
    discountAmount = percentageOfMoney(
      grossSubtotal,
      rule.discountConfig.discountValue
    );
  } else if (rule.discountConfig?.discountType === "FLAT") {
    discountAmount = Math.min(
      grossSubtotal,
      roundMoney(rule.discountConfig.discountValue)
    );
  }

  const taxableSubtotal = Math.max(0, subtractMoney(grossSubtotal, discountAmount));

  // Taxes (strictly from configured rule, never hardcoded)
  let taxAmount = 0;
  const gstPercentage = rule.taxConfig?.gstEnabled
    ? Number(rule.taxConfig.gstPercentage || 0)
    : 0;
  if (gstPercentage > 0 && !rule.taxConfig?.taxInclusive) {
    taxAmount = percentageOfMoney(taxableSubtotal, gstPercentage);
  }

  const nonRefundableEstimatedTotal = addMoney(taxableSubtotal, taxAmount);
  const refundableSecurityDeposit =
    input.operatingMode === "SELF_DRIVE"
      ? roundMoney(rule.securityDeposit || 0)
      : 0;

  const estimatedTotalPayable = addMoney(
    nonRefundableEstimatedTotal,
    refundableSecurityDeposit
  );

  const { includedCharges, excludedCharges } = buildPolicySummary(rule.policies);

  return {
    isEstimate: true,
    priceType: "ESTIMATE",
    currency: rule.currency,
    vehicle: {
      id: vehicle._id,
      vehicleName: vehicle.vehicleName,
      category: vehicle.categoryId.name,
      city: vehicle.city,
    },
    appliedRule: {
      id: rule._id,
      name: rule.name,
      pricingTier: rule.pricingTier,
      serviceType: rule.serviceType,
      operatingMode: rule.operatingMode,
    },
    tripMetrics: {
      actualDistanceKm,
      billableDistanceKm,
      extraKm,
      derivedHours,
      extraHours,
      numberOfDays: derivedDays,
    },
    breakdown: {
      baseFare,
      distanceCharges,
      durationCharges,
      driverCharges,
      extraCharges,
      itemizedExtras,
      grossSubtotal,
      discounts: discountAmount,
      taxableSubtotal,
      taxes: {
        gstEnabled: Boolean(rule.taxConfig?.gstEnabled),
        gstPercentage,
        taxInclusive: Boolean(rule.taxConfig?.taxInclusive),
        taxAmount,
      },
      nonRefundableEstimatedTotal,
      refundableSecurityDeposit,
      estimatedTotalPayable,
    },
    policies: {
      includedCharges,
      excludedCharges,
    },
  };
};
