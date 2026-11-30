// Development fixtures used only for modules whose backend APIs are not yet implemented
// (Hotels, Tour Packages, Destinations, and Placeholder Testimonials).

export const POPULAR_DESTINATIONS_FIXTURES = [
  {
    id: "dest-jaipur",
    name: "Jaipur",
    region: "Rajasthan, India",
    type: "DOMESTIC",
    image:
      "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80",
    tagline: "Heritage palaces, forts & desert circuits",
  },
  {
    id: "dest-manali",
    name: "Manali & Kullu",
    region: "Himachal Pradesh, India",
    type: "DOMESTIC",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
    tagline: "Mountain passes, valleys & SUV road trips",
  },
  {
    id: "dest-goa",
    name: "Goa",
    region: "West Coast, India",
    type: "DOMESTIC",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80",
    tagline: "Coastal drives, self-drive rentals & resorts",
  },
  {
    id: "dest-dubai",
    name: "Dubai",
    region: "United Arab Emirates",
    type: "INTERNATIONAL",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
    tagline: "City tours, luxury transfers & desert safaris",
  },
];

export const HOTEL_FIXTURES = [
  {
    id: "hotel-1",
    name: "Amer Heritage Courtyard",
    city: "Jaipur",
    state: "Rajasthan",
    starCategory: 4,
    pricePerNight: 4800,
    currency: "INR",
    amenities: ["Wi-Fi", "Breakfast Included", "Pool", "Parking", "AC"],
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
    description:
      "Boutique courtyard property near Amer Road with airport transfer support.",
  },
  {
    id: "hotel-2",
    name: "Snowcrest Pine Lodge",
    city: "Manali",
    state: "Himachal Pradesh",
    starCategory: 4,
    pricePerNight: 5400,
    currency: "INR",
    amenities: ["Wi-Fi", "Mountain View", "Parking", "Heater", "Restaurant"],
    image:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80",
    description:
      "Quiet hillside stay ideal for family road trips and multi-day Himalayan tours.",
  },
  {
    id: "hotel-3",
    name: "Miramar Bay Suites",
    city: "Goa",
    state: "Goa",
    starCategory: 5,
    pricePerNight: 7900,
    currency: "INR",
    amenities: ["Wi-Fi", "Pool", "Beach Access", "Breakfast Included", "Spa"],
    image:
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80",
    description:
      "Coastal resort offering spacious family suites and self-drive parking.",
  },
  {
    id: "hotel-4",
    name: "Connaught Executive Stay",
    city: "Delhi",
    state: "Delhi NCR",
    starCategory: 3,
    pricePerNight: 3600,
    currency: "INR",
    amenities: ["Wi-Fi", "AC", "Airport Shuttle", "Workspace"],
    image:
      "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80",
    description:
      "Central business hotel suited for corporate travellers and outstation departures.",
  },
];

