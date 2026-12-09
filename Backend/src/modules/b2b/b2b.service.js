import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import {
  ActivityLog,
  B2BAccount,
  B2BCommission,
  B2BCustomer,
  B2BPaymentLedger,
  B2BPayout,
  Booking,
  Notification,
  RefreshToken,
  TourDeparture,
  TourPackage,
  TourPricing,
  User,
  Vehicle,
  VehicleAvailability,
  VehiclePricing,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";
import { addMoney, roundMoney, subtractMoney } from "../../utils/money.js";
import { notifyB2BAgent } from "./b2bWorkspace.service.js";
import { groupIdenticalVehicles } from "../vehicle/vehicle.service.js";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
} from "../../utils/token.js";
import { withVehicleLock } from "../availability/availability.service.js";
import { calculateVehicleFareEstimate } from "../pricing/pricing.engine.js";
import { calculateTourPriceEstimate } from "../tour/tourPricing.engine.js";
import { calculateB2BQuote, resolveB2BPricingRule } from "./b2bPricing.engine.js";

const generateRef = (prefix) => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${randPart}`;
};

const maskAccountNumber = (acc = "") => {
  const clean = String(acc || "").trim();
  if (clean.length <= 4) return clean ? `****${clean}` : "";
  return `****${clean.slice(-4)}`;
};

export const getApprovedB2BAccountOrThrow = async (userId, { includeBank = false } = {}) => {
  let query = B2BAccount.findOne({ userId });
  if (includeBank) {
    query = query.select("+bankDetails");
  }
  const account = await query;
  if (!account) {
    throw new ApiError(404, "B2B agent account profile not found");
  }
  if (account.accountStatus === "suspended" || account.verificationStatus === "SUSPENDED") {
    throw new ApiError(403, "Your B2B agent account is suspended. Contact support.");
  }
  if (account.accountStatus === "inactive" || account.verificationStatus === "INACTIVE") {
    throw new ApiError(403, "Your B2B agent account is inactive.");
  }
  if (account.verificationStatus === "REJECTED") {
    throw new ApiError(403, "Your B2B agent application was rejected.");
  }
  if (account.verificationStatus !== "APPROVED") {
    throw new ApiError(
      403,
      "Your B2B agent account is pending admin approval."
    );
  }
  return account;
};

export const registerB2BAgent = async (payload, metadata = {}) => {
  const existing = await User.findOne({
    $or: [{ email: payload.email }, { phone: payload.phone }],
  });
  if (existing) {
    throw new ApiError(
      409,
      "An account with this email or phone already exists"
    );
  }

  const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    passwordHash,
    userType: "B2B",
    accountStatus: "active",
    roles: [],
  });

  const b2bAccount = await B2BAccount.create({
    userId: user._id,
    businessName: payload.businessName,
    businessType: payload.businessType || "TRAVEL_AGENCY",
    contactPerson: payload.fullName,
    contactEmail: payload.email,
    contactPhone: payload.phone,
    registeredAddress: payload.registeredAddress || "",
    gstNumber: payload.gstNumber || "",
    panNumber: payload.panNumber || "",
    businessDocuments: payload.businessDocuments || [],
    verificationStatus: "PENDING_APPROVAL",
    accountStatus: "active",
    pricingPlan: "STANDARD",
    commissionMethod: "FIXED",
    commissionConfig: { commissionType: "PERCENTAGE", commissionValue: 0 },
  });

  await ActivityLog.create({
    actorUserId: user._id,
    action: "B2B_AGENT_REGISTERED",
    entityType: "B2BAccount",
    entityId: b2bAccount._id.toString(),
    changes: {
      businessName: b2bAccount.businessName,
      verificationStatus: b2bAccount.verificationStatus,
    },
    ipAddress: metadata.ipAddress || "",
  });

  return {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
    },
    b2bAccount: {
      id: b2bAccount._id.toString(),
      businessName: b2bAccount.businessName,
      verificationStatus: b2bAccount.verificationStatus,
    },
  };
};

export const loginB2BAgent = async ({ identifier, password }, metadata = {}) => {
  const normalized = identifier.trim().toLowerCase();
  const user = await User.findOne({
    deletedAt: null,
    $or: [{ email: normalized }, { phone: identifier.trim() }],
  })
    .select("+passwordHash")
    .populate("roles");

  if (!user) {
    throw new ApiError(401, "Invalid email/phone or password");
  }

  if (user.userType !== "B2B") {
    throw new ApiError(
      403,
      "This account is not registered as a B2B Travel Agent"
    );
  }

  if (user.accountStatus !== "active") {
    throw new ApiError(403, `Account is ${user.accountStatus}. Access denied.`);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email/phone or password");
  }

  const b2bAccount = await getApprovedB2BAccountOrThrow(user._id);

  user.lastLoginAt = new Date();
  await user.save();

  const roleNames = (user.roles || []).map((r) =>
    typeof r === "string" ? r : r.name
  );
  const jti = crypto.randomUUID();
  const familyId = crypto.randomUUID();

  const accessToken = signAccessToken({
    userId: user._id,
    userType: user.userType,
    roles: roleNames,
  });
  const refreshToken = signRefreshToken({
    userId: user._id,
    jti,
    familyId,
  });

  const decoded = jwt.decode(refreshToken);
  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    jti,
    familyId,
    expiresAt: new Date(decoded.exp * 1000),
    userAgent: metadata.userAgent || "",
    ipAddress: metadata.ipAddress || "",
  });

  await ActivityLog.create({
    actorUserId: user._id,
    action: "B2B_AGENT_LOGGED_IN",
    entityType: "B2BAccount",
    entityId: b2bAccount._id.toString(),
    ipAddress: metadata.ipAddress || "",
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      userType: user.userType,
      accountStatus: user.accountStatus,
      roles: roleNames,
    },
    b2bAccount,
  };
};

export const getB2BProfile = async (userId) => {
  const [user, account] = await Promise.all([
    User.findById(userId).select("fullName email phone userType accountStatus createdAt"),
    getApprovedB2BAccountOrThrow(userId, { includeBank: true }),
  ]);
  return { user, account };
};

export const updateB2BProfile = async (userId, updates) => {
  const account = await getApprovedB2BAccountOrThrow(userId, { includeBank: true });
  const allowedFields = [
    "contactPerson",
    "contactEmail",
    "contactPhone",
    "registeredAddress",
    "gstNumber",
    "panNumber",
  ];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      account[field] = updates[field];
    }
  }
  if (updates.bankDetails) {
    account.bankDetails = {
      ...(account.bankDetails?.toObject?.() || account.bankDetails || {}),
      ...updates.bankDetails,
    };
  }
  await account.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_PROFILE_UPDATED",
    entityType: "B2BAccount",
    entityId: account._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return account;
};

export const getB2BDashboard = async (userId) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const now = new Date();

  const [
    totalBookings,
    confirmedBookings,
    pendingBookings,
    commissionAgg,
    recentBookings,
    upcomingBookings,
    recentCommissions,
    vehicles,
    tours,
    notifications,
  ] = await Promise.all([
    Booking.countDocuments({ b2bAccountId: account._id }),
    Booking.countDocuments({
      b2bAccountId: account._id,
      bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"] },
    }),
    Booking.countDocuments({
      b2bAccountId: account._id,
      bookingStatus: { $in: ["PENDING_CONFIRMATION", "PENDING_PAYMENT"] },
    }),
    B2BCommission.aggregate([
      { $match: { b2bAccountId: account._id } },
      {
        $group: {
          _id: "$status",
          total: { $sum: "$commissionAmount" },
        },
      },
    ]),
    Booking.find({ b2bAccountId: account._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("bookingReference bookingCategory bookingStatus paymentStatus contactDetails schedule fareBreakdown b2bSnapshot createdAt"),
    Booking.find({
      b2bAccountId: account._id,
      "schedule.startAt": { $gte: now },
      bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "PENDING_PAYMENT"] },
    })
      .sort({ "schedule.startAt": 1 })
      .limit(5)
      .select("bookingReference bookingCategory bookingStatus contactDetails schedule b2bSnapshot"),
    B2BCommission.find({ b2bAccountId: account._id })
      .sort({ bookingDate: -1 })
      .limit(5),
    Vehicle.find({
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    })
      .populate("categoryId", "name slug")
      .limit(6)
      .lean(),
    TourPackage.find({
      approvalStatus: "APPROVED",
      publicationStatus: "PUBLISHED",
      deletedAt: null,
    })
      .limit(6)
      .lean(),
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const byStatus = Object.fromEntries(
    commissionAgg.map((row) => [row._id, roundMoney(row.total)])
  );
  const pendingCommission = byStatus.PENDING || 0;
  const paidCommission = byStatus.PAID || 0;
  const approvedCommission = byStatus.APPROVED || 0;
  const earnedUnpaid = byStatus.EARNED || 0;
  const totalCommissionEarned = addMoney(
    addMoney(earnedUnpaid, approvedCommission),
    paidCommission
  );

  return {
    account: {
      id: account._id,
      businessName: account.businessName,
      pricingPlan: account.pricingPlan,
      commissionMethod: account.commissionMethod,
      commissionConfig: account.commissionConfig,
      minPayoutAmount: account.minPayoutAmount,
      verificationStatus: account.verificationStatus,
    },
    metrics: {
      totalBookings,
      confirmedBookings,
      pendingBookings,
      totalCommissionEarned,
      pendingCommission,
      paidCommission,
    },
    recentBookings,
    upcomingBookings,
    recentCommissions,
    productsCount: {
      vehicles: vehicles.length,
      tours: tours.length,
    },
    notifications,
  };
};

export const getB2BCatalogueAndRates = async (userId) => {
  const account = await getApprovedB2BAccountOrThrow(userId);

  const [vehicles, tours, vehiclePricings, tourPricings] = await Promise.all([
    Vehicle.find({
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    })
      .populate("categoryId", "name slug")
      .lean(),
    TourPackage.find({
      approvalStatus: "APPROVED",
      publicationStatus: "PUBLISHED",
      deletedAt: null,
    })
      .populate("categoryId", "name slug")
      .sort({ isFeatured: -1, createdAt: -1 })
      .lean(),
    VehiclePricing.find({ isActive: true, approvalStatus: "APPROVED", deletedAt: null }).lean(),
    TourPricing.find({ isActive: true }).lean(),
  ]);

  const vpByVehicle = new Map();
  for (const vp of vehiclePricings) {
    const key = vp.vehicleId?.toString();
    if (key && !vpByVehicle.has(key)) vpByVehicle.set(key, vp);
  }
  const tpByTour = new Map();
  for (const tp of tourPricings) {
    const key = tp.tourPackageId?.toString();
    if (key && !tpByTour.has(key)) tpByTour.set(key, tp);
  }

  const enrichedVehicles = await Promise.all(
    vehicles.map(async (v) => {
      const vp = vpByVehicle.get(v._id.toString());
      const samplePublicSubtotal = vp
        ? Number(vp.perDayRate || vp.baseFare || 0)
        : 0;
      const rule = await resolveB2BPricingRule({
        b2bAccount: account,
        productType: "VEHICLE_RENTAL",
        vehicle: v,
        serviceType: vp?.serviceType || "ONE_WAY",
      });
      const quote = calculateB2BQuote({
        b2bAccount: account,
        rule,
        productCommissionConfig: v.b2bCommissionConfig || null,
        publicSubtotal: samplePublicSubtotal,
      });
      return {
        ...v,
        registrationNumber: undefined,
        samplePricing: {
          ...quote,
          perKmRate: vp?.perKmRate || 0,
          perDayRate: vp?.perDayRate || 0,
          baseFare: vp?.baseFare || 0,
        },
      };
    })
  );

  const groupedVehicles = groupIdenticalVehicles(enrichedVehicles);

  const enrichedTours = await Promise.all(
    tours.map(async (t) => {
      const tp = tpByTour.get(t._id.toString());
      const samplePublicSubtotal = tp ? Number(tp.adultPrice || 0) : 0;
      const rule = await resolveB2BPricingRule({
        b2bAccount: account,
        productType: "TOUR_PACKAGE",
        tour: t,
        destinationCity: t.endingLocation || t.startingLocation,
        durationDays: t.durationDays || 1,
      });
      const quote = calculateB2BQuote({
        b2bAccount: account,
        rule,
        productCommissionConfig: t.b2bCommissionConfig || null,
        publicSubtotal: samplePublicSubtotal,
      });
      return {
        ...t,
        samplePricing: quote,
      };
    })
  );

  return {
    account: {
      pricingPlan: account.pricingPlan,
      commissionMethod: account.commissionMethod,
      commissionConfig: account.commissionConfig,
    },
    vehicles: groupedVehicles,
    tours: enrichedTours,
  };
};

export const quoteB2BProduct = async (userId, input) => {
  const account = await getApprovedB2BAccountOrThrow(userId);

  if (input.productType === "VEHICLE_RENTAL") {
    const vehicle = await Vehicle.findOne({
      _id: input.vehicleId,
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    }).populate("categoryId");
    if (!vehicle) throw new ApiError(404, "Verified vehicle not found");

    const publicEst = await calculateVehicleFareEstimate({
      vehicleId: vehicle._id,
      serviceType: input.serviceType || "ONE_WAY",
      operatingMode: input.operatingMode || "WITH_DRIVER",
      startAt: input.startAt || new Date().toISOString(),
      endAt:
        input.endAt ||
        new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      pickupCity: input.pickupCity || vehicle.city,
      estimatedDistanceKm: input.estimatedDistanceKm ?? 100,
    });

    const rule = await resolveB2BPricingRule({
      b2bAccount: account,
      productType: "VEHICLE_RENTAL",
      vehicle,
      serviceType: input.serviceType || "ONE_WAY",
      destinationCity: input.pickupCity || vehicle.city,
      durationDays: publicEst.duration?.days || 1,
    });

    const quote = calculateB2BQuote({
      b2bAccount: account,
      rule,
      productCommissionConfig: vehicle.b2bCommissionConfig || null,
      publicSubtotal:
        publicEst.breakdown.taxableSubtotal ??
        publicEst.breakdown.grossSubtotal ??
        0,
      taxPercent: publicEst.breakdown.taxes?.gstEnabled
        ? Number(publicEst.breakdown.taxes.gstPercentage || 0)
        : 0,
      additionalCharges: 0,
      customerSellingPriceInput: input.customerSellingPrice,
    });

    return { productType: "VEHICLE_RENTAL", vehicleName: vehicle.vehicleName, publicEstimate: publicEst, b2bQuote: quote };
  }

  const tour = await TourPackage.findOne({
    _id: input.tourPackageId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  });
  if (!tour) throw new ApiError(404, "Published tour package not found");

  const publicEst = await calculateTourPriceEstimate({
    tourPackageId: tour._id,
    travelDate: input.travelDate || new Date().toISOString(),
    adults: input.adults || 2,
    children: input.children || 0,
    infants: input.infants || 0,
  });

  const rule = await resolveB2BPricingRule({
    b2bAccount: account,
    productType: "TOUR_PACKAGE",
    tour,
    destinationCity: tour.endingLocation || tour.startingLocation,
    durationDays: tour.durationDays || 1,
  });

  const quote = calculateB2BQuote({
    b2bAccount: account,
    rule,
    productCommissionConfig: tour.b2bCommissionConfig || null,
    publicSubtotal:
      publicEst.breakdown.subtotalBeforeTax ??
      publicEst.breakdown.basePrice ??
      0,
    taxPercent: publicEst.breakdown.gstPercentage ?? 0,
    additionalCharges: 0,
    customerSellingPriceInput: input.customerSellingPrice,
  });

  return { productType: "TOUR_PACKAGE", tourName: tour.name, publicEstimate: publicEst, b2bQuote: quote };
};

const verifyAndApplyPaymentArrangement = async ({
  account,
  paymentArrangement = "FULL_PAYMENT",
  payableAmount,
}) => {
  if (paymentArrangement === "CREDIT_TERMS") {
    if (!account.creditFacilityEligible || !account.permissions?.canRequestCredit) {
      throw new ApiError(403, "Credit facility is not enabled for your agency");
    }
    if (Number(account.availableCredit || 0) < payableAmount) {
      throw new ApiError(
        400,
        `Insufficient B2B credit limit. Available: ₹${account.availableCredit || 0}, Required: ₹${payableAmount}`
      );
    }
    account.availableCredit = subtractMoney(account.availableCredit, payableAmount);
    await account.save();
    return {
      paymentArrangement: "CREDIT_TERMS",
      platformPaymentStatus: "CREDIT_APPROVED",
      creditUsedAmount: payableAmount,
    };
  }
  return {
    paymentArrangement: paymentArrangement || "FULL_PAYMENT",
    platformPaymentStatus: "UNPAID",
    creditUsedAmount: 0,
  };
};

export const createB2BVehicleBooking = async (userId, input) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const start = new Date(input.startAt);
  const end = new Date(input.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new ApiError(400, "Valid startAt and endAt dates are required");
  }

  let linkedCustomerId = null;
  if (input.b2bCustomerId) {
    const cust = await B2BCustomer.findOne({
      _id: input.b2bCustomerId,
      b2bAccountId: account._id,
    }).lean();
    if (!cust) throw new ApiError(404, "Saved B2B customer not found");
    linkedCustomerId = cust._id;
  }

  return withVehicleLock(input.vehicleId, async () => {
    const vehicle = await Vehicle.findOne({
      _id: input.vehicleId,
      verificationStatus: "VERIFIED",
      operationalStatus: "ACTIVE",
      deletedAt: null,
    }).populate("categoryId", "name slug");
    if (!vehicle) throw new ApiError(404, "Verified vehicle not found");

    const overlap = await VehicleAvailability.findOne({
      vehicleId: vehicle._id,
      status: { $in: ["ACTIVE", "CONFIRMED"] },
      startAt: { $lt: end },
      endAt: { $gt: start },
    });
    if (overlap) {
      throw new ApiError(409, "Vehicle is unavailable for the selected dates");
    }

    const publicEst = await calculateVehicleFareEstimate({
      vehicleId: vehicle._id,
      serviceType: input.serviceType,
      operatingMode: input.operatingMode,
      startAt: start,
      endAt: end,
      pickupCity: input.pickupLocation.city,
      estimatedDistanceKm: input.estimatedDistanceKm,
    });

    const rule = await resolveB2BPricingRule({
      b2bAccount: account,
      productType: "VEHICLE_RENTAL",
      vehicle,
      serviceType: input.serviceType,
      destinationCity: input.pickupLocation.city,
      durationDays: publicEst.duration?.days || 1,
    });

    const quote = calculateB2BQuote({
      b2bAccount: account,
      rule,
      productCommissionConfig: vehicle.b2bCommissionConfig || null,
      publicSubtotal:
        publicEst.breakdown.taxableSubtotal ??
        publicEst.breakdown.grossSubtotal ??
        0,
      taxPercent: publicEst.breakdown.taxes?.gstEnabled
        ? Number(publicEst.breakdown.taxes.gstPercentage || 0)
        : 0,
      additionalCharges: 0,
      customerSellingPriceInput: input.customerSellingPrice,
    });

    const paymentInfo = await verifyAndApplyPaymentArrangement({
      account,
      paymentArrangement: input.paymentArrangement,
      payableAmount: quote.finalPayableAmount,
    });

    const bookingReference = generateRef("B2B");
    const customerEmail =
      input.customerDetails.email || account.contactEmail || "guest@challabrothers.com";

    const booking = await Booking.create({
      bookingReference,
      customerId: userId,
      b2bAccountId: account._id,
      bookedByAgentUserId: userId,
      b2bCustomerId: linkedCustomerId,
      companyBookingReference: input.companyBookingReference || "",
      bookingSource: "B2B_PORTAL",
      bookingCategory: "VEHICLE_RENTAL",
      bookingType: input.serviceType,
      operatingMode: input.operatingMode,
      vehicleId: vehicle._id,
      supplierId: vehicle.supplierId,
      bookingStatus: "CONFIRMED",
      paymentStatus: "UNPAID",
      startAt: start,
      endAt: end,
      totalEstimatedPayable: quote.finalPayableAmount,
      schedule: { startAt: start, endAt: end },
      pickupLocation: {
        city: input.pickupLocation.city,
        address: input.pickupLocation.address || "",
      },
      dropLocation: {
        city: input.dropLocation?.city || input.pickupLocation.city,
        address: input.dropLocation?.address || "",
      },
      passengerCount: input.passengerCount,
      luggageNotes: `${input.luggageCount} bags`,
      contactDetails: {
        fullName: input.customerDetails.fullName,
        phone: input.customerDetails.phone,
        email: customerEmail,
      },
      specialRequests: input.specialRequests || "",
      estimatedDistanceKm: input.estimatedDistanceKm,
      rentalDuration: {
        hours: publicEst.duration?.hours || 0,
        days: publicEst.duration?.days || 1,
      },
      vehicleSnapshot: {
        vehicleName: vehicle.vehicleName,
        brand: vehicle.brand,
        model: vehicle.model,
        categoryName: vehicle.categoryId?.name || "",
        registrationNumber: vehicle.registrationNumber,
        seatingCapacity: vehicle.seatingCapacity,
      },
      fareBreakdown: {
        ...publicEst.breakdown,
        publicPrice: quote.publicPrice,
        b2bPurchaseBase: quote.b2bPurchaseBase,
        taxAmount: quote.taxAmount,
        totalAmount: quote.finalPayableAmount,
        currency: "INR",
      },
      b2bSnapshot: quote,
      timeline: [
        {
          eventType: "B2B_BOOKING_CREATED",
          newValue: "CONFIRMED",
          note: `Booked via B2B Portal by ${account.businessName}`,
          actorId: userId,
          actorRole: "B2B",
        },
      ],
    });

    await VehicleAvailability.create({
      vehicleId: vehicle._id,
      supplierId: vehicle.supplierId,
      recordType: "BOOKING",
      status: "CONFIRMED",
      startAt: start,
      endAt: end,
      bookingId: booking._id,
      reason: `B2B Booking ${bookingReference}`,
      createdBy: userId,
    });

    const commission = await B2BCommission.create({
      b2bAccountId: account._id,
      bookingId: booking._id,
      bookingReference,
      customerName: input.customerDetails.fullName,
      productType: "VEHICLE_RENTAL",
      productTitle: vehicle.vehicleName,
      publicPrice: quote.publicPrice,
      b2bPurchasePrice: quote.b2bPurchasePrice,
      customerSellingPrice: quote.customerSellingPrice,
      taxAmount: quote.taxAmount,
      additionalCharges: quote.additionalCharges,
      finalPayableAmount: quote.finalPayableAmount,
      commissionMethod: quote.commissionMethod,
      commissionPercentage: quote.commissionPercentage,
      commissionAmount: quote.commissionAmount,
      status: "EARNED",
      earnedAt: new Date(),
      bookingDate: booking.createdAt,
    });

    await B2BPaymentLedger.create({
      b2bAccountId: account._id,
      bookingId: booking._id,
      bookingReference,
      paymentArrangement: paymentInfo.paymentArrangement,
      customerSellingAmount: quote.customerSellingPrice,
      customerCollectedAmount: 0,
      customerRemainingBalance: quote.customerSellingPrice,
      platformPayableAmount: quote.finalPayableAmount,
      platformPaidAmount: 0,
      platformRemainingBalance: quote.finalPayableAmount,
      creditUsedAmount: paymentInfo.creditUsedAmount,
      platformPaymentStatus: paymentInfo.platformPaymentStatus,
    });

    await notifyB2BAgent({
      userId,
      event: "B2B_BOOKING_CONFIRMED",
      title: `Booking Confirmed: ${bookingReference}`,
      message: `${vehicle.vehicleName} booked for ${input.customerDetails.fullName} (Payable: ₹${quote.finalPayableAmount}, Wallet Commission: +₹${quote.commissionAmount}).`,
      bookingId: booking._id,
      idempotencyKey: `b2b-confirm-${booking._id}`,
    });

    if (quote.commissionAmount > 0) {
      account.walletBalance = addMoney(account.walletBalance || 0, quote.commissionAmount);
      account.walletTransactions.push({
        type: "CREDIT",
        amount: quote.commissionAmount,
        reason: `Commission credited for vehicle booking ${bookingReference}`,
        bookingId: booking._id,
        bookingReference,
      });
      await account.save();
    }

    return { booking, commission, walletBalance: account.walletBalance || 0 };
  });
};

export const createB2BTourBooking = async (userId, input) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  let linkedCustomerId = null;
  if (input.b2bCustomerId) {
    const cust = await B2BCustomer.findOne({
      _id: input.b2bCustomerId,
      b2bAccountId: account._id,
    }).lean();
    if (!cust) throw new ApiError(404, "Saved B2B customer not found");
    linkedCustomerId = cust._id;
  }
  const tour = await TourPackage.findOne({
    _id: input.tourPackageId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  });
  if (!tour) throw new ApiError(404, "Published tour package not found");

  let departure = null;
  const totalTravellers =
    (input.adults || 1) + (input.children || 0) + (input.infants || 0);
  if (input.tourDepartureId) {
    departure = await TourDeparture.findOneAndUpdate(
      {
        _id: input.tourDepartureId,
        tourPackageId: tour._id,
        status: { $in: ["OPEN", "LIMITED"] },
        $expr: {
          $gte: [
            { $subtract: ["$maxGroupCapacity", "$bookedSeats"] },
            totalTravellers,
          ],
        },
      },
      { $inc: { bookedSeats: totalTravellers } },
      { new: true }
    );
    if (!departure) {
      throw new ApiError(409, "Insufficient seats on selected departure");
    }
  }

  const publicEst = await calculateTourPriceEstimate({
    tourPackageId: tour._id,
    travelDate: input.travelDate,
    adults: input.adults,
    children: input.children,
    infants: input.infants,
  });

  const rule = await resolveB2BPricingRule({
    b2bAccount: account,
    productType: "TOUR_PACKAGE",
    tour,
    destinationCity: tour.endingLocation || tour.startingLocation,
    durationDays: tour.durationDays || 1,
  });

  const quote = calculateB2BQuote({
    b2bAccount: account,
    rule,
    productCommissionConfig: tour.b2bCommissionConfig || null,
    publicSubtotal:
      publicEst.breakdown.subtotalBeforeTax ??
      publicEst.breakdown.basePrice ??
      0,
    taxPercent: publicEst.breakdown.gstPercentage ?? 0,
    additionalCharges: 0,
    customerSellingPriceInput: input.customerSellingPrice,
  });

  const start = new Date(input.travelDate);
  const end = new Date(start);
  end.setDate(end.getDate() + (tour.durationDays || 1));

  const bookingReference = generateRef("B2BT");
  const customerEmail =
    input.customerDetails.email || account.contactEmail || "guest@challabrothers.com";

  const booking = await Booking.create({
    bookingReference,
    customerId: userId,
    b2bAccountId: account._id,
    bookedByAgentUserId: userId,
    companyBookingReference: input.companyBookingReference || "",
    bookingSource: "B2B_PORTAL",
    bookingCategory: "TOUR_PACKAGE",
    bookingType: "TOUR_PACKAGE",
    tourPackageId: tour._id,
    tourDepartureId: departure?._id || null,
    supplierId: tour.supplierId,
    bookingStatus: "CONFIRMED",
    paymentStatus: "UNPAID",
    startAt: start,
    endAt: end,
    totalEstimatedPayable: quote.finalPayableAmount,
    schedule: { startAt: start, endAt: end },
    pickupLocation: { city: input.pickupCity || tour.startingLocation },
    dropLocation: { city: tour.endingLocation },
    passengerCount: totalTravellers,
    travellers: {
      adults: input.adults,
      children: input.children,
      infants: input.infants,
      totalTravellers,
    },
    contactDetails: {
      fullName: input.customerDetails.fullName,
      phone: input.customerDetails.phone,
      email: customerEmail,
    },
    specialRequests: input.specialRequests || "",
    tourSnapshot: {
      name: tour.name,
      slug: tour.slug,
      startingLocation: tour.startingLocation,
      endingLocation: tour.endingLocation,
      durationDays: tour.durationDays,
      durationNights: tour.durationNights,
    },
    fareBreakdown: {
      ...publicEst.breakdown,
      publicPrice: quote.publicPrice,
      b2bPurchaseBase: quote.b2bPurchaseBase,
      taxAmount: quote.taxAmount,
      totalAmount: quote.finalPayableAmount,
      currency: "INR",
    },
    b2bSnapshot: quote,
    timeline: [
      {
        eventType: "B2B_TOUR_BOOKING_CREATED",
        newValue: "CONFIRMED",
        note: `Tour booked via B2B Portal by ${account.businessName}`,
        actorId: userId,
        actorRole: "B2B",
      },
    ],
  });

  const commission = await B2BCommission.create({
    b2bAccountId: account._id,
    bookingId: booking._id,
    bookingReference,
    customerName: input.customerDetails.fullName,
    productType: "TOUR_PACKAGE",
    productTitle: tour.name,
    publicPrice: quote.publicPrice,
    b2bPurchasePrice: quote.b2bPurchasePrice,
    customerSellingPrice: quote.customerSellingPrice,
    taxAmount: quote.taxAmount,
    additionalCharges: quote.additionalCharges,
    finalPayableAmount: quote.finalPayableAmount,
    commissionMethod: quote.commissionMethod,
    commissionPercentage: quote.commissionPercentage,
    commissionAmount: quote.commissionAmount,
    status: "EARNED",
    earnedAt: new Date(),
    bookingDate: booking.createdAt,
  });

  if (linkedCustomerId) {
    booking.b2bCustomerId = linkedCustomerId;
    await booking.save();
  }

  const paymentInfo = await verifyAndApplyPaymentArrangement({
    account,
    paymentArrangement: input.paymentArrangement,
    payableAmount: quote.finalPayableAmount,
  });

  await B2BPaymentLedger.create({
    b2bAccountId: account._id,
    bookingId: booking._id,
    bookingReference,
    paymentArrangement: paymentInfo.paymentArrangement,
    customerSellingAmount: quote.customerSellingPrice,
    customerCollectedAmount: 0,
    customerRemainingBalance: quote.customerSellingPrice,
    platformPayableAmount: quote.finalPayableAmount,
    platformPaidAmount: 0,
    platformRemainingBalance: quote.finalPayableAmount,
    creditUsedAmount: paymentInfo.creditUsedAmount,
    platformPaymentStatus: paymentInfo.platformPaymentStatus,
  });

  await notifyB2BAgent({
    userId,
    event: "B2B_BOOKING_CONFIRMED",
    title: `Tour Booking Confirmed: ${bookingReference}`,
    message: `${tour.name} booked for ${input.customerDetails.fullName} (Payable: ₹${quote.finalPayableAmount}, Wallet Commission: +₹${quote.commissionAmount}).`,
    bookingId: booking._id,
    idempotencyKey: `b2b-confirm-${booking._id}`,
  });

  if (quote.commissionAmount > 0) {
    account.walletBalance = addMoney(account.walletBalance || 0, quote.commissionAmount);
    account.walletTransactions.push({
      type: "CREDIT",
      amount: quote.commissionAmount,
      reason: `Commission credited for tour booking ${bookingReference}`,
      bookingId: booking._id,
      bookingReference,
    });
    await account.save();
  }

  return { booking, commission, walletBalance: account.walletBalance || 0 };
};

export const listB2BBookings = async (userId, { status, page = 1, limit = 20 }) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const filter = { b2bAccountId: account._id };
  const now = new Date();

  if (status === "UPCOMING") {
    filter["schedule.startAt"] = { $gte: now };
    filter.bookingStatus = {
      $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "PENDING_PAYMENT", "PENDING_CONFIRMATION"],
    };
  } else if (status === "PENDING") {
    filter.bookingStatus = { $in: ["PENDING_CONFIRMATION", "PENDING_PAYMENT"] };
  } else if (status) {
    filter.bookingStatus = status;
  }

  const skip = (page - 1) * limit;
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getB2BBookingById = async (userId, bookingId) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const booking = await Booking.findOne({
    _id: bookingId,
    b2bAccountId: account._id,
  });
  if (!booking) throw new ApiError(404, "B2B booking not found");
  const commission = await B2BCommission.findOne({ bookingId: booking._id });
  return { booking, commission };
};

export const cancelB2BBooking = async (userId, bookingId, reason = "Cancelled by B2B agent") => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const booking = await Booking.findOne({
    _id: bookingId,
    b2bAccountId: account._id,
  });
  if (!booking) throw new ApiError(404, "B2B booking not found");

  if (["CANCELLED", "COMPLETED"].includes(booking.bookingStatus)) {
    throw new ApiError(400, `Cannot cancel booking in ${booking.bookingStatus} status`);
  }

  const prevStatus = booking.bookingStatus;
  booking.bookingStatus = "CANCELLED";
  booking.timeline.push({
    eventType: "B2B_BOOKING_CANCELLED",
    previousValue: prevStatus,
    newValue: "CANCELLED",
    note: reason,
    actorId: userId,
    actorRole: "B2B",
  });
  await booking.save();

  if (booking.vehicleId) {
    await VehicleAvailability.updateMany(
      { bookingId: booking._id, status: { $in: ["ACTIVE", "CONFIRMED"] } },
      { $set: { status: "CANCELLED" } }
    );
  }
  if (booking.tourDepartureId) {
    await TourDeparture.findByIdAndUpdate(booking.tourDepartureId, {
      $inc: { bookedSeats: -(booking.travellers?.totalTravellers || 1) },
    });
  }

  const commission = await B2BCommission.findOne({ bookingId: booking._id });
  if (commission && !["CANCELLED", "REVERSED"].includes(commission.status)) {
    commission.status =
      commission.status === "PAID" || commission.status === "APPROVED"
        ? "REVERSED"
        : "CANCELLED";
    commission.reversedAt = new Date();
    commission.reversalReason = reason;
    await commission.save();
    if (commission.commissionAmount > 0) {
      account.walletBalance = Math.max(
        0,
        subtractMoney(account.walletBalance || 0, commission.commissionAmount)
      );
      account.walletTransactions.push({
        type: "DEBIT",
        amount: commission.commissionAmount,
        reason: `Commission reversed for cancelled booking ${booking.bookingReference}`,
        bookingId: booking._id,
        bookingReference: booking.bookingReference,
      });
      await account.save();
    }
  }

  const ledger = await B2BPaymentLedger.findOne({ bookingId: booking._id });
  if (ledger && ledger.creditUsedAmount > 0) {
    account.availableCredit = addMoney(
      account.availableCredit || 0,
      ledger.creditUsedAmount
    );
    await account.save();
  }

  await notifyB2BAgent({
    userId,
    event: "B2B_BOOKING_CANCELLED",
    title: `Booking Cancelled: ${booking.bookingReference}`,
    message: `Booking ${booking.bookingReference} was cancelled. Reason: ${reason}`,
    bookingId: booking._id,
    idempotencyKey: `b2b-cancel-${booking._id}`,
  });

  return { booking, commission };
};

export const listB2BCommissions = async (userId, { status, page = 1, limit = 30 }) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const filter = { b2bAccountId: account._id };
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [commissions, total, agg, eligibleAgg] = await Promise.all([
    B2BCommission.find(filter)
      .sort({ bookingDate: -1 })
      .skip(skip)
      .limit(limit),
    B2BCommission.countDocuments(filter),
    B2BCommission.aggregate([
      { $match: { b2bAccountId: account._id } },
      { $group: { _id: "$status", total: { $sum: "$commissionAmount" } } },
    ]),
    B2BCommission.aggregate([
      {
        $match: {
          b2bAccountId: account._id,
          status: { $in: ["EARNED", "APPROVED"] },
          payoutId: null,
        },
      },
      { $group: { _id: null, total: { $sum: "$commissionAmount" } } },
    ]),
  ]);

  const summaryMap = Object.fromEntries(
    agg.map((r) => [r._id, roundMoney(r.total)])
  );
  const eligibleForPayout = roundMoney(eligibleAgg[0]?.total || 0);
  const totalEarnedAndApproved = addMoney(
    summaryMap.EARNED || 0,
    summaryMap.APPROVED || 0
  );
  const payoutRequested = Math.max(
    0,
    subtractMoney(totalEarnedAndApproved, eligibleForPayout)
  );

  return {
    commissions,
    summary: {
      pending: summaryMap.PENDING || 0,
      earned: summaryMap.EARNED || 0,
      approved: summaryMap.APPROVED || 0,
      eligibleForPayout,
      payoutRequested,
      paid: summaryMap.PAID || 0,
      reversed: addMoney(summaryMap.REVERSED || 0, summaryMap.CANCELLED || 0),
      totalEarned: addMoney(totalEarnedAndApproved, summaryMap.PAID || 0),
      minPayoutAmount: account.minPayoutAmount || 1000,
    },
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const listB2BPayouts = async (userId) => {
  const account = await getApprovedB2BAccountOrThrow(userId);
  const payouts = await B2BPayout.find({ b2bAccountId: account._id }).sort({
    createdAt: -1,
  });
  return { payouts, minPayoutAmount: account.minPayoutAmount || 1000 };
};

export const requestB2BPayout = async (userId, { paymentMethod = "BANK_TRANSFER" }) => {
  const account = await getApprovedB2BAccountOrThrow(userId, { includeBank: true });

  const eligibleCommissions = await B2BCommission.find({
    b2bAccountId: account._id,
    status: { $in: ["EARNED", "APPROVED"] },
    payoutId: null,
  });

  const totalEligible = eligibleCommissions.reduce(
    (sum, c) => addMoney(sum, c.commissionAmount),
    0
  );

  const minPayout = Number(account.minPayoutAmount || 1000);
  if (totalEligible < minPayout) {
    throw new ApiError(
      400,
      `Minimum payout amount is ₹${minPayout}. Available eligible commission: ₹${totalEligible}`
    );
  }

  const bank = account.bankDetails || {};
  if (paymentMethod === "BANK_TRANSFER" && (!bank.accountNumber || !bank.ifscCode)) {
    throw new ApiError(
      400,
      "Please update your bank account number and IFSC code in B2B Profile before requesting a bank payout"
    );
  }
  if (paymentMethod === "UPI" && !bank.upiId) {
    throw new ApiError(
      400,
      "Please add your UPI ID in B2B Profile before requesting a UPI payout"
    );
  }

  const payout = await B2BPayout.create({
    payoutReference: generateRef("PAY"),
    b2bAccountId: account._id,
    commissionIds: eligibleCommissions.map((c) => c._id),
    amount: totalEligible,
    paymentMethod,
    bankDetailsSnapshot: {
      accountHolderName: bank.accountHolderName || account.contactPerson,
      accountNumber: bank.accountNumber || "",
      accountNumberMasked: maskAccountNumber(bank.accountNumber),
      ifscCode: bank.ifscCode || "",
      bankName: bank.bankName || "",
      upiId: bank.upiId || "",
    },
    status: "PENDING",
    requestedBy: userId,
  });

  await B2BCommission.updateMany(
    { _id: { $in: eligibleCommissions.map((c) => c._id) } },
    { $set: { payoutId: payout._id } }
  );

  // Immediately deduct requested payout amount from agent wallet
  account.walletBalance = Math.max(
    0,
    subtractMoney(account.walletBalance || 0, totalEligible)
  );
  account.walletTransactions.push({
    type: "DEBIT",
    amount: totalEligible,
    reason: `Payout requested (${payout.payoutReference}) via ${paymentMethod === "UPI" ? "UPI" : "Bank Transfer"}`,
    bookingReference: payout.payoutReference,
  });
  await account.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "B2B_PAYOUT_REQUESTED",
    entityType: "B2BPayout",
    entityId: payout._id.toString(),
    changes: { amount: totalEligible, paymentMethod, walletBalance: account.walletBalance },
  });

  return { payout, walletBalance: account.walletBalance };
};
