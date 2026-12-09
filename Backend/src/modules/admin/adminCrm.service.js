import {
  ActivityLog,
  B2BPaymentLedger,
  Booking,
  LeadEnquiry,
  Payment,
  User,
} from "../../models/index.js";
import { ApiError } from "../../utils/ApiError.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mapStageToLegacyStatus = (stage) => {
  if (stage === "WON") return "CONVERTED";
  if (["LOST", "JUNK", "NOT_INTERESTED", "DUPLICATE"].includes(stage)) {
    return "CLOSED";
  }
  if (stage === "NEW") return "NEW";
  return "CONTACTED";
};

export const listCrmLeads = async ({
  leadCategory,
  serviceType,
  leadSource,
  stage,
  ownerId,
  isArchived = "false",
  search,
  page = 1,
  limit = 25,
} = {}) => {
  const filter = {};
  if (isArchived === "true" || isArchived === true) {
    filter.isArchived = true;
  } else {
    filter.isArchived = { $ne: true };
  }
  if (leadCategory) filter.leadCategory = leadCategory;
  if (serviceType) filter.serviceType = serviceType;
  if (leadSource) filter.leadSource = leadSource;
  if (stage) filter.stage = stage;
  if (ownerId) filter.ownerId = ownerId;
  if (search) {
    const safe = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [
      { fullName: safe },
      { phone: safe },
      { email: safe },
      { pickupLocation: safe },
      { dropLocation: safe },
      { message: safe },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [leads, total, stageAgg, staffList] = await Promise.all([
    LeadEnquiry.find(filter)
      .populate("ownerId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    LeadEnquiry.countDocuments(filter),
    LeadEnquiry.aggregate([
      { $match: { isArchived: { $ne: true } } },
      {
        $group: {
          _id: "$stage",
          count: { $sum: 1 },
          value: { $sum: { $ifNull: ["$estimatedValue", 0] } },
        },
      },
    ]),
    User.find({ userType: "ADMIN", accountStatus: "active", deletedAt: null })
      .select("_id fullName email")
      .sort({ fullName: 1 })
      .lean(),
  ]);

  const byStage = {};
  let totalPipelineValue = 0;
  for (const row of stageAgg) {
    byStage[row._id || "NEW"] = { count: row.count, value: row.value };
    totalPipelineValue += row.value || 0;
  }

  return {
    leads,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
    stats: {
      byStage,
      totalPipelineValue,
    },
    staffList,
  };
};

export const createCrmLead = async (actorUser, payload) => {
  const stage = payload.stage || "NEW";
  const lead = await LeadEnquiry.create({
    enquiryType:
      payload.serviceType === "TOUR_PACKAGE"
        ? "TOUR"
        : payload.serviceType === "TRANSFER"
        ? "TAXI"
        : "CONTACT",
    leadCategory: payload.leadCategory || "B2C",
    serviceType: payload.serviceType || "TRANSFER",
    salutation: payload.salutation || "",
    fullName: payload.fullName,
    phone: payload.phone,
    email: payload.email || "",
    pickupLocation: payload.pickupLocation || "",
    dropLocation: payload.dropLocation || "",
    travelDate: payload.travelDate || "",
    vehicleType: payload.vehicleType || "",
    leadSource: payload.leadSource || "AGENCY",
    stage,
    status: mapStageToLegacyStatus(stage),
    ownerId: payload.ownerId || actorUser.id,
    estimatedValue: Number(payload.estimatedValue || 0),
    followUpDate: payload.followUpDate ? new Date(payload.followUpDate) : null,
    followUpNote: payload.followUpNote || "",
    message: payload.message || "",
    adminNotes: payload.adminNotes || "",
  });

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "CRM_LEAD_CREATED",
    entityType: "LeadEnquiry",
    entityId: lead._id.toString(),
    changes: {
      fullName: lead.fullName,
      leadCategory: lead.leadCategory,
      serviceType: lead.serviceType,
      stage: lead.stage,
    },
  });

  return LeadEnquiry.findById(lead._id).populate("ownerId", "fullName email").lean();
};

export const updateCrmLead = async (actorUser, id, payload) => {
  const lead = await LeadEnquiry.findById(id);
  if (!lead) throw new ApiError(404, "Lead not found");

  const allowed = [
    "leadCategory",
    "serviceType",
    "salutation",
    "fullName",
    "phone",
    "email",
    "pickupLocation",
    "dropLocation",
    "travelDate",
    "vehicleType",
    "leadSource",
    "stage",
    "ownerId",
    "estimatedValue",
    "proposalAmount",
    "followUpDate",
    "followUpNote",
    "message",
    "adminNotes",
    "isArchived",
  ];

  const changes = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) {
      if (key === "followUpDate") {
        lead.followUpDate = payload.followUpDate ? new Date(payload.followUpDate) : null;
      } else if (key === "ownerId") {
        lead.ownerId = payload.ownerId || null;
      } else {
        lead[key] = payload[key];
      }
      changes[key] = payload[key];
    }
  }

  if (payload.stage) {
    lead.status = mapStageToLegacyStatus(payload.stage);
    if (payload.stage === "PROPOSAL_SENT" && !lead.proposalSentAt) {
      lead.proposalSentAt = new Date();
    }
  }

  await lead.save();

  await ActivityLog.create({
    actorUserId: actorUser.id,
    action: "CRM_LEAD_UPDATED",
    entityType: "LeadEnquiry",
    entityId: lead._id.toString(),
    changes,
  });

  return LeadEnquiry.findById(lead._id).populate("ownerId", "fullName email").lean();
};