export const TOUR_PACKAGE_FIXTURES = [
  {
    id: "golden-triangle-5d",
    title: "Golden Triangle Heritage Circuit",
    destination: "Delhi • Agra • Jaipur",
    category: "DOMESTIC",
    durationDays: 5,
    durationNights: 4,
    startingPrice: 18500,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80",
    ],
    overview:
      "A 5-day private AC sedan/SUV tour covering Delhi's monuments, the Taj Mahal in Agra, and Jaipur's royal forts.",
    transportation: "Private AC Sedan / SUV with verified chauffeur",
    hotelsIncluded: "4-star heritage & executive stays (breakfast included)",
    availableDates: ["2026-12-05", "2026-12-12", "2026-12-19", "2026-12-26"],
    inclusions: [
      "4 nights hotel accommodation with breakfast",
      "Private AC vehicle for entire circuit",
      "Driver allowance, fuel & interstate tolls",
      "Pickup and drop in Delhi NCR",
    ],
    exclusions: [
      "Monument entry tickets & camera fees",
      "Lunch, dinner & personal expenses",
      "Travel insurance",
    ],
    itinerary: [
      { day: 1, title: "Delhi Arrival & Old Delhi Sightseeing", details: "Airport/station pickup, Jama Masjid, Red Fort exterior, and evening check-in." },
      { day: 2, title: "Delhi to Agra via Yamuna Expressway", details: "Morning drive to Agra, Agra Fort visit, and sunset view of Mehtab Bagh." },
      { day: 3, title: "Taj Mahal Sunrise & Drive to Jaipur", details: "Sunrise Taj Mahal visit followed by Fatehpur Sikri stop en route to Jaipur." },
      { day: 4, title: "Jaipur Forts & City Palace", details: "Full-day Jaipur exploration covering Amer Fort, Hawa Mahal, and Jantar Mantar." },
      { day: 5, title: "Return Drive to Delhi", details: "Leisurely breakfast and highway transfer back to Delhi airport or railway station." },
    ],
  },
  {
    id: "himachal-valley-6d",
    title: "Shimla & Manali Mountain Escape",
    destination: "Shimla • Kullu • Manali",
    category: "DOMESTIC",
    durationDays: 6,
    durationNights: 5,
    startingPrice: 22900,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
    ],
    overview:
      "Scenic mountain road trip from Chandigarh through Shimla, Kullu Valley, Solang, and Atal Tunnel.",
    transportation: "Private SUV / Tempo Traveller for group departures",
    hotelsIncluded: "Hillside boutique resorts with breakfast & dinner",
    availableDates: ["2026-12-10", "2026-12-20", "2027-01-04"],
    inclusions: [
      "5 nights mountain hotel stay",
      "Daily breakfast and dinner",
      "Dedicated hill-experienced driver & SUV",
    ],
    exclusions: [
      "Adventure activities at Solang Valley",
      "Rohtang permit fees if applicable",
    ],
    itinerary: [
      { day: 1, title: "Chandigarh to Shimla", details: "Pickup and scenic drive to Shimla; evening stroll on Mall Road." },
      { day: 2, title: "Kufri & Shimla Local", details: "Visit Kufri ridge and Jakhoo temple." },
      { day: 3, title: "Shimla to Manali via Kullu", details: "Drive along Beas river valley with Kullu stopover." },
      { day: 4, title: "Solang Valley & Atal Tunnel", details: "Full day excursion to Solang snow point." },
      { day: 5, title: "Manali Local Sightseeing", details: "Hadimba Devi Temple, Vashisht, and Old Manali." },
      { day: 6, title: "Return to Chandigarh", details: "Morning departure for Chandigarh drop-off." },
    ],
  },
  {
    id: "dubai-city-5d",
    title: "Dubai Skyline & Desert Discovery",
    destination: "Dubai, UAE",
    category: "INTERNATIONAL",
    durationDays: 5,
    durationNights: 4,
    startingPrice: 44900,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
    ],
    overview:
      "Curated international getaway featuring airport transfers, Dubai city tour, Marina dhow cruise, and desert safari.",
    transportation: "Private airport transfers & 4x4 desert safari",
    hotelsIncluded: "4-star Downtown / Al Barsha hotel",
    availableDates: ["2026-12-08", "2026-12-18", "2027-01-10"],
    inclusions: [
      "4 nights hotel stay with breakfast",
      "Return Dubai airport transfers",
      "Half-day Dubai city tour & Desert Safari with BBQ dinner",
    ],
    exclusions: [
      "International airfare & UAE visa",
      "Tourism Dirham fee payable at hotel",
    ],
    itinerary: [
      { day: 1, title: "Dubai Arrival & Marina Cruise", details: "Airport pickup and evening Dhow Cruise dinner." },
      { day: 2, title: "Dubai City Tour", details: "Jumeirah Mosque, Palm Jumeirah photo stop, and Dubai Mall." },
      { day: 3, title: "Desert Safari", details: "Afternoon dune bashing, camel ride, and camp dinner." },
      { day: 4, title: "Leisure & Optional Abu Dhabi", details: "Free day for shopping or optional Abu Dhabi excursion." },
      { day: 5, title: "Departure Transfer", details: "Check-out and private transfer to DXB airport." },
    ],
  },
];

export const TESTIMONIAL_PLACEHOLDERS = [
  {
    id: "ph-1",
    label: "Placeholder Review",
    author: "Customer Feedback Slot",
    route: "Jaipur → Delhi One-Way",
    quote:
      "Placeholder testimonial: Verified driver details, transparent fare breakdown, and clean vehicle condition.",
  },
  {
    id: "ph-2",
    label: "Placeholder Review",
    author: "Group Travel Slot",
    route: "Tempo Traveller Multi-Day",
    quote:
      "Placeholder testimonial: Easy date-wise availability check and clear separation of tolls and driver allowance.",
  },
  {
    id: "ph-3",
    label: "Placeholder Review",
    author: "B2B Partner Slot",
    route: "Corporate Fleet Booking",
    quote:
      "Placeholder testimonial: Centralized booking references and reliable vehicle dispatch for agency clients.",
  },
];
