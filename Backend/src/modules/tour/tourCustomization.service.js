import {
  AccommodationCategory,
  RoomCategory,
  SightseeingLocation,
  TourAddon,
  TourAddonCategory,
  TourPackage,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

const toSlug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toCode = (text) =>
  String(text || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

// ==================== Sightseeing Locations ====================
export const listSightseeingLocations = async ({ city, category, search, isActive } = {}) => {
  const filter = {};
  if (city) filter.city = new RegExp(`^${city.trim()}$`, "i");
  if (category) filter.category = category;
  if (isActive !== undefined && isActive !== "") {
    filter.isActive = isActive === true || isActive === "true";
  }
  if (search) {
    const rx = new RegExp(search.trim(), "i");
    filter.$or = [{ name: rx }, { city: rx }, { shortDescription: rx }];
  }
  const locations = await SightseeingLocation.find(filter)
    .sort({ city: 1, displayOrder: 1, name: 1 })
    .lean();
  const cities = await SightseeingLocation.distinct("city");
  return { locations, cities: cities.sort() };
};

export const createSightseeingLocation = async (payload) => {
  const baseSlug = toSlug(`${payload.city}-${payload.name}`);
  let slug = baseSlug;
  if (await SightseeingLocation.exists({ slug })) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }
  return SightseeingLocation.create({ ...payload, slug });
};

export const updateSightseeingLocation = async (id, payload) => {
  const doc = await SightseeingLocation.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw new ApiError(404, "Sightseeing location not found");
  return doc;
};

export const deleteSightseeingLocation = async (id) => {
  const doc = await SightseeingLocation.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Sightseeing location not found");
  return { deleted: true };
};

// ==================== Accommodation & Room Categories ====================
export const listAccommodationCategories = async () => {
  return AccommodationCategory.find()
    .populate("allowedRoomCategoryIds", "name slug maxOccupancy defaultPrice pricingUnit isActive")
    .sort({ displayOrder: 1, name: 1 })
    .lean();
};

export const createAccommodationCategory = async (payload) => {
  const baseSlug = toSlug(payload.name);
  let slug = baseSlug;
  if (await AccommodationCategory.exists({ slug })) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }
  return AccommodationCategory.create({ ...payload, slug });
};

export const updateAccommodationCategory = async (id, payload) => {
  const doc = await AccommodationCategory.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw new ApiError(404, "Accommodation category not found");
  return doc;
};

export const deleteAccommodationCategory = async (id) => {
  const doc = await AccommodationCategory.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Accommodation category not found");
  return { deleted: true };
};

export const listRoomCategories = async () => {
  return RoomCategory.find().sort({ displayOrder: 1, name: 1 }).lean();
};

export const createRoomCategory = async (payload) => {
  const baseSlug = toSlug(payload.name);
  let slug = baseSlug;
  if (await RoomCategory.exists({ slug })) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }
  return RoomCategory.create({ ...payload, slug });
};

export const updateRoomCategory = async (id, payload) => {
  const doc = await RoomCategory.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw new ApiError(404, "Room category not found");
  return doc;
};

export const deleteRoomCategory = async (id) => {
  const doc = await RoomCategory.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Room category not found");
  return { deleted: true };
};

// ==================== Add-on Categories & Add-ons ====================
export const listAddonCategories = async () => {
  return TourAddonCategory.find().sort({ displayOrder: 1, name: 1 }).lean();
};

export const createAddonCategory = async (payload) => {
  const baseSlug = toSlug(payload.name);
  let slug = baseSlug;
  if (await TourAddonCategory.exists({ slug })) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }
  return TourAddonCategory.create({ ...payload, slug });
};

export const updateAddonCategory = async (id, payload) => {
  const doc = await TourAddonCategory.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw new ApiError(404, "Add-on category not found");
  return doc;
};

export const deleteAddonCategory = async (id) => {
  const inUse = await TourAddon.exists({ categoryId: id });
  if (inUse) {
    throw new ApiError(400, "Cannot delete category while add-ons belong to it");
  }
  const doc = await TourAddonCategory.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Add-on category not found");
  return { deleted: true };
};

export const listTourAddons = async ({ categoryId, tourPackageId } = {}) => {
  const filter = {};
  if (categoryId) filter.categoryId = categoryId;
  if (tourPackageId) {
    filter.$or = [{ scope: "GLOBAL" }, { tourPackageIds: tourPackageId }];
  }
  return TourAddon.find(filter)
    .populate("categoryId", "name slug displayOrder isActive")
    .populate("tourPackageIds", "name slug")
    .sort({ displayOrder: 1, name: 1 })
    .lean();
};

export const createTourAddon = async (payload) => {
  const baseCode = toCode(payload.code || payload.name);
  let code = baseCode;
  if (await TourAddon.exists({ code })) {
    code = `${baseCode}_${Date.now().toString(36).toUpperCase().slice(-4)}`;
  }
  return TourAddon.create({
    ...payload,
    code,
    displayName: payload.displayName || payload.name,
  });
};

export const updateTourAddon = async (id, payload) => {
  const doc = await TourAddon.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).populate("categoryId", "name slug displayOrder isActive");
  if (!doc) throw new ApiError(404, "Tour add-on not found");
  return doc;
};

export const deleteTourAddon = async (id) => {
  const doc = await TourAddon.findByIdAndDelete(id);
  if (!doc) throw new ApiError(404, "Tour add-on not found");
  return { deleted: true };
};

