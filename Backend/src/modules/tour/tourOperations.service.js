import {
  ActivityLog,
  Booking,
  Hotel,
  RoomInventory,
  RoomType,
  TourDeparture,
  TourPackage,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

// ==================== ADMIN TOUR DEPARTURES ====================

export const listAdminTourDepartures = async ({
  tourPackageId,
  status,
  fromDate,
  toDate,
  page = 1,
  limit = 30,
}) => {
  const filter = {};
  if (tourPackageId) filter.tourPackageId = tourPackageId;
  if (status) filter.status = status;
  if (fromDate || toDate) {
    filter.departureDate = {};
    if (fromDate) filter.departureDate.$gte = new Date(fromDate);
    if (toDate) filter.departureDate.$lte = new Date(toDate);
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (parsedPage - 1) * parsedLimit;

  const [departures, total] = await Promise.all([
    TourDeparture.find(filter)
      .populate("tourPackageId", "name slug startingLocation endingLocation durationDays durationNights")
      .sort({ departureDate: 1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    TourDeparture.countDocuments(filter),
  ]);

  return {
    departures,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

export const createAdminTourDeparture = async (actorUser, payload) => {
  const tour = await TourPackage.findOne({
    _id: payload.tourPackageId,
    deletedAt: null,
  });
  if (!tour) {
    throw new ApiError(404, "Tour package not found");
  }

  const depDate = new Date(payload.departureDate);
  const retDate = new Date(payload.returnDate);
  const cutoffDate = new Date(payload.bookingCutoffDate);

  if (retDate < depDate) {
    throw new ApiError(400, "Return date must be on or after departure date");
  }
  if (cutoffDate > depDate) {
    throw new ApiError(400, "Booking cutoff date cannot be after departure date");
  }

  const maxCap = Number(payload.maxGroupCapacity || 1);
  const booked = Number(payload.bookedCount || 0);
  if (booked > maxCap) {
    throw new ApiError(400, "Booked seats cannot exceed maximum capacity");
  }

  const departure = await TourDeparture.create({
    tourPackageId: tour._id,
    supplierId: tour.supplierId,
    departureType: payload.departureType || "FIXED",
    departureDate: depDate,
    returnDate: retDate,
    departureLocation: payload.departureLocation || tour.startingLocation,
    reportingTime: payload.reportingTime || "",
    bookingOpenDate: payload.bookingOpenDate ? new Date(payload.bookingOpenDate) : null,
    bookingCutoffDate: cutoffDate,
    minGroupSize: Number(payload.minGroupSize || 1),
    maxGroupCapacity: maxCap,
    bookedCount: booked,
    remainingCapacity: maxCap - booked,
    departurePriceOverride:
      payload.departurePriceOverride !== undefined && payload.departurePriceOverride !== ""
        ? Number(payload.departurePriceOverride)
        : null,
    status: payload.status || "OPEN",
    notes: payload.notes || "",
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_DEPARTURE_CREATED",
    entityType: "TourDeparture",
    entityId: departure._id.toString(),
    changes: { tourPackageId: tour._id.toString(), departureDate: depDate },
  });

  return departure;
};

export const updateAdminTourDeparture = async (actorUser, id, payload) => {
  const dep = await TourDeparture.findById(id);
  if (!dep) {
    throw new ApiError(404, "Tour departure not found");
  }

  if (payload.departureDate) dep.departureDate = new Date(payload.departureDate);
  if (payload.returnDate) dep.returnDate = new Date(payload.returnDate);
  if (payload.bookingCutoffDate) dep.bookingCutoffDate = new Date(payload.bookingCutoffDate);
  if (payload.bookingOpenDate !== undefined) {
    dep.bookingOpenDate = payload.bookingOpenDate ? new Date(payload.bookingOpenDate) : null;
  }
  if (dep.returnDate < dep.departureDate) {
    throw new ApiError(400, "Return date must be on or after departure date");
  }

  if (payload.maxGroupCapacity !== undefined) {
    const nextCap = Number(payload.maxGroupCapacity);
    if (nextCap < dep.bookedCount) {
      throw new ApiError(400, `Capacity cannot be less than already booked seats (${dep.bookedCount})`);
    }
    dep.maxGroupCapacity = nextCap;
    dep.remainingCapacity = nextCap - dep.bookedCount;
  }

  if (payload.minGroupSize !== undefined) dep.minGroupSize = Number(payload.minGroupSize);
  if (payload.departureLocation !== undefined) dep.departureLocation = payload.departureLocation;
  if (payload.reportingTime !== undefined) dep.reportingTime = payload.reportingTime;
  if (payload.departurePriceOverride !== undefined) {
    dep.departurePriceOverride =
      payload.departurePriceOverride === null || payload.departurePriceOverride === ""
        ? null
        : Number(payload.departurePriceOverride);
  }
  if (payload.status) dep.status = payload.status;
  if (payload.notes !== undefined) dep.notes = payload.notes;

  await dep.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_DEPARTURE_UPDATED",
    entityType: "TourDeparture",
    entityId: dep._id.toString(),
    changes: payload,
  });

  return dep;
};

export const duplicateAdminTourDeparture = async (actorUser, id, payload = {}) => {
  const source = await TourDeparture.findById(id).lean();
  if (!source) {
    throw new ApiError(404, "Source tour departure not found");
  }

  const durationMs =
    new Date(source.returnDate).getTime() - new Date(source.departureDate).getTime();
  const nextDepDate = payload.departureDate
    ? new Date(payload.departureDate)
    : new Date(new Date(source.departureDate).getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextRetDate = payload.returnDate
    ? new Date(payload.returnDate)
    : new Date(nextDepDate.getTime() + Math.max(0, durationMs));
  const nextCutoff = payload.bookingCutoffDate
    ? new Date(payload.bookingCutoffDate)
    : new Date(nextDepDate.getTime() - 24 * 60 * 60 * 1000);

  const duplicated = await TourDeparture.create({
    tourPackageId: source.tourPackageId,
    supplierId: source.supplierId,
    departureType: source.departureType,
    departureDate: nextDepDate,
    returnDate: nextRetDate,
    departureLocation: source.departureLocation,
    reportingTime: source.reportingTime,
    bookingCutoffDate: nextCutoff,
    minGroupSize: source.minGroupSize,
    maxGroupCapacity: source.maxGroupCapacity,
    bookedCount: 0,
    remainingCapacity: source.maxGroupCapacity,
    departurePriceOverride: source.departurePriceOverride ?? null,
    status: "OPEN",
    notes: source.notes,
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_DEPARTURE_DUPLICATED",
    entityType: "TourDeparture",
    entityId: duplicated._id.toString(),
    changes: { sourceDepartureId: id, departureDate: nextDepDate },
  });

  return duplicated;
};

export const getDepartureBookings = async (departureId) => {
  const departure = await TourDeparture.findById(departureId)
    .populate("tourPackageId", "name slug")
    .lean();
  if (!departure) {
    throw new ApiError(404, "Tour departure not found");
  }

  const bookings = await Booking.find({ tourDepartureId: departureId })
    .select(
      "bookingReference bookingStatus paymentStatus contactDetails travellers accommodationAllocation totalEstimatedPayable currency createdAt"
    )
    .sort({ createdAt: -1 })
    .lean();

  return { departure, bookings };
};

// ==================== ADMIN TOUR ACCOMMODATIONS ====================

export const listAdminAccommodations = async ({ tourPackageId } = {}) => {
  const filter = { deletedAt: null };
  if (tourPackageId) filter._id = tourPackageId;

  const tours = await TourPackage.find(filter)
    .select("name slug durationDays durationNights linkedHotels")
    .populate("linkedHotels.hotelId", "name city starRating approvalStatus")
    .populate("linkedHotels.roomTypeId", "name maxGuests basePricePerNight mealPlan")
    .sort({ createdAt: -1 })
    .lean();

  const accommodations = [];
  for (const tour of tours) {
    for (const item of tour.linkedHotels || []) {
      accommodations.push({
        ...item,
        tourPackageId: tour._id,
        tourName: tour.name,
        tourSlug: tour.slug,
      });
    }
  }

  return { accommodations, toursCount: tours.length };
};

export const addTourAccommodation = async (actorUser, tourPackageId, payload) => {
  const tour = await TourPackage.findOne({ _id: tourPackageId, deletedAt: null });
  if (!tour) {
    throw new ApiError(404, "Tour package not found");
  }

  if (!payload.isExternal && payload.hotelId) {
    const hotel = await Hotel.findById(payload.hotelId).select("_id");
    if (!hotel) throw new ApiError(404, "Hotel not found");
  }
  if (!payload.isExternal && payload.roomTypeId) {
    const room = await RoomType.findById(payload.roomTypeId).select("_id hotelId");
    if (!room) throw new ApiError(404, "Room type not found");
  }

  tour.linkedHotels.push({
    hotelId: payload.isExternal ? null : payload.hotelId || null,
    roomTypeId: payload.isExternal ? null : payload.roomTypeId || null,
    destinationName: payload.destinationName || "",
    startDay: Number(payload.startDay || 1),
    endDay: Number(payload.endDay || 2),
    nights: Number(payload.nights || 1),
    roomQuantity: Number(payload.roomQuantity || 1),
    maxOccupancy: Number(payload.maxOccupancy || 2),
    bedConfiguration: payload.bedConfiguration || "",
    mealPlan: payload.mealPlan || "BREAKFAST",
    additionalPersonCharge: Number(payload.additionalPersonCharge || 0),
    isOptionalUpgrade: Boolean(payload.isOptionalUpgrade),
    upgradePrice: Number(payload.upgradePrice || 0),
    isExternal: Boolean(payload.isExternal),
    externalHotelName: payload.externalHotelName || "",
    instructions: payload.instructions || "",
  });

  await tour.save();
  const created = tour.linkedHotels[tour.linkedHotels.length - 1];

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_ACCOMMODATION_ADDED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { accommodationId: created._id.toString(), isExternal: created.isExternal },
  });

  return created;
};

export const updateTourAccommodation = async (actorUser, accommodationId, payload) => {
  const tour = await TourPackage.findOne({
    "linkedHotels._id": accommodationId,
    deletedAt: null,
  });
  if (!tour) {
    throw new ApiError(404, "Tour accommodation configuration not found");
  }

  const sub = tour.linkedHotels.id(accommodationId);
  Object.assign(sub, payload);
  await tour.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_ACCOMMODATION_UPDATED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { accommodationId },
  });

  return sub;
};

export const deleteTourAccommodation = async (actorUser, accommodationId) => {
  const tour = await TourPackage.findOne({
    "linkedHotels._id": accommodationId,
    deletedAt: null,
  });
  if (!tour) {
    throw new ApiError(404, "Tour accommodation configuration not found");
  }

  tour.linkedHotels.pull({ _id: accommodationId });
  await tour.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_ACCOMMODATION_DELETED",
    entityType: "TourPackage",
    entityId: tour._id.toString(),
    changes: { accommodationId },
  });

  return { deletedId: accommodationId };
};