export const getCrmReports = async () => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [sourceAgg, staffAgg, staffUsers, dcrPayments, b2bDebtors, unpaidBookings] =
    await Promise.all([
      LeadEnquiry.aggregate([
        { $match: { isArchived: { $ne: true } } },
        {
          $group: {
            _id: "$leadSource",
            count: { $sum: 1 },
            wonCount: {
              $sum: { $cond: [{ $eq: ["$stage", "WON"] }, 1, 0] },
            },
            totalValue: { $sum: { $ifNull: ["$estimatedValue", 0] } },
          },
        },
        { $sort: { count: -1 } },
      ]),
      LeadEnquiry.aggregate([
        { $match: { isArchived: { $ne: true }, ownerId: { $ne: null } } },
        {
          $group: {
            _id: "$ownerId",
            totalLeads: { $sum: 1 },
            inProcess: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$stage",
                      ["NEW", "CALL_BACK", "UNANSWERED", "NOT_REACHABLE", "VERBAL_WON"],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            proposalSent: {
              $sum: { $cond: [{ $eq: ["$stage", "PROPOSAL_SENT"] }, 1, 0] },
            },
            wonCount: {
              $sum: { $cond: [{ $eq: ["$stage", "WON"] }, 1, 0] },
            },
            lostCount: {
              $sum: {
                $cond: [
                  { $in: ["$stage", ["LOST", "JUNK", "NOT_INTERESTED"]] },
                  1,
                  0,
                ],
              },
            },
            wonValue: {
              $sum: {
                $cond: [
                  { $eq: ["$stage", "WON"] },
                  { $ifNull: ["$estimatedValue", 0] },
                  0,
                ],
              },
            },
          },
        },
      ]),
      User.find({ userType: "ADMIN", deletedAt: null })
        .select("_id fullName email")
        .lean(),
      Payment.find({
        paymentStatus: "CAPTURED",
        createdAt: { $gte: sevenDaysAgo },
      })
        .populate("bookingId", "bookingReference bookingCategory contactDetails")
        .sort({ createdAt: -1 })
        .lean(),
      B2BPaymentLedger.find({ platformRemainingBalance: { $gt: 0 } })
        .populate("b2bAccountId", "businessName contactPerson contactPhone")
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      Booking.find({
        paymentStatus: { $in: ["UNPAID", "PENDING"] },
        bookingStatus: { $in: ["CONFIRMED", "ASSIGNED", "DRIVER_ASSIGNED", "COMPLETED"] },
      })
        .select("bookingReference bookingCategory contactDetails totalEstimatedPayable startAt bookingStatus")
        .sort({ startAt: 1 })
        .limit(30)
        .lean(),
    ]);

  const userMap = new Map(staffUsers.map((u) => [u._id.toString(), u]));
  const staffReport = staffAgg
    .map((row) => {
      const u = userMap.get(row._id?.toString());
      return {
        staffId: row._id,
        staffName: u?.fullName || "Unassigned",
        email: u?.email || "",
        totalLeads: row.totalLeads,
        inProcess: row.inProcess,
        proposalSent: row.proposalSent,
        wonCount: row.wonCount,
        lostCount: row.lostCount,
        wonValue: row.wonValue,
      };
    })
    .sort((a, b) => b.wonValue - a.wonValue || b.wonCount - a.wonCount);

  const todaysCollection = dcrPayments
    .filter((p) => new Date(p.createdAt) >= todayStart)
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const last7DaysCollection = dcrPayments.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );

  return {
    sourceReport: sourceAgg.map((s) => ({
      source: s._id || "WEBSITE",
      count: s.count,
      wonCount: s.wonCount,
      totalValue: s.totalValue,
    })),
    staffReport,
    dcr: {
      todaysCollection,
      last7DaysCollection,
      recentTransactions: dcrPayments.slice(0, 20),
    },
    debtors: {
      b2bPending: b2bDebtors,
      unpaidBookings,
      totalB2BPending: b2bDebtors.reduce(
        (s, r) => s + Number(r.platformRemainingBalance || 0),
        0
      ),
      totalBookingPending: unpaidBookings.reduce(
        (s, b) => s + Number(b.totalEstimatedPayable || 0),
        0
      ),
    },
  };
};