// ==================== Tour-Specific Assignment & Itinerary ====================
export const updateTourAccommodationOptions = async (
  tourId,
  { accommodationOptions = [], roomCategoryOverrides = [] }
) => {
  const tour = await TourPackage.findOne({ _id: tourId, deletedAt: null });
  if (!tour) throw new ApiError(404, "Tour package not found");
  tour.accommodationOptions = accommodationOptions;
  tour.roomCategoryOverrides = roomCategoryOverrides;
  await tour.save();
  return tour;
};

export const updateTourStructuredItinerary = async (tourId, itinerary = []) => {
  const tour = await TourPackage.findOne({ _id: tourId, deletedAt: null });
  if (!tour) throw new ApiError(404, "Tour package not found");
  tour.itinerary = itinerary.map((day, idx) => {
    const activityItems = Array.isArray(day.activityItems) ? day.activityItems : [];
    const activities =
      Array.isArray(day.activities) && day.activities.length > 0
        ? day.activities
        : activityItems.map((a) => (a.time ? `${a.time} - ${a.title}` : a.title));
    return {
      ...day,
      dayNumber: Number(day.dayNumber || idx + 1),
      activityItems,
      activities,
    };
  });
  await tour.save();
  return tour;
};

// ==================== Public Customization Resolver ====================
export const getPublicTourCustomization = async (tourId) => {
  const tour = await TourPackage.findOne({
    _id: tourId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  }).lean();

  if (!tour) throw new ApiError(404, "Tour package not found");

  const [addonCategories, rawAddons, allAccCategories, allRoomCategories] =
    await Promise.all([
      TourAddonCategory.find({ isActive: true })
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      TourAddon.find({
        isActive: true,
        $or: [{ scope: "GLOBAL" }, { tourPackageIds: tour._id }],
      })
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      AccommodationCategory.find({ isActive: true })
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      RoomCategory.find({ isActive: true })
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
    ]);

  const addons = [];
  for (const addon of rawAddons) {
    const override = (addon.tourOverrides || []).find(
      (ov) => ov.tourPackageId?.toString() === tour._id.toString()
    );
    if (override && override.isEnabled === false) continue;

    addons.push({
      _id: addon._id,
      categoryId: addon.categoryId,
      name: addon.name,
      displayName: addon.displayName || addon.name,
      code: addon.code,
      description: addon.description,
      price:
        override && override.price !== null && override.price !== undefined
          ? Number(override.price)
          : Number(addon.defaultPrice || 0),
      pricingUnit: addon.pricingUnit,
      maxQuantity: override?.maxQuantity || addon.maxQuantity || 10,
      allowQuantity: addon.allowQuantity !== false,
      displayOrder: addon.displayOrder || 0,
    });
  }

  const roomMap = new Map(allRoomCategories.map((r) => [r._id.toString(), r]));
  const roomOverrideMap = new Map(
    (tour.roomCategoryOverrides || []).map((ov) => [ov.roomCategoryId?.toString(), ov])
  );

  const resolveRoomOption = (room) => {
    const ov = roomOverrideMap.get(room._id.toString());
    if (ov && ov.isEnabled === false) return null;
    return {
      _id: room._id,
      name: room.name,
      slug: room.slug,
      description: room.description,
      maxOccupancy: room.maxOccupancy,
      additionalPrice: ov ? Number(ov.additionalPrice || 0) : Number(room.defaultPrice || 0),
      pricingUnit: ov?.pricingUnit || room.pricingUnit || "PER_BOOKING",
    };
  };

  const configuredAccOptions = (tour.accommodationOptions || []).filter(
    (opt) => opt.isEnabled !== false
  );

  let accommodationOptions = [];
  if (configuredAccOptions.length > 0) {
    const accMap = new Map(allAccCategories.map((a) => [a._id.toString(), a]));
    accommodationOptions = configuredAccOptions
      .map((opt) => {
        const acc = accMap.get(opt.accommodationCategoryId?.toString());
        if (!acc) return null;
        const targetRoomIds =
          Array.isArray(opt.roomCategoryIds) && opt.roomCategoryIds.length > 0
            ? opt.roomCategoryIds
            : acc.allowedRoomCategoryIds && acc.allowedRoomCategoryIds.length > 0
            ? acc.allowedRoomCategoryIds
            : allRoomCategories.map((r) => r._id);

        const rooms = targetRoomIds
          .map((rid) => roomMap.get(rid.toString()))
          .filter(Boolean)
          .map(resolveRoomOption)
          .filter(Boolean);

        return {
          _id: acc._id,
          name: acc.name,
          slug: acc.slug,
          description: acc.description,
          additionalPrice: Number(opt.additionalPrice ?? acc.defaultPrice ?? 0),
          pricingUnit: opt.pricingUnit || acc.pricingUnit || "PER_BOOKING",
          isDefault: Boolean(opt.isDefault),
          defaultRoomCategoryId: opt.defaultRoomCategoryId || null,
          notes: opt.notes || "",
          rooms,
        };
      })
      .filter(Boolean);
  } else {
    accommodationOptions = allAccCategories.map((acc, idx) => {
      const targetRoomIds =
        acc.allowedRoomCategoryIds && acc.allowedRoomCategoryIds.length > 0
          ? acc.allowedRoomCategoryIds
          : allRoomCategories.map((r) => r._id);
      const rooms = targetRoomIds
        .map((rid) => roomMap.get(rid.toString()))
        .filter(Boolean)
        .map(resolveRoomOption)
        .filter(Boolean);
      return {
        _id: acc._id,
        name: acc.name,
        slug: acc.slug,
        description: acc.description,
        additionalPrice: Number(acc.defaultPrice || 0),
        pricingUnit: acc.pricingUnit || "PER_BOOKING",
        isDefault: idx === 0,
        notes: "",
        rooms,
      };
    });
  }

  return {
    addonCategories,
    addons,
    accommodationOptions,
  };
};
