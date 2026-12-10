import crypto from "node:crypto";
import {
  ActivityLog,
  Destination,
  Hotel,
  RoomType,
  SupplierProfile,
  TourCategory,
  TourDeparture,
  TourEnquiry,
  TourPackage,
  TourPricing,
  Vehicle,
  VehicleCategory,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const getSupplierOrThrow = async (userId) => {
  const supplier = await SupplierProfile.findOne({ userId });
  if (!supplier) {
    throw new ApiError(404, "Supplier profile not found");
  }
  return supplier;
};

const validateLinkedInventory = async ({
  destinationIds,
  categoryId,
  linkedHotels = [],
  linkedTransport = [],
}) => {
  if (destinationIds?.length > 0) {
    const count = await Destination.countDocuments({
      _id: { $in: destinationIds },
    });
    if (count !== destinationIds.length) {
      throw new ApiError(400, "One or more destinationIds do not exist");
    }
  }

  if (categoryId) {
    const cat = await TourCategory.findById(categoryId);
    if (!cat || !cat.isActive) {
      throw new ApiError(400, "Invalid or inactive tour category");
    }
  }

  for (const h of linkedHotels) {
    if (h.hotelId) {
      const exists = await Hotel.exists({ _id: h.hotelId, deletedAt: null });
      if (!exists) throw new ApiError(400, `Linked hotel ${h.hotelId} not found`);
    }
    if (h.roomTypeId) {
      const exists = await RoomType.exists({ _id: h.roomTypeId, deletedAt: null });
      if (!exists) throw new ApiError(400, `Linked roomType ${h.roomTypeId} not found`);
    }
  }

  for (const t of linkedTransport) {
    if (t.vehicleId) {
      const exists = await Vehicle.exists({ _id: t.vehicleId, deletedAt: null });
      if (!exists) throw new ApiError(400, `Linked vehicle ${t.vehicleId} not found`);
    }
    if (t.vehicleCategoryId) {
      const exists = await VehicleCategory.exists({ _id: t.vehicleCategoryId });
      if (!exists)
        throw new ApiError(400, `Linked vehicleCategory ${t.vehicleCategoryId} not found`);
    }
  }
};

// ==================== DESTINATIONS ====================

export const listPublicDestinations = async ({ country, isFeatured, page = 1, limit = 20 }) => {
  const filter = { isActive: true };
  if (country) filter.country = new RegExp(escapeRegex(country), "i");
  if (isFeatured !== undefined) filter.isFeatured = isFeatured;

  const skip = (page - 1) * limit;
  const [destinations, total] = await Promise.all([
    Destination.find(filter)
      .select("-createdBy -updatedBy")
      .sort({ isFeatured: -1, name: 1 })
      .skip(skip)
      .limit(limit),
    Destination.countDocuments(filter),
  ]);

  return {
    destinations,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getPublicDestinationBySlug = async (slug) => {
  const dest = await Destination.findOne({
    slug: slug.toLowerCase(),
    isActive: true,
  }).select("-createdBy -updatedBy");
  if (!dest) throw new ApiError(404, "Destination not found");
  return dest;
};

export const listAdminDestinations = async ({ page = 1, limit = 20, search }) => {
  const filter = {};
  if (search) {
    const r = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: r }, { country: r }, { city: r }];
  }
  const skip = (page - 1) * limit;
  const [destinations, total] = await Promise.all([
    Destination.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Destination.countDocuments(filter),
  ]);
  return {
    destinations,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const createDestination = async (actorUser, payload) => {
  let slug = payload.slug || toSlug(payload.name);
  const dup = await Destination.findOne({ slug });
  if (dup) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const dest = await Destination.create({
    ...payload,
    slug,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "DESTINATION_CREATED",
    entityType: "Destination",
    entityId: dest._id.toString(),
    changes: { name: dest.name, country: dest.country },
  });

  return dest;
};

export const updateDestination = async (actorUser, id, updates) => {
  if (updates.slug) {
    const dup = await Destination.findOne({
      slug: updates.slug,
      _id: { $ne: id },
    });
    if (dup) throw new ApiError(409, "Destination slug already in use");
  }

  const dest = await Destination.findByIdAndUpdate(
    id,
    { $set: { ...updates, updatedBy: actorUser.id } },
    { new: true, runValidators: true }
  );
  if (!dest) throw new ApiError(404, "Destination not found");

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "DESTINATION_UPDATED",
    entityType: "Destination",
    entityId: dest._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return dest;
};

// ==================== TOUR CATEGORIES ====================

export const listTourCategories = async ({ activeOnly = false } = {}) => {
  const filter = activeOnly ? { isActive: true } : {};
  return TourCategory.find(filter).sort({ displayOrder: 1, name: 1 });
};

export const createTourCategory = async (actorUser, payload) => {
  const slug = payload.slug || toSlug(payload.name);
  const dup = await TourCategory.findOne({
    $or: [{ name: payload.name }, { slug }],
  });
  if (dup) throw new ApiError(409, "Tour category already exists");

  const cat = await TourCategory.create({ ...payload, slug });
  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_CATEGORY_CREATED",
    entityType: "TourCategory",
    entityId: cat._id.toString(),
    changes: { name: cat.name },
  });
  return cat;
};

// ==================== SUPPLIER TOURS ====================

export const createSupplierTour = async (userId, payload) => {
  const supplier = await getSupplierOrThrow(userId);
  await validateLinkedInventory(payload);

  let slug = payload.slug || toSlug(payload.name);
  if (await TourPackage.exists({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const tour = await TourPackage.create({
    ...payload,
    slug,
    supplierId: supplier._id,
    approvalStatus: "DRAFT",
    publicationStatus: "UNPUBLISHED",
    createdBy: userId,
  });

  await ActivityLog.create({
    actorUserId: userId,
    action: "TOUR_PACKAGE_CREATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { name: tour.name, classification: tour.classification },
  });

  return tour;
};

export const listSupplierTours = async (userId, { page = 1, limit = 20 }) => {
  const supplier = await getSupplierOrThrow(userId);
  const filter = { supplierId: supplier._id, deletedAt: null };
  const skip = (page - 1) * limit;

  const [tours, total] = await Promise.all([
    TourPackage.find(filter)
      .populate("categoryId", "name slug")
      .populate("destinationIds", "name slug country")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TourPackage.countDocuments(filter),
  ]);

  return {
    tours,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const updateSupplierTour = async (userId, tourId, updates) => {
  const supplier = await getSupplierOrThrow(userId);
  const tour = await TourPackage.findOne({
    _id: tourId,
    supplierId: supplier._id,
    deletedAt: null,
  });
  if (!tour) throw new ApiError(404, "Tour package not found");

  await validateLinkedInventory(updates);
  Object.assign(tour, updates, { updatedBy: userId });
  await tour.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "TOUR_PACKAGE_UPDATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { updatedFields: Object.keys(updates) },
  });

  return tour;
};

export const submitSupplierTour = async (userId, tourId) => {
  const supplier = await getSupplierOrThrow(userId);
  const tour = await TourPackage.findOne({
    _id: tourId,
    supplierId: supplier._id,
    deletedAt: null,
  }).select("+statusHistory");

  if (!tour) throw new ApiError(404, "Tour package not found");
  if (!["DRAFT", "REJECTED"].includes(tour.approvalStatus)) {
    throw new ApiError(
      400,
      `Cannot submit tour from status ${tour.approvalStatus}`
    );
  }

  const prev = tour.approvalStatus;
  tour.approvalStatus = "SUBMITTED";
  tour.statusHistory.push({
    fromStatus: prev,
    toStatus: "SUBMITTED",
    remarks: "Submitted by supplier",
    changedBy: userId,
  });
  await tour.save();

  await ActivityLog.create({
    actorUserId: userId,
    action: "TOUR_PACKAGE_SUBMITTED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { from: prev, to: "SUBMITTED" },
  });

  return tour;
};

export const upsertTourItinerary = async (
  actorUser,
  tourId,
  itinerary,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: tourId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }

  const tour = await TourPackage.findOne(filter);
  if (!tour) throw new ApiError(404, "Tour package not found");

  const sorted = [...itinerary].sort((a, b) => a.dayNumber - b.dayNumber);
  tour.itinerary = sorted;
  tour.updatedBy = actorUser.id;
  await tour.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_ITINERARY_UPDATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { daysCount: sorted.length },
  });

  return tour;
};

export const createTourPricing = async (
  actorUser,
  tourId,
  payload,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: tourId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }
  const tour = await TourPackage.findOne(filter);
  if (!tour) throw new ApiError(404, "Tour package not found");

  const pricing = await TourPricing.create({
    ...payload,
    tourPackageId: tour._id,
    supplierId: tour.supplierId,
    createdBy: actorUser.id,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_PRICING_CREATED",
    entityType: "TourPricing",
    entityId: pricing._id.toString(),
    changes: { tourPackageId: tour._id.toString(), adultPrice: pricing.adultPrice },
  });

  return pricing;
};

