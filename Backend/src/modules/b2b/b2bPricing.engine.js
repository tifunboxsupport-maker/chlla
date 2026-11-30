import { B2BPricingRule } from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import {
  addMoney,
  percentageOfMoney,
  roundMoney,
  subtractMoney,
} from "../../utils/money.js";

const SCOPE_WEIGHT = {
  AGENT: 300,
  PLAN: 200,
  GLOBAL: 100,
};

const computeRuleScore = (
  rule,
  { vehicle, tour, serviceType, destinationCity }
) => {
  let score = SCOPE_WEIGHT[rule.scope] || 100;

  if (
    vehicle &&
    rule.vehicleId &&
    rule.vehicleId.toString() === vehicle._id.toString()
  ) {
    score += 80;
  }
  if (
    vehicle &&
    rule.vehicleCategoryId &&
    rule.vehicleCategoryId.toString() ===
      (vehicle.categoryId?._id || vehicle.categoryId)?.toString()
  ) {
    score += 40;
  }
  if (
    tour &&
    rule.tourPackageId &&
    rule.tourPackageId.toString() === tour._id.toString()
  ) {
    score += 80;
  }
  if (serviceType && rule.serviceType && rule.serviceType === serviceType) {
    score += 20;
  }
  if (
    destinationCity &&
    rule.destinationCity &&
    rule.destinationCity.toLowerCase() === destinationCity.toLowerCase()
  ) {
    score += 15;
  }

  score += Number(rule.priority || 0);
  return score;
};

export const resolveB2BPricingRule = async ({
  b2bAccount,
  productType,
  vehicle = null,
  tour = null,
  serviceType = "",
  destinationCity = "",
  durationDays = 1,
}) => {
  const candidates = await B2BPricingRule.find({
    isActive: true,
    productType: { $in: ["ALL", productType] },
    $or: [
      { scope: "AGENT", b2bAccountId: b2bAccount._id },
      { scope: "PLAN", pricingPlan: b2bAccount.pricingPlan || "STANDARD" },
      { scope: "GLOBAL" },
    ],
  });

  const matching = candidates.filter((rule) => {
    if (
      vehicle &&
      rule.vehicleId &&
      rule.vehicleId.toString() !== vehicle._id.toString()
    ) {
      return false;
    }
    if (
      vehicle &&
      rule.vehicleCategoryId &&
      rule.vehicleCategoryId.toString() !==
        (vehicle.categoryId?._id || vehicle.categoryId)?.toString()
    ) {
      return false;
    }
    if (
      tour &&
      rule.tourPackageId &&
      rule.tourPackageId.toString() !== tour._id.toString()
    ) {
      return false;
    }
    if (rule.serviceType && serviceType && rule.serviceType !== serviceType) {
      return false;
    }
    if (
      rule.destinationCity &&
      destinationCity &&
      rule.destinationCity.toLowerCase() !== destinationCity.toLowerCase()
    ) {
      return false;
    }
    if (
      rule.minDurationDays !== null &&
      rule.minDurationDays !== undefined &&
      durationDays < rule.minDurationDays
    ) {
      return false;
    }
    if (
      rule.maxDurationDays !== null &&
      rule.maxDurationDays !== undefined &&
      durationDays > rule.maxDurationDays
    ) {
      return false;
    }
    return true;
  });

  if (matching.length === 0) return null;

  matching.sort(
    (a, b) =>
      computeRuleScore(b, { vehicle, tour, serviceType, destinationCity }) -
      computeRuleScore(a, { vehicle, tour, serviceType, destinationCity })
  );

  return matching[0];
};

