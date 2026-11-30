export const SERVICE_TYPES = [
  { value: "ONE_WAY", label: "One-Way Trip" },
  { value: "ROUND_TRIP", label: "Round Trip" },
  { value: "LOCAL_RENTAL", label: "Local Rental" },
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "OUTSTATION", label: "Outstation Trip" },
  { value: "HOURLY_RENTAL", label: "Hourly Rental" },
  { value: "DAILY_RENTAL", label: "Daily Rental" },
  { value: "MULTI_DAY_RENTAL", label: "Multi-Day Rental" },
];

export const OPERATING_MODES = [
  { value: "WITH_DRIVER", label: "With Driver" },
  { value: "SELF_DRIVE", label: "Self-Drive" },
];

export const FUEL_TYPES = ["PETROL", "DIESEL", "CNG", "ELECTRIC", "HYBRID"];
export const TRANSMISSION_TYPES = ["MANUAL", "AUTOMATIC", "AMT", "CVT"];

export const HERO_SEARCH_TABS = [
  { id: "cars", label: "Cars", categorySlug: "sedan", operatingMode: "WITH_DRIVER" },
  { id: "suvs", label: "SUVs", categorySlug: "suv", operatingMode: "WITH_DRIVER" },
  { id: "luxury", label: "Luxury", categorySlug: "luxury-car", operatingMode: "WITH_DRIVER" },
  { id: "tempo", label: "Tempo Travellers", categorySlug: "tempo-traveller", operatingMode: "WITH_DRIVER" },
  { id: "buses", label: "Buses", categorySlug: "luxury-bus", operatingMode: "WITH_DRIVER" },
  { id: "self-drive", label: "Self-Drive", categorySlug: "", operatingMode: "SELF_DRIVE" },
];

export const PLATFORM_FAQS = [
  {
    q: "How does vehicle verification work on Challa Brothers?",
    a: "Every vehicle and driver undergoes administrative document verification (RC, insurance, permits, and driving licence) before becoming eligible for customer bookings.",
  },
  {
    q: "Can I book both with-driver cabs and self-drive cars?",
    a: "Yes. Depending on the vehicle's approved operating mode, you can choose With Driver for chauffeur-driven trips or Self-Drive for hourly, daily, or multi-day rentals.",
  },
  {
    q: "Are tolls, parking, and state taxes included in the fare?",
    a: "Each fare breakdown clearly separates included charges from excluded charges such as tolls, parking, and state taxes according to the supplier's pricing rule.",
  },
  {
    q: "How do travel agencies or corporate teams get B2B rates?",
    a: "Travel agencies and corporate accounts can register for a B2B business account, complete KYC verification, and access negotiated pricing and centralized booking management.",
  },
];