export const createTourDeparture = async (
  actorUser,
  tourId,
  payload,
  { supplierUserId = null } = {}
) => {
  const filter = { _id: tourId, deletedAt: null };
  if (supplierUserId) {
    const supplier = await getSupplierOrThrow(supplierUserId);
    filter.supplierId = supplier._id;
  }
  const tour = await TourPackage.findOne(filter);
  if (!tour) throw new ApiError(404, "Tour package not found");

  const departure = await TourDeparture.create({
    ...payload,
    tourPackageId: tour._id,
    supplierId: tour.supplierId,
    bookedCount: 0,
    remainingCapacity: payload.maxGroupCapacity,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_DEPARTURE_CREATED",
    entityType: "TourDeparture",
    entityId: departure._id.toString(),
    changes: {
      tourPackageId: tour._id.toString(),
      departureDate: departure.departureDate,
      maxGroupCapacity: departure.maxGroupCapacity,
    },
  });

  return departure;
};

// ==================== ADMIN TOURS & ENQUIRIES ====================

const getOrCreatePlatformSupplier = async (actorUser) => {
  let supplier =
    (await SupplierProfile.findOne({ userId: actorUser.id })) ||
    (await SupplierProfile.findOne({ verificationStatus: "APPROVED" }));

  if (!supplier) {
    supplier = await SupplierProfile.create({
      userId: actorUser.id,
      businessName: "Challa Brothers Tour & Travels",
      brandName: "Challa Brothers",
      supplierType: "MULTI_SERVICE_SUPPLIER",
      contactPerson: actorUser.fullName || "Challa Brothers Admin",
      contactEmail: actorUser.email || "admin@challabrothers.com",
      contactPhone: actorUser.phone || "+917991273003",
      city: "Varanasi",
      state: "Uttar Pradesh",
      country: "India",
      verificationStatus: "APPROVED",
      isActive: true,
    });
  }
  return supplier;
};

