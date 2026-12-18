import { useCallback, useEffect, useState } from "react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import { useDebouncedValue } from "../../hooks/useDebounce";
import adminService from "../../services/admin.service";
import AdminTourAddonsTab from "../../components/admin/AdminTourAddonsTab";
import AdminSightseeingTab from "../../components/admin/AdminSightseeingTab";
import AdminStayCategoriesTab from "../../components/admin/AdminStayCategoriesTab";
import AdminTourItineraryBuilder from "../../components/admin/AdminTourItineraryBuilder";
import AdminTourCustomizationEditor from "../../components/admin/AdminTourCustomizationEditor";
import { extractApiError, formatCurrency, formatDateTime } from "../../utils/formatters";

const STATUS_TONE = {
  APPROVED: "emerald",
  PUBLISHED: "emerald",
  CONFIRMED: "emerald",
  OPEN: "emerald",
  LIMITED: "amber",
  PENDING: "amber",
  NEW: "amber",
  UPCOMING: "teal",
  IN_PROGRESS: "teal",
  DRAFT: "slate",
  FULL: "rose",
  REJECTED: "rose",
  CANCELLED: "rose",
  CLOSED: "slate",
};

export default function AdminToursPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("tours");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 400);

  const [tours, setTours] = useState([]);
  const [tourCategories, setTourCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [accommodations, setAccommodations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [reports, setReports] = useState({ departures: [], hotelUtilization: [] });
  const [roomInventory, setRoomInventory] = useState([]);

  const EMPTY_TOUR_FORM = {
    open: false,
    editingId: null,
    name: "",
    categoryId: "",
    classification: "DOMESTIC",
    startingLocation: "Varanasi",
    endingLocation: "Varanasi",
    durationDays: "3",
    durationNights: "2",
    startingPrice: "",
    shortDescription: "",
    description: "",
    highlightsText: "",
    inclusionsText: "",
    exclusionsText: "",
    itineraryText: "",
    itineraryDays: [],
    accommodationOptions: [],
    linkedHotelIds: [],
    addonOverridesMap: {},
    imageUrl: "",
    galleryUrlsText: "",
    approvalStatus: "APPROVED",
    publicationStatus: "PUBLISHED",
    isFeatured: false,
    b2bCommissionType: "PERCENTAGE",
    b2bCommissionValue: "10",
  };
  const [tourFormModal, setTourFormModal] = useState(EMPTY_TOUR_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [tourModal, setTourModal] = useState({ open: false, tour: null, approvalStatus: "APPROVED", publicationStatus: "PUBLISHED", isFeatured: false, remarks: "" });
  const [destModal, setDestModal] = useState({ open: false, name: "", country: "India", state: "", city: "", description: "" });
  const [enquiryModal, setEnquiryModal] = useState({ open: false, enquiry: null, status: "IN_PROGRESS", internalNote: "" });
  const [depModal, setDepModal] = useState({ open: false, tourPackageId: "", departureDate: "", returnDate: "", bookingCutoffDate: "", maxGroupCapacity: "20", departureLocation: "", reportingTime: "07:00 AM" });
  const [depBookingsModal, setDepBookingsModal] = useState({ open: false, departure: null, bookings: [] });
  const [accModal, setAccModal] = useState({ open: false, tourPackageId: "", hotelId: "", destinationName: "", startDay: "1", endDay: "2", nights: "1", mealPlan: "BREAKFAST", isExternal: false, externalHotelName: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "tours") {
        const [res, catRes] = await Promise.all([
          adminService.listTours({ limit: 30, ...(debouncedSearch ? { search: debouncedSearch } : {}) }),
          adminService.listTourCategories().catch(() => ({ categories: [] })),
        ]);
        setTours(res.items || res.tours || res.data || (Array.isArray(res) ? res : []));
        setTourCategories(catRes.categories || catRes.items || (Array.isArray(catRes) ? catRes : []));
      } else if (tab === "destinations") {
        const res = await adminService.listDestinations({ limit: 50, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
        setDestinations(res.items || res.destinations || res.data || (Array.isArray(res) ? res : []));
      } else if (tab === "enquiries") {
        const res = await adminService.listEnquiries({ limit: 30, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
        setEnquiries(res.items || res.enquiries || res.data || (Array.isArray(res) ? res : []));
      } else if (tab === "departures") {
        const [depRes, tourRes] = await Promise.all([
          adminService.listTourDepartures({ limit: 50 }),
          adminService.listTours({ limit: 50 }).catch(() => ({ tours: [] })),
        ]);
        setDepartures(depRes.departures || []);
        setTours(tourRes.tours || tourRes.items || []);
      } else if (tab === "accommodations") {
        const [accRes, tourRes, hotelRes] = await Promise.all([
          adminService.listAccommodations(),
          adminService.listTours({ limit: 50 }).catch(() => ({ tours: [] })),
          adminService.listHotels({ limit: 50 }).catch(() => ({ hotels: [] })),
        ]);
        setAccommodations(accRes.accommodations || []);
        setTours(tourRes.tours || tourRes.items || []);
        setHotels(hotelRes.hotels || hotelRes.items || []);
      } else if (tab === "reports") {
        const [repRes, invRes] = await Promise.all([
          adminService.getTourReports(),
          adminService.listRoomInventory(),
        ]);
        setReports(repRes || { departures: [], hotelUtilization: [] });
        setRoomInventory(invRes.records || []);
      } else if (tab === "addons" || tab === "stay-categories") {
        const tourRes = await adminService.listTours({ limit: 50 }).catch(() => ({ tours: [] }));
        setTours(tourRes.tours || tourRes.items || []);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load tour management data"));
    } finally {
      setLoading(false);
    }
  }, [tab, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTourFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const toLines = (txt) =>
        String(txt || "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);

      const payload = {
        name: tourFormModal.name.trim(),
        categoryId: tourFormModal.categoryId || tourCategories[0]?._id || undefined,
        classification: tourFormModal.classification,
        startingLocation: tourFormModal.startingLocation.trim(),
        endingLocation: tourFormModal.endingLocation.trim(),
        durationDays: Number(tourFormModal.durationDays) || 1,
        durationNights: Number(tourFormModal.durationNights) || 0,
        startingPrice: tourFormModal.startingPrice !== "" ? Number(tourFormModal.startingPrice) : 0,
        shortDescription: tourFormModal.shortDescription.trim(),
        description: tourFormModal.description.trim(),
        highlights: toLines(tourFormModal.highlightsText),
        inclusions: toLines(tourFormModal.inclusionsText),
        exclusions: toLines(tourFormModal.exclusionsText),
        itinerary:
          tourFormModal.itineraryDays && tourFormModal.itineraryDays.length > 0
            ? tourFormModal.itineraryDays.map((d, idx) => ({
                ...d,
                dayNumber: idx + 1,
                title: (d.title || `Day ${idx + 1}`).trim(),
                activities:
                  Array.isArray(d.activityItems) && d.activityItems.length > 0
                    ? d.activityItems
                        .map((a) => (a.time ? `${a.time} – ${a.title}` : a.title))
                        .filter(Boolean)
                    : d.activities || [],
              }))
            : toLines(tourFormModal.itineraryText).map((line, idx) => {
                const [titlePart, ...descParts] = line.split("|");
                return {
                  dayNumber: idx + 1,
                  title: (titlePart || `Day ${idx + 1}`).trim(),
                  description: descParts.join("|").trim(),
                };
              }),
        images: Array.from(
          new Set([
            ...(tourFormModal.imageUrl.trim() ? [tourFormModal.imageUrl.trim()] : []),
            ...toLines(tourFormModal.galleryUrlsText),
          ])
        ).map((url, idx) => ({
          url,
          caption: tourFormModal.name.trim(),
          isPrimary: idx === 0,
        })),
        approvalStatus: tourFormModal.approvalStatus,
        publicationStatus: tourFormModal.publicationStatus,
        isFeatured: Boolean(tourFormModal.isFeatured),
        b2bCommissionConfig: {
          commissionType: tourFormModal.b2bCommissionType || "PERCENTAGE",
          commissionValue: Number(tourFormModal.b2bCommissionValue || 0),
        },
        accommodationOptions: tourFormModal.accommodationOptions || [],
        ...(Array.isArray(tourFormModal.linkedHotelIds) && tourFormModal.linkedHotelIds.length > 0
          ? {
              linkedHotels: tourFormModal.linkedHotelIds.map((hid) => ({
                hotelId: hid,
                startDay: 1,
                endDay: Number(tourFormModal.durationDays) || 1,
                nights: Math.max(1, Number(tourFormModal.durationNights) || 1),
              })),
            }
          : {}),
      };

      let savedTour;
      if (tourFormModal.editingId) {
        savedTour = await adminService.updateTour(tourFormModal.editingId, payload);
        showToast("Tour package updated successfully", "success");
      } else {
        savedTour = await adminService.createTour(payload);
        showToast("Tour package created successfully", "success");
      }

      const savedTourId = savedTour?._id || tourFormModal.editingId;
      const addonEntries = Object.entries(tourFormModal.addonOverridesMap || {});
      if (savedTourId && addonEntries.length > 0) {
        await Promise.all(
          addonEntries.map(async ([addonId, cfg]) => {
            const addonObj = cfg._addon;
            if (!addonObj) return;
            const nextOverrides = (addonObj.tourOverrides || []).filter(
              (ov) => String(ov.tourPackageId) !== String(savedTourId)
            );
            nextOverrides.push({
              tourPackageId: savedTourId,
              price: cfg.price === "" ? null : Number(cfg.price),
              maxQuantity: cfg.maxQuantity === "" ? null : Number(cfg.maxQuantity),
              isEnabled: Boolean(cfg.enabled),
            });
            await adminService.updateTourAddon(addonId, {
              tourOverrides: nextOverrides,
            });
          })
        ).catch(() => {});
      }
      setTourFormModal(EMPTY_TOUR_FORM);
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to save tour package"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTourImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await adminService.uploadImage(file, "tours");
      setTourFormModal((prev) => ({
        ...prev,
        imageUrl: prev.imageUrl || uploaded.url,
        galleryUrlsText: prev.galleryUrlsText
          ? `${prev.galleryUrlsText}\n${uploaded.url}`
          : uploaded.url,
      }));
      showToast("Image uploaded to gallery", "success");
    } catch (err) {
      showToast(extractApiError(err, "Failed to upload image"), "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteTour = async (tour) => {
    if (!window.confirm(`Delete tour package "${tour.name || tour.title}"?`)) return;
    setSubmitting(true);
    try {
      await adminService.deleteTour(tour._id);
      showToast("Tour package deleted", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to delete tour package"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openEditTourModal = (tour) => {
    setTourFormModal({
      open: true,
      editingId: tour._id,
      name: tour.name || tour.title || "",
      categoryId: tour.categoryId?._id || tour.categoryId || tourCategories[0]?._id || "",
      classification: tour.classification || "DOMESTIC",
      startingLocation: tour.startingLocation || "Varanasi",
      endingLocation: tour.endingLocation || "Varanasi",
      durationDays: String(tour.durationDays ?? 3),
      durationNights: String(tour.durationNights ?? 2),
      startingPrice: String(tour.startingPrice ?? tour.basePricePerPerson ?? ""),
      shortDescription: tour.shortDescription || "",
      description: tour.description || "",
      highlightsText: (tour.highlights || []).join("\n"),
      inclusionsText: (tour.inclusions || []).join("\n"),
      exclusionsText: (tour.exclusions || []).join("\n"),
      itineraryText: (tour.itinerary || [])
        .map((d) => `${d.title || `Day ${d.dayNumber}`} | ${d.description || ""}`)
        .join("\n"),
      itineraryDays: (tour.itinerary || []).map((d, idx) => ({
        dayNumber: d.dayNumber || idx + 1,
        title: d.title || `Day ${idx + 1}`,
        description: d.description || "",
        approximateTimings: d.approximateTimings || "",
        activityItems:
          Array.isArray(d.activityItems) && d.activityItems.length > 0
            ? d.activityItems
            : (d.activities || []).map((a) => ({ title: a, time: "", description: "" })),
        activities: d.activities || [],
        sightseeingIds: d.sightseeingIds || [],
        sightseeingPlaces: d.sightseeingPlaces || [],
        inclusions: d.inclusions || [],
        exclusions: d.exclusions || [],
        images: d.images || [],
        specialInstructions: d.specialInstructions || "",
      })),
      imageUrl: tour.images?.[0]?.url || "",
      galleryUrlsText: (tour.images || [])
        .map((im) => im.url)
        .filter(Boolean)
        .join("\n"),
      approvalStatus: tour.approvalStatus || "APPROVED",
      publicationStatus: tour.publicationStatus || "PUBLISHED",
      isFeatured: Boolean(tour.isFeatured),
      b2bCommissionType: tour.b2bCommissionConfig?.commissionType || "PERCENTAGE",
      b2bCommissionValue: String(tour.b2bCommissionConfig?.commissionValue ?? 10),
      accommodationOptions: (tour.accommodationOptions || []).map((o) => ({
        accommodationCategoryId: o.accommodationCategoryId?._id || o.accommodationCategoryId,
        roomCategoryIds: (o.roomCategoryIds || []).map((r) => r._id || r),
        defaultRoomCategoryId: o.defaultRoomCategoryId?._id || o.defaultRoomCategoryId || null,
        additionalPrice: Number(o.additionalPrice || 0),
        pricingUnit: o.pricingUnit || "PER_ROOM",
        isDefault: Boolean(o.isDefault),
        isEnabled: o.isEnabled !== false,
      })),
      linkedHotelIds: (tour.linkedHotels || [])
        .map((lh) => lh.hotelId?._id || lh.hotelId)
        .filter(Boolean),
      addonOverridesMap: {},
    });
  };

  const handleTourUpdate = async (e) => {
    e.preventDefault();
    if (!tourModal.tour) return;
    setSubmitting(true);
    try {
      await adminService.updateTourStatus(tourModal.tour._id, {
        approvalStatus: tourModal.approvalStatus,
        publicationStatus: tourModal.publicationStatus,
        isFeatured: tourModal.isFeatured,
        remarks: tourModal.remarks || undefined,
      });
      showToast("Tour package status updated", "success");
      setTourModal({ open: false, tour: null, approvalStatus: "APPROVED", publicationStatus: "PUBLISHED", isFeatured: false, remarks: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update tour package"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDestination = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createDestination({
        name: destModal.name,
        country: destModal.country,
        state: destModal.state || undefined,
        city: destModal.city || undefined,
        description: destModal.description || undefined,
      });
      showToast("Destination created", "success");
      setDestModal({ open: false, name: "", country: "India", state: "", city: "", description: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create destination"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnquiryUpdate = async (e) => {
    e.preventDefault();
    if (!enquiryModal.enquiry) return;
    setSubmitting(true);
    try {
      await adminService.updateEnquiry(enquiryModal.enquiry._id, {
        status: enquiryModal.status,
        internalNote: enquiryModal.internalNote || undefined,
      });
      showToast("Enquiry updated", "success");
      setEnquiryModal({ open: false, enquiry: null, status: "IN_PROGRESS", internalNote: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to update enquiry"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDeparture = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminService.createTourDeparture(depModal);
      showToast("Tour departure created", "success");
      setDepModal({ open: false, tourPackageId: "", departureDate: "", returnDate: "", bookingCutoffDate: "", maxGroupCapacity: "20", departureLocation: "", reportingTime: "07:00 AM" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to create departure"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateDeparture = async (id) => {
    try {
      await adminService.duplicateTourDeparture(id);
      showToast("Departure schedule duplicated (+7 days)", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to duplicate departure"), "error");
    }
  };

  const openDepartureBookings = async (id) => {
    try {
      const data = await adminService.getDepartureBookings(id);
      setDepBookingsModal({ open: true, departure: data.departure, bookings: data.bookings || [] });
    } catch (err) {
      showToast(extractApiError(err, "Failed to load departure passengers"), "error");
    }
  };

  const handleAddAccommodation = async (e) => {
    e.preventDefault();
    if (!accModal.tourPackageId) return;
    setSubmitting(true);
    try {
      await adminService.addTourAccommodation(accModal.tourPackageId, accModal);
      showToast("Hotel accommodation linked to tour", "success");
      setAccModal({ open: false, tourPackageId: "", hotelId: "", destinationName: "", startDay: "1", endDay: "2", nights: "1", mealPlan: "BREAKFAST", isExternal: false, externalHotelName: "" });
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to add accommodation"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAccommodation = async (id) => {
    try {
      await adminService.deleteTourAccommodation(id);
      showToast("Accommodation removed from tour", "success");
      loadData();
    } catch (err) {
      showToast(extractApiError(err, "Failed to remove accommodation"), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tour Packages, Departures &amp; Accommodations</h1>
          <p className="text-sm text-slate-600">
            Manage tour approvals, departure calendars, tour-linked hotels, room utilization, and enquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === "tours" && (
            <Button
              onClick={() =>
                setTourFormModal({
                  ...EMPTY_TOUR_FORM,
                  open: true,
                  categoryId: tourCategories[0]?._id || "",
                })
              }
            >
              + New Tour Package
            </Button>
          )}
          {tab === "destinations" && (
            <Button onClick={() => setDestModal((prev) => ({ ...prev, open: true }))}>
              + New Destination
            </Button>
          )}
          {tab === "departures" && (
            <Button onClick={() => setDepModal((prev) => ({ ...prev, open: true, tourPackageId: tours[0]?._id || "" }))}>
              + New Departure
            </Button>
          )}
          {tab === "accommodations" && (
            <Button onClick={() => setAccModal((prev) => ({ ...prev, open: true, tourPackageId: tours[0]?._id || "" }))}>
              + Link Hotel to Tour
            </Button>
          )}
          <Button variant="outline" onClick={loadData}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
          {[
            { id: "tours", label: "Tour Packages" },
            { id: "addons", label: "Add-ons & Pricing" },
            { id: "stay-categories", label: "Stay & Room Categories" },
            { id: "sightseeing", label: "Sightseeing DB" },
            { id: "departures", label: "Departures" },
            { id: "accommodations", label: "Accommodations" },
            { id: "reports", label: "Inventory & Reports" },
            { id: "destinations", label: "Destinations" },
            { id: "enquiries", label: "Custom Enquiries" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                tab === item.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {["tours", "destinations", "enquiries"].includes(tab) && (
          <div className="w-full sm:w-64">
            <Input
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {loading ? (
        <LoadingState label={`Loading ${tab}...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === "tours" ? (
        tours.length === 0 ? (
          <EmptyState title="No tour packages found" description="No packages matched your current search." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Tour Package</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Base Price</th>
                    <th className="px-4 py-3">Approval</th>
                    <th className="px-4 py-3">Publication</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {tours.map((tour) => (
                    <tr key={tour._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {tour.name || tour.title}
                          {tour.isFeatured && (
                            <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Pinned
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {tour.classification || tour.packageType || "DOMESTIC"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {tour.durationDays || 1}D / {tour.durationNights ?? 0}N
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatCurrency(tour.startingPrice || tour.basePricePerPerson || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[tour.approvalStatus] || "slate"}>
                          {tour.approvalStatus || "PENDING"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[tour.publicationStatus] || "slate"}>
                          {tour.publicationStatus || "DRAFT"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={tour.isFeatured ? "primary" : "outline"}
                            disabled={submitting}
                            onClick={async () => {
                              try {
                                await adminService.updateTour(tour._id, {
                                  isFeatured: !tour.isFeatured,
                                });
                                showToast(
                                  tour.isFeatured ? "Tour unpinned" : "Tour pinned to Featured!",
                                  "success"
                                );
                                loadData();
                              } catch (err) {
                                showToast(extractApiError(err, "Failed to update pin status"), "error");
                              }
                            }}
                          >
                            {tour.isFeatured ? "Unpin" : "Pin"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditTourModal(tour)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setTourModal({
                                open: true,
                                tour,
                                approvalStatus: tour.approvalStatus || "APPROVED",
                                publicationStatus: tour.publicationStatus || "PUBLISHED",
                                isFeatured: Boolean(tour.isFeatured),
                                remarks: "",
                              })
                            }
                          >
                            Status
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={submitting}
                            onClick={() => handleDeleteTour(tour)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "departures" ? (
        departures.length === 0 ? (
          <EmptyState title="No tour departures scheduled" description="Click '+ New Departure' to schedule a tour departure." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Tour</th>
                    <th className="px-4 py-3">Departure → Return</th>
                    <th className="px-4 py-3">Seats (Booked / Cap)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {departures.map((d) => (
                    <tr key={d._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{d.tourPackageId?.name || "Tour"}</p>
                        <p className="text-xs text-slate-500">{d.departureLocation || d.tourPackageId?.startingLocation}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {new Date(d.departureDate).toLocaleDateString()} → {new Date(d.returnDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-900">
                        {d.bookedCount} / {d.maxGroupCapacity} ({d.remainingCapacity} left)
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[d.status] || "slate"}>{d.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <Button size="sm" variant="outline" onClick={() => openDepartureBookings(d._id)}>
                          Passengers
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => handleDuplicateDeparture(d._id)}>
                          Duplicate
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "accommodations" ? (
        accommodations.length === 0 ? (
          <EmptyState title="No tour accommodations configured" description="Link partner or external hotels to tour itineraries here." />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Tour Package</th>
                    <th className="px-4 py-3">Hotel &amp; Room</th>
                    <th className="px-4 py-3">Days / Nights</th>
                    <th className="px-4 py-3">Meal Plan</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {accommodations.map((acc) => (
                    <tr key={acc._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{acc.tourName}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {acc.isExternal ? acc.externalHotelName : acc.hotelId?.name || "Hotel"}
                        </p>
                        <p className="text-xs text-slate-500">{acc.roomTypeId?.name || "Standard Room"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        Day {acc.startDay || 1}–{acc.endDay || 2} ({acc.nights || 1}N)
                      </td>
                      <td className="px-4 py-3 text-xs">{acc.mealPlan || "BREAKFAST"}</td>
                      <td className="px-4 py-3">
                        <Badge tone={acc.isExternal ? "amber" : "teal"}>
                          {acc.isExternal ? "External" : "Platform Inventory"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="danger" onClick={() => handleDeleteAccommodation(acc._id)}>
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "addons" ? (
        <AdminTourAddonsTab tours={tours} />
      ) : tab === "sightseeing" ? (
        <AdminSightseeingTab />
      ) : tab === "stay-categories" ? (
        <AdminStayCategoriesTab tours={tours} onTourUpdated={loadData} />
      ) : tab === "reports" ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="font-bold text-slate-900">Departure Capacity Utilization</h2>
              {(reports.departures || []).length === 0 ? (
                <p className="text-xs text-slate-500">No departures found.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {reports.departures.map((d) => (
                    <div key={d._id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                      <div>
                        <p className="font-semibold text-slate-900">{d.tourPackageId?.name || "Tour"}</p>
                        <p className="text-slate-500">{new Date(d.departureDate).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{d.bookedCount} / {d.maxGroupCapacity} booked</p>
                        <p className="text-slate-500">{d.remainingCapacity} remaining</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="font-bold text-slate-900">Hotel Room Inventory Utilization</h2>
              {(reports.hotelUtilization || []).length === 0 ? (
                <p className="text-xs text-slate-500">No room inventory records found.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {reports.hotelUtilization.map((h) => (
                    <div key={h.hotelId} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                      <div>
                        <p className="font-semibold text-slate-900">{h.hotelName}</p>
                        <p className="text-slate-500">{h.city}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">Booked: {h.bookedRooms} / {h.totalRooms}</p>
                        <p className="text-emerald-700">Available: {h.availableRooms}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card className="p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Date-Wise Room Inventory ({roomInventory.length})</h2>
            {roomInventory.length === 0 ? (
              <p className="text-xs text-slate-500">No date-wise room inventory rows yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Hotel</th>
                      <th className="px-3 py-2">Room Type</th>
                      <th className="px-3 py-2">Total / Booked / Avail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roomInventory.slice(0, 20).map((r) => (
                      <tr key={r._id}>
                        <td className="px-3 py-2">{new Date(r.date).toLocaleDateString()}</td>
                        <td className="px-3 py-2 font-medium">{r.hotelId?.name || "—"}</td>
                        <td className="px-3 py-2">{r.roomTypeId?.name || "—"}</td>
                        <td className="px-3 py-2">{r.totalRooms} / {r.bookedRooms} / {r.availableRooms}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      ) : tab === "destinations" ? (
        destinations.length === 0 ? (
          <EmptyState title="No destinations found" description="Create a destination to organize tour packages." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((dest) => (
              <Card key={dest._id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{dest.name}</h3>
                    <p className="text-xs text-slate-500">
                      {[dest.city, dest.state, dest.country].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <Badge tone={dest.isActive !== false ? "emerald" : "slate"}>
                    {dest.isActive !== false ? "Active" : "Inactive"}
                  </Badge>
                </div>
                {dest.description && (
                  <p className="text-xs text-slate-600 line-clamp-2">{dest.description}</p>
                )}
              </Card>
            ))}
          </div>
        )
      ) : enquiries.length === 0 ? (
        <EmptyState title="No custom tour enquiries" description="Incoming customer enquiries will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Destination / Tour</th>
                  <th className="px-4 py-3">Travelers / Budget</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {enquiries.map((enq) => (
                  <tr key={enq._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{enq.fullName || enq.name || "Guest"}</p>
                      <p className="text-xs text-slate-500">{enq.email || enq.phone || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {enq.destinationName || enq.tourPackage?.title || "Custom Tour"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {enq.travelersCount || enq.adults || 1} travelers
                      {enq.budget ? ` • ${formatCurrency(enq.budget)}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[enq.status] || "slate"}>{enq.status || "NEW"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(enq.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setEnquiryModal({
                            open: true,
                            enquiry: enq,
                            status: enq.status || "IN_PROGRESS",
                            internalNote: "",
                          })
                        }
                      >
                        Update
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={tourModal.open}
        onClose={() => setTourModal({ open: false, tour: null, approvalStatus: "APPROVED", publicationStatus: "PUBLISHED", isFeatured: false, remarks: "" })}
        title={`Manage Tour — ${tourModal.tour?.name || tourModal.tour?.title || ""}`}
      >
        <form onSubmit={handleTourUpdate} className="space-y-4">
          <Select
            label="Approval Status"
            value={tourModal.approvalStatus}
            onChange={(e) => setTourModal((prev) => ({ ...prev, approvalStatus: e.target.value }))}
          >
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </Select>
          <Select
            label="Publication Status"
            value={tourModal.publicationStatus}
            onChange={(e) => setTourModal((prev) => ({ ...prev, publicationStatus: e.target.value }))}
          >
            <option value="UNPUBLISHED">UNPUBLISHED</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </Select>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={tourModal.isFeatured}
              onChange={(e) => setTourModal((prev) => ({ ...prev, isFeatured: e.target.checked }))}
            />
            Feature this tour package on homepage
          </label>
          <Input
            label="Remarks (Optional)"
            value={tourModal.remarks}
            onChange={(e) => setTourModal((prev) => ({ ...prev, remarks: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTourModal({ open: false, tour: null, approvalStatus: "APPROVED", publicationStatus: "PUBLISHED", isFeatured: false, remarks: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={tourFormModal.open}
        onClose={() => setTourFormModal(EMPTY_TOUR_FORM)}
        title={tourFormModal.editingId ? "Edit Tour Package" : "Create New Tour Package"}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleTourFormSubmit} className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
          <Input
            label="Tour Package Name"
            required
            placeholder="e.g., Kashi Vishwanath & Ayodhya Darshan"
            value={tourFormModal.name}
            onChange={(e) => setTourFormModal((p) => ({ ...p, name: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={tourFormModal.categoryId}
              onChange={(e) => setTourFormModal((p) => ({ ...p, categoryId: e.target.value }))}
            >
              {tourCategories.length === 0 ? (
                <option value="">Default Category</option>
              ) : (
                tourCategories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))
              )}
            </Select>
            <Select
              label="Classification"
              value={tourFormModal.classification}
              onChange={(e) => setTourFormModal((p) => ({ ...p, classification: e.target.value }))}
            >
              <option value="DOMESTIC">DOMESTIC</option>
              <option value="INTERNATIONAL">INTERNATIONAL</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Starting Location"
              required
              value={tourFormModal.startingLocation}
              onChange={(e) => setTourFormModal((p) => ({ ...p, startingLocation: e.target.value }))}
            />
            <Input
              label="Ending Location"
              required
              value={tourFormModal.endingLocation}
              onChange={(e) => setTourFormModal((p) => ({ ...p, endingLocation: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Days"
              type="number"
              min="1"
              required
              value={tourFormModal.durationDays}
              onChange={(e) => setTourFormModal((p) => ({ ...p, durationDays: e.target.value }))}
            />
            <Input
              label="Nights"
              type="number"
              min="0"
              required
              value={tourFormModal.durationNights}
              onChange={(e) => setTourFormModal((p) => ({ ...p, durationNights: e.target.value }))}
            />
            <Input
              label="Price / Person (INR)"
              type="number"
              min="0"
              required
              placeholder="5999"
              value={tourFormModal.startingPrice}
              onChange={(e) => setTourFormModal((p) => ({ ...p, startingPrice: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
            <Select
              label="B2B Agent Commission Type"
              value={tourFormModal.b2bCommissionType}
              onChange={(e) => setTourFormModal((p) => ({ ...p, b2bCommissionType: e.target.value }))}
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FLAT">Flat Amount (₹)</option>
            </Select>
            <Input
              label="B2B Commission Value"
              type="number"
              min="0"
              step="0.01"
              placeholder="10"
              value={tourFormModal.b2bCommissionValue}
              onChange={(e) => setTourFormModal((p) => ({ ...p, b2bCommissionValue: e.target.value }))}
            />
          </div>
          <Input
            label="Short Summary"
            placeholder="Brief 1-line summary for tour cards"
            value={tourFormModal.shortDescription}
            onChange={(e) => setTourFormModal((p) => ({ ...p, shortDescription: e.target.value }))}
          />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Description
            </label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              value={tourFormModal.description}
              onChange={(e) => setTourFormModal((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label className="block text-xs font-semibold text-slate-700">
              Cover Image (Upload to Cloudinary or paste URL)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleTourImageUpload}
                disabled={uploadingImage}
                className="text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-teal-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-teal-700"
              />
              {uploadingImage && <span className="text-xs text-teal-700">Uploading...</span>}
            </div>
            <Input
              placeholder="Primary Cover URL (https://res.cloudinary.com/...)"
              value={tourFormModal.imageUrl}
              onChange={(e) => setTourFormModal((p) => ({ ...p, imageUrl: e.target.value }))}
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Gallery Image URLs (1 per line — shown in 4-tile photo gallery)
              </label>
              <textarea
                rows={3}
                placeholder="https://...\nhttps://..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
                value={tourFormModal.galleryUrlsText}
                onChange={(e) => setTourFormModal((p) => ({ ...p, galleryUrlsText: e.target.value }))}
              />
            </div>
          </div>
          <AdminTourItineraryBuilder
            days={tourFormModal.itineraryDays || []}
            onChange={(days) => setTourFormModal((p) => ({ ...p, itineraryDays: days }))}
          />
          <AdminTourCustomizationEditor
            editingTourId={tourFormModal.editingId}
            accommodationOptions={tourFormModal.accommodationOptions || []}
            onChangeAccommodationOptions={(opts) =>
              setTourFormModal((p) => ({ ...p, accommodationOptions: opts }))
            }
            linkedHotelIds={tourFormModal.linkedHotelIds || []}
            onChangeLinkedHotelIds={(ids) =>
              setTourFormModal((p) => ({ ...p, linkedHotelIds: ids }))
            }
            addonOverridesMap={tourFormModal.addonOverridesMap || {}}
            onChangeAddonOverridesMap={(map) =>
              setTourFormModal((p) => ({ ...p, addonOverridesMap: map }))
            }
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Highlights (1 per line)
              </label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
                value={tourFormModal.highlightsText}
                onChange={(e) => setTourFormModal((p) => ({ ...p, highlightsText: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Inclusions (1 per line)
              </label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
                value={tourFormModal.inclusionsText}
                onChange={(e) => setTourFormModal((p) => ({ ...p, inclusionsText: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Exclusions (1 per line)
              </label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
                value={tourFormModal.exclusionsText}
                onChange={(e) => setTourFormModal((p) => ({ ...p, exclusionsText: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Approval"
              value={tourFormModal.approvalStatus}
              onChange={(e) => setTourFormModal((p) => ({ ...p, approvalStatus: e.target.value }))}
            >
              <option value="APPROVED">APPROVED</option>
              <option value="DRAFT">DRAFT</option>
            </Select>
            <Select
              label="Publication"
              value={tourFormModal.publicationStatus}
              onChange={(e) => setTourFormModal((p) => ({ ...p, publicationStatus: e.target.value }))}
            >
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="UNPUBLISHED">UNPUBLISHED</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={tourFormModal.isFeatured}
              onChange={(e) => setTourFormModal((p) => ({ ...p, isFeatured: e.target.checked }))}
            />
            Feature on Homepage
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTourFormModal(EMPTY_TOUR_FORM)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || uploadingImage}>
              {submitting ? "Saving..." : tourFormModal.editingId ? "Update Tour Package" : "Create Tour Package"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={depModal.open}
        onClose={() => setDepModal((prev) => ({ ...prev, open: false }))}
        title="Schedule New Tour Departure"
      >
        <form onSubmit={handleCreateDeparture} className="space-y-3">
          <Select
            label="Tour Package"
            required
            value={depModal.tourPackageId}
            onChange={(e) => setDepModal((p) => ({ ...p, tourPackageId: e.target.value }))}
          >
            <option value="">Select tour package...</option>
            {tours.map((t) => (
              <option key={t._id} value={t._id}>{t.name || t.title}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Departure Date"
              type="date"
              required
              value={depModal.departureDate}
              onChange={(e) => setDepModal((p) => ({ ...p, departureDate: e.target.value }))}
            />
            <Input
              label="Return Date"
              type="date"
              required
              value={depModal.returnDate}
              onChange={(e) => setDepModal((p) => ({ ...p, returnDate: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Booking Cutoff Date"
              type="date"
              required
              value={depModal.bookingCutoffDate}
              onChange={(e) => setDepModal((p) => ({ ...p, bookingCutoffDate: e.target.value }))}
            />
            <Input
              label="Max Group Capacity"
              type="number"
              min="1"
              required
              value={depModal.maxGroupCapacity}
              onChange={(e) => setDepModal((p) => ({ ...p, maxGroupCapacity: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Departure Location"
              value={depModal.departureLocation}
              onChange={(e) => setDepModal((p) => ({ ...p, departureLocation: e.target.value }))}
            />
            <Input
              label="Reporting Time"
              value={depModal.reportingTime}
              onChange={(e) => setDepModal((p) => ({ ...p, reportingTime: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDepModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Departure"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={depBookingsModal.open}
        onClose={() => setDepBookingsModal({ open: false, departure: null, bookings: [] })}
        title={`Passengers — ${depBookingsModal.departure?.tourPackageId?.name || ""}`}
      >
        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {depBookingsModal.bookings.length === 0 ? (
            <p className="text-slate-500">No bookings for this departure yet.</p>
          ) : (
            depBookingsModal.bookings.map((b) => (
              <div key={b._id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div>
                  <p className="font-mono font-bold text-teal-700">{b.bookingReference}</p>
                  <p className="font-semibold text-slate-900">{b.contactDetails?.fullName}</p>
                  <p className="text-slate-500">{b.travellers?.totalTravellers || 1} passenger(s)</p>
                </div>
                <Badge tone="teal">{b.bookingStatus}</Badge>
              </div>
            ))
          )}
        </div>
      </Modal>

      <Modal
        isOpen={accModal.open}
        onClose={() => setAccModal((p) => ({ ...p, open: false }))}
        title="Link Hotel Accommodation to Tour"
      >
        <form onSubmit={handleAddAccommodation} className="space-y-3">
          <Select
            label="Tour Package"
            required
            value={accModal.tourPackageId}
            onChange={(e) => setAccModal((p) => ({ ...p, tourPackageId: e.target.value }))}
          >
            <option value="">Select tour package...</option>
            {tours.map((t) => (
              <option key={t._id} value={t._id}>{t.name || t.title}</option>
            ))}
          </Select>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={accModal.isExternal}
              onChange={(e) => setAccModal((p) => ({ ...p, isExternal: e.target.checked }))}
            />
            External Partner Hotel (not platform-managed inventory)
          </label>
          {accModal.isExternal ? (
            <Input
              label="External Hotel Name"
              required
              value={accModal.externalHotelName}
              onChange={(e) => setAccModal((p) => ({ ...p, externalHotelName: e.target.value }))}
            />
          ) : (
            <Select
              label="Platform Hotel"
              required
              value={accModal.hotelId}
              onChange={(e) => setAccModal((p) => ({ ...p, hotelId: e.target.value }))}
            >
              <option value="">Select hotel...</option>
              {hotels.map((h) => (
                <option key={h._id} value={h._id}>{h.name} ({h.city})</option>
              ))}
            </Select>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Input
              label="Start Day"
              type="number"
              min="1"
              value={accModal.startDay}
              onChange={(e) => setAccModal((p) => ({ ...p, startDay: e.target.value }))}
            />
            <Input
              label="End Day"
              type="number"
              min="1"
              value={accModal.endDay}
              onChange={(e) => setAccModal((p) => ({ ...p, endDay: e.target.value }))}
            />
            <Input
              label="Nights"
              type="number"
              min="1"
              value={accModal.nights}
              onChange={(e) => setAccModal((p) => ({ ...p, nights: e.target.value }))}
            />
          </div>
          <Select
            label="Meal Plan"
            value={accModal.mealPlan}
            onChange={(e) => setAccModal((p) => ({ ...p, mealPlan: e.target.value }))}
          >
            <option value="ROOM_ONLY">ROOM_ONLY</option>
            <option value="BREAKFAST">BREAKFAST</option>
            <option value="HALF_BOARD">HALF_BOARD</option>
            <option value="FULL_BOARD">FULL_BOARD</option>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAccModal((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Link Hotel"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={destModal.open}
        onClose={() => setDestModal({ open: false, name: "", country: "India", state: "", city: "", description: "" })}
        title="Create Destination"
      >
        <form onSubmit={handleCreateDestination} className="space-y-4">
          <Input
            label="Destination Name"
            required
            value={destModal.name}
            onChange={(e) => setDestModal((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Manali, Bali, Dubai"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Country"
              required
              value={destModal.country}
              onChange={(e) => setDestModal((prev) => ({ ...prev, country: e.target.value }))}
            />
            <Input
              label="State / Region"
              value={destModal.state}
              onChange={(e) => setDestModal((prev) => ({ ...prev, state: e.target.value }))}
            />
          </div>
          <Input
            label="City"
            value={destModal.city}
            onChange={(e) => setDestModal((prev) => ({ ...prev, city: e.target.value }))}
          />
          <Input
            label="Short Description"
            value={destModal.description}
            onChange={(e) => setDestModal((prev) => ({ ...prev, description: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDestModal({ open: false, name: "", country: "India", state: "", city: "", description: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={enquiryModal.open}
        onClose={() => setEnquiryModal({ open: false, enquiry: null, status: "IN_PROGRESS", internalNote: "" })}
        title="Update Tour Enquiry"
      >
        <form onSubmit={handleEnquiryUpdate} className="space-y-4">
          <Select
            label="Enquiry Status"
            value={enquiryModal.status}
            onChange={(e) => setEnquiryModal((prev) => ({ ...prev, status: e.target.value }))}
          >
            <option value="NEW">NEW</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="QUOTED">QUOTED</option>
            <option value="CONVERTED">CONVERTED</option>
            <option value="CLOSED">CLOSED</option>
          </Select>
          <Input
            label="Internal Note"
            value={enquiryModal.internalNote}
            onChange={(e) => setEnquiryModal((prev) => ({ ...prev, internalNote: e.target.value }))}
            placeholder="Add follow-up summary"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEnquiryModal({ open: false, enquiry: null, status: "IN_PROGRESS", internalNote: "" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Updating..." : "Update Enquiry"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