// ==================== ROOM INVENTORY, ALLOCATIONS & REPORTS ====================

export const listAdminRoomInventory = async ({ hotelId, roomTypeId, fromDate, toDate }) => {
  const filter = {};
  if (hotelId) filter.hotelId = hotelId;
  if (roomTypeId) filter.roomTypeId = roomTypeId;
  if (fromDate || toDate) {
    filter.date = {};
    if (fromDate) filter.date.$gte = new Date(fromDate);
    if (toDate) filter.date.$lte = new Date(toDate);
  }

  const records = await RoomInventory.find(filter)
    .populate("hotelId", "name city")
    .populate("roomTypeId", "name mealPlan maxGuests")
    .sort({ date: 1 })
    .limit(100)
    .lean();

  return { records };
};

export const getAdminTourReports = async () => {
  const [departures, hotelUtilization] = await Promise.all([
    TourDeparture.find()
      .populate("tourPackageId", "name")
      .select("tourPackageId departureDate maxGroupCapacity bookedCount remainingCapacity status")
      .sort({ departureDate: 1 })
      .limit(50)
      .lean(),
    RoomInventory.aggregate([
      {
        $group: {
          _id: "$hotelId",
          totalRooms: { $sum: "$totalRooms" },
          bookedRooms: { $sum: "$bookedRooms" },
          blockedRooms: { $sum: "$blockedRooms" },
          availableRooms: { $sum: "$availableRooms" },
        },
      },
      {
        $lookup: {
          from: "hotels",
          localField: "_id",
          foreignField: "_id",
          as: "hotel",
        },
      },
      { $unwind: { path: "$hotel", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          hotelId: "$_id",
          hotelName: { $ifNull: ["$hotel.name", "Hotel"] },
          city: { $ifNull: ["$hotel.city", ""] },
          totalRooms: 1,
          bookedRooms: 1,
          blockedRooms: 1,
          availableRooms: 1,
        },
      },
    ]),
  ]);

  return { departures, hotelUtilization };
};