const syncTourBasePricing = async (tour, actorUserId, priceValue) => {
  if (priceValue === undefined || priceValue === null || priceValue === "") {
    return null;
  }
  const adultPrice = Number(priceValue);
  if (!Number.isFinite(adultPrice) || adultPrice < 0) {
    throw new ApiError(400, "Valid base price per person is required");
  }

  let pricing = await TourPricing.findOne({
    tourPackageId: tour._id,
    isActive: true,
  }).sort({ createdAt: -1 });

  if (pricing) {
    pricing.adultPrice = adultPrice;
    pricing.updatedBy = actorUserId;
    await pricing.save();
  } else {
    pricing = await TourPricing.create({
      tourPackageId: tour._id,
      supplierId: tour.supplierId,
      pricingTitle: "Standard Package Fare",
      adultPrice,
      childPrice: Math.round(adultPrice * 0.7),
      infantPrice: 0,
      isActive: true,
      createdBy: actorUserId,
    });
  }
  return pricing.adultPrice;
};

export const listAdminTours = async ({
  page = 1,
  limit = 20,
  approvalStatus,
  publicationStatus,
  classification,
}) => {
  const filter = { deletedAt: null };
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (publicationStatus) filter.publicationStatus = publicationStatus;
  if (classification) filter.classification = classification;

  const skip = (page - 1) * limit;
  const [tours, total] = await Promise.all([
    TourPackage.find(filter)
      .populate("supplierId", "businessName brandName")
      .populate("categoryId", "name slug")
      .populate("destinationIds", "name slug country")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TourPackage.countDocuments(filter),
  ]);

  const tourIds = tours.map((t) => t._id);
  const activePricings = tourIds.length
    ? await TourPricing.find({
        tourPackageId: { $in: tourIds },
        isActive: true,
      }).sort({ createdAt: -1 })
    : [];
  const priceMap = new Map();
  for (const p of activePricings) {
    const key = p.tourPackageId.toString();
    if (!priceMap.has(key)) priceMap.set(key, p.adultPrice);
  }

  const enrichedTours = tours.map((t) => ({
    ...t.toObject(),
    startingPrice: priceMap.get(t._id.toString()) ?? 0,
  }));

  return {
    tours: enrichedTours,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const adminCreateTour = async (actorUser, payload) => {
  const supplier = await getOrCreatePlatformSupplier(actorUser);
  let categoryId = payload.categoryId;
  if (!categoryId) {
    let firstCat = await TourCategory.findOne({ isActive: true }).sort({
      displayOrder: 1,
      createdAt: 1,
    });
    if (!firstCat) {
      firstCat = await TourCategory.create({
        name: "Pilgrimage & Heritage",
        slug: "pilgrimage-heritage",
        description: "Spiritual, pilgrimage, and heritage tour packages",
        isActive: true,
        displayOrder: 1,
      });
    }
    categoryId = firstCat._id;
  }

  const { startingPrice, adultPrice, ...rest } = payload;
  await validateLinkedInventory({ ...rest, categoryId });

  let slug = rest.slug || toSlug(rest.name);
  if (await TourPackage.exists({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const tour = await TourPackage.create({
    ...rest,
    categoryId,
    slug,
    supplierId: supplier._id,
    approvalStatus: rest.approvalStatus || "APPROVED",
    publicationStatus: rest.publicationStatus || "PUBLISHED",
    isFeatured: Boolean(rest.isFeatured),
    createdBy: actorUser.id,
  });

  const resolvedPrice = await syncTourBasePricing(
    tour,
    actorUser.id,
    startingPrice ?? adultPrice
  );

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_PACKAGE_CREATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { name: tour.name, byAdmin: true },
  });

  return { ...tour.toObject(), startingPrice: resolvedPrice ?? 0 };
};

export const adminUpdateTour = async (actorUser, tourId, payload) => {
  const tour = await TourPackage.findOne({ _id: tourId, deletedAt: null });
  if (!tour) throw new ApiError(404, "Tour package not found");

  const { startingPrice, adultPrice, ...updates } = payload;
  await validateLinkedInventory(updates);

  Object.assign(tour, updates, { updatedBy: actorUser.id });
  await tour.save();

  const resolvedPrice = await syncTourBasePricing(
    tour,
    actorUser.id,
    startingPrice ?? adultPrice
  );

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_PACKAGE_UPDATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { updatedFields: Object.keys(payload), byAdmin: true },
  });

  return {
    ...tour.toObject(),
    ...(resolvedPrice !== null ? { startingPrice: resolvedPrice } : {}),
  };
};

export const adminDeleteTour = async (actorUser, tourId) => {
  const tour = await TourPackage.findOne({ _id: tourId, deletedAt: null });
  if (!tour) throw new ApiError(404, "Tour package not found");

  tour.deletedAt = new Date();
  tour.publicationStatus = "UNPUBLISHED";
  tour.updatedBy = actorUser.id;
  await tour.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_PACKAGE_DELETED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { name: tour.name },
  });

  return { id: tour._id.toString(), deleted: true };
};