export const calculateB2BQuote = ({
  b2bAccount,
  rule = null,
  productCommissionConfig = null,
  publicSubtotal = 0,
  taxPercent = 5,
  additionalCharges = 0,
  customerSellingPriceInput = null,
}) => {
  const safePublicSubtotal = Math.max(0, roundMoney(publicSubtotal));
  const publicTax = percentageOfMoney(safePublicSubtotal, taxPercent);
  const publicPrice = addMoney(
    addMoney(safePublicSubtotal, publicTax),
    additionalCharges
  );

  let b2bPurchaseBase = safePublicSubtotal;
  if (rule) {
    if (rule.rateType === "PERCENTAGE_DISCOUNT") {
      const discount = percentageOfMoney(
        safePublicSubtotal,
        Math.min(90, Math.max(0, Number(rule.rateValue || 0)))
      );
      b2bPurchaseBase = Math.max(0, subtractMoney(safePublicSubtotal, discount));
    } else if (rule.rateType === "FLAT_DISCOUNT") {
      b2bPurchaseBase = Math.max(
        0,
        subtractMoney(safePublicSubtotal, Number(rule.rateValue || 0))
      );
    } else if (rule.rateType === "FIXED_PRICE") {
      b2bPurchaseBase = Math.max(0, roundMoney(Number(rule.rateValue || 0)));
    }
  }

  const taxAmount = percentageOfMoney(b2bPurchaseBase, taxPercent);
  const safeAdditional = Math.max(0, roundMoney(additionalCharges));
  const finalPayableAmount = addMoney(
    addMoney(b2bPurchaseBase, taxAmount),
    safeAdditional
  );

  let customerSellingPrice = Math.max(publicPrice, finalPayableAmount);
  const canSetSellingPrice = b2bAccount.permissions?.canSetSellingPrice !== false;
  if (
    canSetSellingPrice &&
    customerSellingPriceInput !== null &&
    customerSellingPriceInput !== undefined &&
    customerSellingPriceInput !== ""
  ) {
    const parsedSelling = roundMoney(Number(customerSellingPriceInput));
    if (!Number.isFinite(parsedSelling) || parsedSelling < finalPayableAmount) {
      throw new ApiError(
        400,
        "Customer selling price cannot be less than B2B purchase price"
      );
    }
    const minMarkup = Number(b2bAccount.sellingPriceLimits?.minMarkupPercent || 0);
    const maxMarkup = Number(b2bAccount.sellingPriceLimits?.maxMarkupPercent ?? 100);
    const minAllowed = addMoney(
      finalPayableAmount,
      percentageOfMoney(finalPayableAmount, minMarkup)
    );
    const maxAllowed = addMoney(
      finalPayableAmount,
      percentageOfMoney(finalPayableAmount, maxMarkup)
    );
    if (parsedSelling < minAllowed) {
      throw new ApiError(
        400,
        `Selling price must be at least ₹${minAllowed} (min ${minMarkup}% markup)`
      );
    }
    if (maxMarkup > 0 && parsedSelling > maxAllowed) {
      throw new ApiError(
        400,
        `Selling price cannot exceed ₹${maxAllowed} (max ${maxMarkup}% markup)`
      );
    }
    customerSellingPrice = parsedSelling;
  }

  const hasProductCommission =
    productCommissionConfig &&
    Number(productCommissionConfig.commissionValue || 0) > 0;
  const commissionMethod =
    rule?.commissionMethodOverride || b2bAccount.commissionMethod || "FIXED";
  const commissionType =
    rule?.commissionTypeOverride ||
    (hasProductCommission
      ? productCommissionConfig.commissionType
      : b2bAccount.commissionConfig?.commissionType) ||
    "PERCENTAGE";
  const commissionValue =
    rule?.commissionValueOverride !== null &&
    rule?.commissionValueOverride !== undefined
      ? Number(rule.commissionValueOverride)
      : hasProductCommission
      ? Number(productCommissionConfig.commissionValue)
      : Number(b2bAccount.commissionConfig?.commissionValue || 0);

  let commissionAmount = 0;
  let commissionPercentage = null;

  if (commissionMethod === "MARGIN") {
    commissionAmount = Math.max(
      0,
      subtractMoney(customerSellingPrice, finalPayableAmount)
    );
    if (customerSellingPrice > 0) {
      commissionPercentage = roundMoney(
        (commissionAmount / customerSellingPrice) * 100
      );
    }
  } else {
    if (commissionType === "PERCENTAGE") {
      const pct = Math.min(50, Math.max(0, commissionValue));
      commissionPercentage = pct;
      commissionAmount = percentageOfMoney(b2bPurchaseBase, pct);
    } else {
      commissionAmount = Math.max(0, roundMoney(commissionValue));
    }
  }

  return {
    publicSubtotal: safePublicSubtotal,
    publicPrice,
    b2bPurchaseBase,
    b2bPurchasePrice: finalPayableAmount,
    taxPercent,
    taxAmount,
    additionalCharges: safeAdditional,
    finalPayableAmount,
    customerSellingPrice,
    commissionMethod,
    commissionPercentage,
    commissionAmount: Math.max(0, roundMoney(commissionAmount)),
    pricingRuleId: rule?._id || null,
    pricingPlan: b2bAccount.pricingPlan || "STANDARD",
    savingsFromPublic: Math.max(0, subtractMoney(publicPrice, finalPayableAmount)),
  };
};