export const getTourBookingAllocations = async (bookingId) => {
  const booking = await Booking.findById(bookingId)
    .populate("tourDepartureId")
    .select("bookingReference bookingCategory bookingStatus travellers accommodationAllocation tourSnapshot tourDepartureId timeline")
    .lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.bookingCategory !== "TOUR_PACKAGE") {
    throw new ApiError(400, "Allocations apply only to TOUR_PACKAGE bookings");
  }

  return { booking };
};

export const updateTourBookingAllocation = async (
  actorUser,
  bookingId,
  allocationIndex,
  { roomTypeId, hotelId, roomsReserved }
) => {
  const booking = await Booking.findById(bookingId);
  if (!booking || booking.bookingCategory !== "TOUR_PACKAGE") {
    throw new ApiError(404, "Tour booking not found");
  }
  if (["CANCELLED", "COMPLETED", "EXPIRED"].includes(booking.bookingStatus)) {
    throw new ApiError(400, `Cannot modify allocation for booking in status ${booking.bookingStatus}`);
  }

  const hotels = booking.accommodationAllocation?.hotels || [];
  const idx = Number(allocationIndex);
  if (Number.isNaN(idx) || idx < 0 || idx >= hotels.length) {
    throw new ApiError(404, "Allocation entry not found");
  }

  const target = hotels[idx];
  const prevRooms = Number(booking.accommodationAllocation?.roomsReserved || 1);
  const nextRooms = Number(roomsReserved || prevRooms);

  // Release old inventory if reserved
  if (target.inventoryReserved && target.roomTypeId && Array.isArray(target.reservedDates)) {
    for (const dt of target.reservedDates) {
      await RoomInventory.updateOne(
        { roomTypeId: target.roomTypeId, date: new Date(dt), bookedRooms: { $gte: prevRooms } },
        { $inc: { bookedRooms: -prevRooms, availableRooms: prevRooms } }
      );
    }
  }

  const nextRoomTypeId = roomTypeId || target.roomTypeId;
  const nextHotelId = hotelId || target.hotelId;
  const [hotelDoc, roomDoc] = await Promise.all([
    nextHotelId ? Hotel.findById(nextHotelId).select("name").lean() : null,
    nextRoomTypeId ? RoomType.findById(nextRoomTypeId).select("name mealPlan").lean() : null,
  ]);

  if (nextRoomTypeId && Array.isArray(target.reservedDates)) {
    for (const dt of target.reservedDates) {
      const invExists = await RoomInventory.findOne({
        roomTypeId: nextRoomTypeId,
        date: new Date(dt),
      });
      if (invExists) {
        const updated = await RoomInventory.findOneAndUpdate(
          {
            roomTypeId: nextRoomTypeId,
            date: new Date(dt),
            availableRooms: { $gte: nextRooms },
          },
          { $inc: { bookedRooms: nextRooms, availableRooms: -nextRooms } },
          { new: true }
        );
        if (!updated) {
          throw new ApiError(409, "Insufficient room inventory for updated allocation");
        }
      }
    }
  }

  hotels[idx] = {
    ...target,
    hotelId: nextHotelId,
    hotelName: hotelDoc?.name || target.hotelName,
    roomTypeId: nextRoomTypeId,
    roomTypeName: roomDoc?.name || target.roomTypeName,
    mealPlan: roomDoc?.mealPlan || target.mealPlan || "",
  };
  booking.accommodationAllocation = {
    ...booking.accommodationAllocation,
    roomsReserved: nextRooms,
    hotels,
  };
  booking.markModified("accommodationAllocation");
  booking.timeline.push({
    eventType: "TOUR_ALLOCATION_UPDATED",
    previousValue: target.roomTypeName || "",
    newValue: hotels[idx].roomTypeName || "",
    note: `Allocation updated (${nextRooms} room(s))`,
    actorId: actorUser.id,
    actorRole: actorUser.userType,
    isInternal: true,
    createdAt: new Date(),
  });
  await booking.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "ADMIN_TOUR_ALLOCATION_UPDATED",
    entityType: "Booking",
    entityId: booking._id.toString(),
    changes: { allocationIndex: idx, nextRoomTypeId, nextRooms },
  });

  return booking;
};

// ==================== CUSTOMER TOUR ACCOMMODATIONS ====================

export const getPublicTourAccommodations = async (tourId) => {
  const tour = await TourPackage.findOne({
    _id: tourId,
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    deletedAt: null,
  })
    .select("name slug linkedHotels")
    .populate("linkedHotels.hotelId", "name city state country starRating category")
    .populate("linkedHotels.roomTypeId", "name maxAdults maxChildren maxGuests mealPlan bedType")
    .lean();

  if (!tour) {
    throw new ApiError(404, "Tour package not found");
  }

  return {
    tourPackageId: tour._id,
    tourName: tour.name,
    accommodations: tour.linkedHotels || [],
  };
};

export const getCustomerBookingAccommodation = async (userId, bookingId) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    customerId: userId,
    bookingCategory: "TOUR_PACKAGE",
  })
    .select("bookingReference bookingStatus tourSnapshot accommodationAllocation travellers startAt endAt")
    .lean();

  if (!booking) {
    throw new ApiError(404, "Tour booking not found");
  }

  return booking;
};