export const adminUpdateTourStatus = async (
  actorUser,
  tourId,
  { approvalStatus, publicationStatus, isFeatured, remarks }
) => {
  const tour = await TourPackage.findOne({
    _id: tourId,
    deletedAt: null,
  }).select("+adminRemarks +statusHistory");
  if (!tour) throw new ApiError(404, "Tour package not found");

  if (
    publicationStatus === "PUBLISHED" &&
    (approvalStatus || tour.approvalStatus) !== "APPROVED"
  ) {
    throw new ApiError(400, "Tour must be APPROVED before it can be PUBLISHED");
  }

  const prevApproval = tour.approvalStatus;
  if (approvalStatus !== undefined) tour.approvalStatus = approvalStatus;
  if (publicationStatus !== undefined) tour.publicationStatus = publicationStatus;
  if (isFeatured !== undefined) tour.isFeatured = isFeatured;
  if (remarks) tour.adminRemarks = remarks;
  tour.updatedBy = actorUser.id;

  tour.statusHistory.push({
    fromStatus: prevApproval,
    toStatus: tour.approvalStatus,
    remarks: remarks || `Publication: ${tour.publicationStatus}`,
    changedBy: actorUser.id,
  });
  await tour.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_STATUS_UPDATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: {
      approvalStatus: tour.approvalStatus,
      publicationStatus: tour.publicationStatus,
      remarks,
    },
  });

  return tour;
};

// ==================== PUBLIC TOURS & ENQUIRIES ====================

const PUBLIC_TOUR_FIELDS =
  "name slug shortDescription description destinationIds classification startingLocation endingLocation durationDays durationNights images categoryId highlights inclusions exclusions importantInfo termsAndConditions cancellationPolicy bookingInstructions linkedHotels linkedTransport itinerary isFeatured seo b2bCommissionConfig";

export const listPublicTours = async ({ classification, page = 1, limit = 20 }) => {
  const filter = {
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  };
  if (classification) filter.classification = classification;

  const skip = (page - 1) * limit;
  const [tours, total] = await Promise.all([
    TourPackage.find(filter)
      .select(PUBLIC_TOUR_FIELDS)
      .populate("categoryId", "name slug")
      .populate("destinationIds", "name slug country city")
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TourPackage.countDocuments(filter),
  ]);

  return {
    tours,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getPublicTourBySlug = async (slug) => {
  const tour = await TourPackage.findOne({
    slug: slug.toLowerCase(),
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  })
    .select(PUBLIC_TOUR_FIELDS)
    .populate("categoryId", "name slug")
    .populate("destinationIds", "name slug country city")
    .populate("linkedHotels.hotelId", "name slug starRating city")
    .populate("linkedTransport.vehicleCategoryId", "name slug vehicleType")
    .populate("itinerary.sightseeingIds", "name city category defaultDuration bestTimeToVisit imageUrl shortDescription");

  if (!tour) throw new ApiError(404, "Tour package not found");
  const basePricing = await TourPricing.findOne({
    tourPackageId: tour._id,
    isActive: true,
  })
    .sort({ adultPrice: 1 })
    .lean();
  return {
    ...tour.toObject(),
    startingPrice: basePricing?.adultPrice ?? 0,
  };
};

export const getPublicTourDepartures = async (tourId) => {
  const tour = await TourPackage.findOne({
    _id: tourId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  });
  if (!tour) throw new ApiError(404, "Tour package not found");

  return TourDeparture.find({
    tourPackageId: tour._id,
    status: { $in: ["OPEN", "LIMITED"] },
    bookingCutoffDate: { $gte: new Date() },
  }).sort({ departureDate: 1 });
};

export const searchPublicTours = async (input) => {
  const filter = {
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  };
  if (input.classification) filter.classification = input.classification;
  if (input.categoryId) filter.categoryId = input.categoryId;
  if (input.minDays || input.maxDays) {
    filter.durationDays = {};
    if (input.minDays) filter.durationDays.$gte = input.minDays;
    if (input.maxDays) filter.durationDays.$lte = input.maxDays;
  }

  if (input.destinationSlug || input.destinationQuery) {
    const destFilter = { isActive: true };
    if (input.destinationSlug) destFilter.slug = input.destinationSlug.toLowerCase();
    if (input.destinationQuery) {
      const r = new RegExp(escapeRegex(input.destinationQuery), "i");
      destFilter.$or = [{ name: r }, { country: r }, { city: r }];
    }
    const matchingDests = await Destination.find(destFilter).select("_id");
    filter.destinationIds = { $in: matchingDests.map((d) => d._id) };
  }

  const tours = await TourPackage.find(filter)
    .select(PUBLIC_TOUR_FIELDS)
    .populate("categoryId", "name slug")
    .populate("destinationIds", "name slug country city");

  const enriched = [];
  for (const tour of tours) {
    if (input.travelDate) {
      const hasDep = await TourDeparture.exists({
        tourPackageId: tour._id,
        status: { $in: ["OPEN", "LIMITED"] },
        departureDate: { $gte: new Date(input.travelDate) },
      });
      if (!hasDep) continue;
    }

    const basePricing = await TourPricing.findOne({
      tourPackageId: tour._id,
      isActive: true,
    }).sort({ adultPrice: 1 });

    const startingPrice = basePricing?.adultPrice ?? null;
    if (
      input.minBudget !== undefined &&
      (startingPrice === null || startingPrice < input.minBudget)
    ) {
      continue;
    }
    if (
      input.maxBudget !== undefined &&
      (startingPrice === null || startingPrice > input.maxBudget)
    ) {
      continue;
    }

    enriched.push({ tour, startingPrice });
  }

  enriched.sort((a, b) => {
    if (input.sortBy === "price_desc")
      return (b.startingPrice ?? -1) - (a.startingPrice ?? -1);
    if (input.sortBy === "duration_asc")
      return a.tour.durationDays - b.tour.durationDays;
    if (input.sortBy === "duration_desc")
      return b.tour.durationDays - a.tour.durationDays;
    return (a.startingPrice ?? Infinity) - (b.startingPrice ?? Infinity);
  });

  const total = enriched.length;
  const startIdx = (input.page - 1) * input.limit;
  const paged = enriched.slice(startIdx, startIdx + input.limit);

  return {
    tours: paged,
    pagination: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages: Math.ceil(total / input.limit),
    },
  };
};

// ==================== ENQUIRIES ====================

export const createTourEnquiry = async (payload, customerId = null) => {
  const enquiryRef = `ENQ-${new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const enquiry = await TourEnquiry.create({
    ...payload,
    enquiryRef,
    customerId,
    status: "NEW",
  });

  return {
    id: enquiry._id,
    enquiryRef: enquiry.enquiryRef,
    status: enquiry.status,
    preferredDestination: enquiry.preferredDestination,
    createdAt: enquiry.createdAt,
  };
};

export const listAdminEnquiries = async ({
  page = 1,
  limit = 20,
  status,
  assignedTo,
}) => {
  const filter = {};
  if (status) filter.status = status;
  if (assignedTo) filter.assignedTo = assignedTo;

  const skip = (page - 1) * limit;
  const [enquiries, total] = await Promise.all([
    TourEnquiry.find(filter)
      .select("+internalNotes +history")
      .populate("tourPackageId", "name slug")
      .populate("assignedTo", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TourEnquiry.countDocuments(filter),
  ]);

  return {
    enquiries,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const adminUpdateEnquiry = async (
  actorUser,
  id,
  { status, assignedTo, internalNote, remarks }
) => {
  const enquiry = await TourEnquiry.findById(id).select("+internalNotes +history");
  if (!enquiry) throw new ApiError(404, "Tour enquiry not found");

  const prevStatus = enquiry.status;
  if (status !== undefined) enquiry.status = status;
  if (assignedTo !== undefined) enquiry.assignedTo = assignedTo;
  if (internalNote) {
    enquiry.internalNotes.push({
      note: internalNote,
      addedBy: actorUser.id,
      addedAt: new Date(),
    });
  }
  if (status !== undefined || assignedTo !== undefined) {
    enquiry.history.push({
      fromStatus: prevStatus,
      toStatus: enquiry.status,
      remarks: remarks || "",
      changedBy: actorUser.id,
    });
  }

  await enquiry.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "TOUR_ENQUIRY_UPDATED",
    entityType: "TourEnquiry",
    entityId: enquiry._id.toString(),
    changes: { status: enquiry.status, assignedTo: enquiry.assignedTo },
  });

  return enquiry;
};
