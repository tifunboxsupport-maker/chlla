import {
  AccommodationCategory,
  Destination,
  RoomCategory,
  SightseeingLocation,
  TourAddon,
  TourAddonCategory,
  User,
} from "../models/index.js";

const toSlug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const UP_DESTINATIONS_AND_SIGHTSEEING = [
  {
    city: "Varanasi",
    type: "PILGRIMAGE",
    shortDescription: "Spiritual capital of India on the banks of the sacred Ganga.",
    places: [
      { name: "Kashi Vishwanath Temple & Corridor", category: "TEMPLE", defaultDuration: "1.5-2 hrs", bestTimeToVisit: "Early Morning" },
      { name: "Dashashwamedh Ghat (Ganga Aarti)", category: "GHAT", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening" },
      { name: "Assi Ghat (Subah-e-Banaras)", category: "GHAT", defaultDuration: "1 hr", bestTimeToVisit: "Sunrise" },
      { name: "Sankat Mochan Hanuman Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning / Evening" },
      { name: "Durga Kund Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Tulsi Manas Mandir", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Kal Bhairav Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Sarnath (Dhamek Stupa & Museum)", category: "HERITAGE", defaultDuration: "2-3 hrs", bestTimeToVisit: "Morning / Afternoon" },
      { name: "Ramnagar Fort & Museum", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Afternoon" },
      { name: "BHU New Vishwanath Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Ayodhya",
    type: "PILGRIMAGE",
    shortDescription: "Sacred birthplace of Lord Shri Ram on the banks of the Saryu River.",
    places: [
      { name: "Shri Ram Janmabhoomi Mandir", category: "TEMPLE", defaultDuration: "2 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Hanuman Garhi", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning" },
      { name: "Kanak Bhawan", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning / Evening" },
      { name: "Saryu Ghat & Ram Ki Paidi (Aarti)", category: "GHAT", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening" },
      { name: "Nageshwarnath Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Dashrath Mahal", category: "HERITAGE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Guptar Ghat", category: "GHAT", defaultDuration: "1 hr", bestTimeToVisit: "Evening" },
    ],
  },
  {
    city: "Prayagraj",
    type: "PILGRIMAGE",
    shortDescription: "Sacred city of Triveni Sangam, confluence of Ganga, Yamuna & Saraswati.",
    places: [
      { name: "Triveni Sangam", category: "GHAT", defaultDuration: "1.5-2 hrs", bestTimeToVisit: "Morning" },
      { name: "Bade Hanuman Ji Temple (Lete Hanuman)", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Anand Bhavan Museum", category: "MUSEUM", defaultDuration: "1.5 hrs", bestTimeToVisit: "Daytime" },
      { name: "Allahabad Fort & Patalpuri Temple", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Daytime" },
      { name: "Alopi Devi Mandir", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Khusro Bagh", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Afternoon" },
    ],
  },
  {
    city: "Agra",
    type: "HISTORICAL",
    shortDescription: "Home to the iconic Taj Mahal and Mughal architectural wonders.",
    places: [
      { name: "Taj Mahal", category: "HERITAGE", defaultDuration: "2.5-3 hrs", bestTimeToVisit: "Sunrise" },
      { name: "Agra Fort", category: "HERITAGE", defaultDuration: "2 hrs", bestTimeToVisit: "Morning / Afternoon" },
      { name: "Fatehpur Sikri", category: "HERITAGE", defaultDuration: "2.5 hrs", bestTimeToVisit: "Morning" },
      { name: "Itmad-ud-Daulah (Baby Taj)", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Afternoon" },
      { name: "Mehtab Bagh (Sunset Point)", category: "NATURE", defaultDuration: "1 hr", bestTimeToVisit: "Sunset" },
    ],
  },
  {
    city: "Lucknow",
    type: "HISTORICAL",
    shortDescription: "City of Nawabs, known for heritage monuments, culture, and cuisine.",
    places: [
      { name: "Bara Imambara & Bhool Bhulaiya", category: "HERITAGE", defaultDuration: "2 hrs", bestTimeToVisit: "Morning" },
      { name: "Chota Imambara", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Morning / Afternoon" },
      { name: "Rumi Darwaza", category: "HERITAGE", defaultDuration: "30 mins", bestTimeToVisit: "Daytime" },
      { name: "British Residency", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Afternoon" },
      { name: "Ambedkar Memorial Park", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening" },
      { name: "Hazratganj Market", category: "MARKET", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening" },
    ],
  },
  {
    city: "Mathura",
    type: "PILGRIMAGE",
    shortDescription: "Birthplace of Lord Krishna, rich in temples and Yamuna ghats.",
    places: [
      { name: "Shri Krishna Janmabhoomi Temple", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Dwarkadhish Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning" },
      { name: "Vishram Ghat (Yamuna Aarti)", category: "GHAT", defaultDuration: "1 hr", bestTimeToVisit: "Evening" },
      { name: "Govardhan Hill & Kusum Sarovar", category: "SPIRITUAL", defaultDuration: "2 hrs", bestTimeToVisit: "Morning" },
      { name: "Gokul & Raman Reti", category: "SPIRITUAL", defaultDuration: "1.5 hrs", bestTimeToVisit: "Afternoon" },
    ],
  },
  {
    city: "Vrindavan",
    type: "PILGRIMAGE",
    shortDescription: "Sacred land of Radha-Krishna temples and devotional heritage.",
    places: [
      { name: "Banke Bihari Temple", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Prem Mandir", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening (Light Show)" },
      { name: "ISKCON Vrindavan (Krishna Balaram Mandir)", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning / Evening" },
      { name: "Nidhivan", category: "SPIRITUAL", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
      { name: "Radha Raman Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Morning" },
      { name: "Kesi Ghat", category: "GHAT", defaultDuration: "45 mins", bestTimeToVisit: "Evening" },
    ],
  },
  {
    city: "Chitrakoot",
    type: "PILGRIMAGE",
    shortDescription: "Serene spiritual town associated with Lord Ram's exile.",
    places: [
      { name: "Ram Ghat (Mandakini River)", category: "GHAT", defaultDuration: "1 hr", bestTimeToVisit: "Evening" },
      { name: "Kamadgiri Parikrama", category: "SPIRITUAL", defaultDuration: "2 hrs", bestTimeToVisit: "Morning" },
      { name: "Gupt Godavari Caves", category: "NATURE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Daytime" },
      { name: "Hanuman Dhara", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning" },
      { name: "Sati Anusuya Ashram", category: "SPIRITUAL", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
      { name: "Bharat Milap Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Vindhyachal",
    type: "PILGRIMAGE",
    shortDescription: "Famous Shaktipeeth pilgrimage center near Mirzapur.",
    places: [
      { name: "Maa Vindhyavasini Temple", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Ashtabhuja Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning" },
      { name: "Kali Khoh Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
      { name: "Sita Kund", category: "SPIRITUAL", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Windham Falls", category: "NATURE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Afternoon" },
    ],
  },
  {
    city: "Naimisharanya",
    type: "PILGRIMAGE",
    shortDescription: "Ancient Vedic pilgrimage forest and site of Puranic discourses.",
    places: [
      { name: "Chakra Tirth", category: "SPIRITUAL", defaultDuration: "1 hr", bestTimeToVisit: "Morning" },
      { name: "Maa Lalita Devi Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Morning" },
      { name: "Vyas Gaddi", category: "SPIRITUAL", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Hanuman Garhi Naimisharanya", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Dadheechi Kund", category: "SPIRITUAL", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Kushinagar",
    type: "PILGRIMAGE",
    shortDescription: "Major Buddhist pilgrimage site where Lord Buddha attained Mahaparinirvana.",
    places: [
      { name: "Mahaparinirvana Stupa & Temple", category: "SPIRITUAL", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning" },
      { name: "Ramabhar Stupa", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Morning / Afternoon" },
      { name: "Matha Kuar Shrine", category: "SPIRITUAL", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
      { name: "Wat Thai Temple", category: "TEMPLE", defaultDuration: "1 hr", bestTimeToVisit: "Afternoon" },
      { name: "Kushinagar Museum", category: "MUSEUM", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Shravasti",
    type: "PILGRIMAGE",
    shortDescription: "Historic Buddhist & Jain pilgrimage center with ancient monasteries.",
    places: [
      { name: "Jetavana Monastery", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning" },
      { name: "Anandabodhi Tree", category: "SPIRITUAL", defaultDuration: "30 mins", bestTimeToVisit: "Morning" },
      { name: "Sahet-Mahet Ruins", category: "HERITAGE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Daytime" },
      { name: "World Peace Bell & Sri Lankan Temple", category: "SPIRITUAL", defaultDuration: "1 hr", bestTimeToVisit: "Afternoon" },
      { name: "Sobhnath Jain Temple", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Deva Sharif",
    type: "PILGRIMAGE",
    shortDescription: "Renowned spiritual shrine of Haji Waris Ali Shah near Barabanki.",
    places: [
      { name: "Dargah of Haji Waris Ali Shah", category: "SPIRITUAL", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Deva Sharif Mela Ground & Heritage Complex", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
    ],
  },
  {
    city: "Gorakhpur",
    type: "CITY",
    shortDescription: "Cultural hub of eastern UP and gateway to Kushinagar & Nepal.",
    places: [
      { name: "Gorakhnath Math & Temple", category: "TEMPLE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Morning / Evening" },
      { name: "Gita Press Gorakhpur", category: "HERITAGE", defaultDuration: "1 hr", bestTimeToVisit: "Daytime" },
      { name: "Ramgarh Tal Lake & Nauka Vihar", category: "NATURE", defaultDuration: "1.5 hrs", bestTimeToVisit: "Evening" },
      { name: "Veer Bahadur Singh Planetarium", category: "MUSEUM", defaultDuration: "1 hr", bestTimeToVisit: "Afternoon" },
    ],
  },
  {
    city: "Dudhwa National Park",
    type: "WILDLIFE",
    shortDescription: "Terai wildlife sanctuary famous for tigers, swamp deer, and rhinos.",
    places: [
      { name: "Dudhwa Core Jungle Safari Zone", category: "WILDLIFE", defaultDuration: "3-4 hrs", bestTimeToVisit: "Early Morning" },
      { name: "Kishanpur Wildlife Sanctuary", category: "WILDLIFE", defaultDuration: "3 hrs", bestTimeToVisit: "Morning / Afternoon" },
      { name: "Katarniaghat Wildlife Sanctuary", category: "WILDLIFE", defaultDuration: "3 hrs", bestTimeToVisit: "Morning" },
      { name: "Frog Temple (Oel)", category: "TEMPLE", defaultDuration: "45 mins", bestTimeToVisit: "Daytime" },
    ],
  },
];

const ACCOMMODATION_CATEGORIES_SEED = [
  { name: "Dormitory (AC / Non-AC)", defaultPrice: 0, pricingUnit: "PER_PERSON", description: "Shared budget dormitory accommodation with AC/Non-AC options." },
  { name: "Dharamshala / Ashram", defaultPrice: 0, pricingUnit: "PER_BOOKING", description: "Clean pilgrim-friendly Dharamshala or Ashram stay near temples." },
  { name: "Guest House", defaultPrice: 800, pricingUnit: "PER_ROOM", description: "Comfortable local guest house with essential amenities." },
  { name: "Budget Hotel", defaultPrice: 1200, pricingUnit: "PER_ROOM", description: "Verified clean budget hotel with private bath and AC." },
  { name: "Premium Hotel", defaultPrice: 2500, pricingUnit: "PER_ROOM", description: "Upgraded 3-star/4-star equivalent premium hotel stay." },
  { name: "Luxury Hotel", defaultPrice: 4500, pricingUnit: "PER_ROOM", description: "High-end luxury hotel with curated hospitality & dining." },
  { name: "5-Star Hotel", defaultPrice: 7500, pricingUnit: "PER_ROOM", description: "Iconic 5-star luxury property with full-service amenities." },
  { name: "Resorts", defaultPrice: 5500, pricingUnit: "PER_ROOM", description: "Spacious leisure resort property for families and groups." },
];

const ROOM_CATEGORIES_SEED = [
  { name: "Standard Room", maxOccupancy: 2, defaultPrice: 0, pricingUnit: "PER_ROOM" },
  { name: "Deluxe Room", maxOccupancy: 2, defaultPrice: 800, pricingUnit: "PER_ROOM" },
  { name: "Super Deluxe Room", maxOccupancy: 2, defaultPrice: 1200, pricingUnit: "PER_ROOM" },
  { name: "Executive Room", maxOccupancy: 2, defaultPrice: 1600, pricingUnit: "PER_ROOM" },
  { name: "Premium Room", maxOccupancy: 3, defaultPrice: 2000, pricingUnit: "PER_ROOM" },
  { name: "Family Room", maxOccupancy: 4, defaultPrice: 2200, pricingUnit: "PER_ROOM" },
  { name: "Triple Room", maxOccupancy: 3, defaultPrice: 1400, pricingUnit: "PER_ROOM" },
  { name: "Quad Room", maxOccupancy: 4, defaultPrice: 1800, pricingUnit: "PER_ROOM" },
  { name: "Suite Room", maxOccupancy: 3, defaultPrice: 3200, pricingUnit: "PER_ROOM" },
  { name: "Junior Suite", maxOccupancy: 3, defaultPrice: 3800, pricingUnit: "PER_ROOM" },
  { name: "Executive Suite", maxOccupancy: 4, defaultPrice: 4800, pricingUnit: "PER_ROOM" },
  { name: "Presidential Suite", maxOccupancy: 4, defaultPrice: 8500, pricingUnit: "PER_ROOM" },
  { name: "Interconnecting Room", maxOccupancy: 4, defaultPrice: 2600, pricingUnit: "PER_ROOM" },
  { name: "Villa / Cottage", maxOccupancy: 4, defaultPrice: 4500, pricingUnit: "PER_ROOM" },
];

const ADDON_CATEGORIES_SEED = [
  {
    name: "Vehicle & Transport Upgrades",
    description: "AC upgrades, larger vehicle categories, and private transfers",
    addons: [
      {
        name: "AC Vehicle Upgrade",
        displayName: "AC Vehicle Upgrade",
        code: "AC_VEHICLE_UPGRADE",
        description: "Upgrade tour transport to full-time Air-Conditioned vehicle.",
        defaultPrice: 2000,
        pricingUnit: "PER_BOOKING",
        maxQuantity: 1,
        allowQuantity: false,
      },
      {
        name: "Innova Crysta Vehicle Upgrade",
        displayName: "Upgrade to Innova Crysta",
        code: "INNOVA_CRYSTA_UPGRADE",
        description: "Upgrade standard sedan/cab to spacious Toyota Innova Crysta.",
        defaultPrice: 3500,
        pricingUnit: "PER_BOOKING",
        maxQuantity: 1,
        allowQuantity: false,
      },
    ],
  },
  {
    name: "Sightseeing & Experiences",
    description: "Private boat rides, Ganga Aarti passes, and extra sightseeing",
    addons: [
      {
        name: "Private Boat Ride (Varanasi)",
        displayName: "Private Boat Ride",
        code: "PRIVATE_BOAT_RIDE",
        description: "Private sunrise or evening Ganga Aarti boat ride on the ghats.",
        defaultPrice: 1000,
        pricingUnit: "PER_BOOKING",
        maxQuantity: 3,
        allowQuantity: true,
      },
      {
        name: "Additional Sightseeing Excursion",
        displayName: "Additional Sightseeing",
        code: "ADDITIONAL_SIGHTSEEING",
        description: "Add extra local sightseeing stop / extended tour hours.",
        defaultPrice: 1200,
        pricingUnit: "PER_BOOKING",
        maxQuantity: 5,
        allowQuantity: true,
      },
    ],
  },
  {
    name: "Guide & VIP Arrangements",
    description: "Dedicated tour guides and priority VIP darshan assistance",
    addons: [
      {
        name: "Dedicated Tour Guide",
        displayName: "Tour Guide",
        code: "TOUR_GUIDE",
        description: "Experienced local bilingual heritage & temple guide.",
        defaultPrice: 500,
        pricingUnit: "PER_DAY",
        maxQuantity: 10,
        allowQuantity: true,
      },
      {
        name: "VIP Darshan & Priority Arrangements",
        displayName: "VIP Arrangements",
        code: "VIP_ARRANGEMENTS",
        description: "Priority temple assistance & VIP coordination where available.",
        defaultPrice: 1500,
        pricingUnit: "PER_PERSON",
        maxQuantity: 20,
        allowQuantity: true,
      },
    ],
  },
  {
    name: "Meals & Extra Stay",
    description: "Additional meal plans and extra hotel nights",
    addons: [
      {
        name: "Additional Meals (Lunch & Dinner)",
        displayName: "Additional Meals",
        code: "ADDITIONAL_MEALS",
        description: "Pure vegetarian traditional meals per person per day.",
        defaultPrice: 600,
        pricingUnit: "PER_PERSON",
        maxQuantity: 10,
        allowQuantity: true,
      },
      {
        name: "Extra Hotel Night",
        displayName: "Extra Hotel Nights",
        code: "EXTRA_HOTEL_NIGHT",
        description: "Extend your tour stay by an additional hotel night.",
        defaultPrice: 2500,
        pricingUnit: "PER_ROOM",
        maxQuantity: 5,
        allowQuantity: true,
      },
    ],
  },
];

export const seedTourCustomizationData = async () => {
  const adminUser =
    (await User.findOne({ userType: "ADMIN" }).sort({ createdAt: 1 }).lean()) ||
    (await User.findOne().sort({ createdAt: 1 }).lean());
  const actorId = adminUser?._id;

  let destCount = 0;
  let sightseeingCount = 0;

  for (let i = 0; i < UP_DESTINATIONS_AND_SIGHTSEEING.length; i += 1) {
    const item = UP_DESTINATIONS_AND_SIGHTSEEING[i];
    const destSlug = toSlug(item.city);

    let dest = await Destination.findOne({ slug: destSlug });
    if (!dest && actorId) {
      dest = await Destination.create({
        name: item.city,
        slug: destSlug,
        shortDescription: item.shortDescription,
        description: item.shortDescription,
        country: "India",
        state: "Uttar Pradesh",
        city: item.city,
        isInternational: false,
        destinationType: item.type,
        isActive: true,
        isFeatured: i < 5,
        createdBy: actorId,
      });
      destCount += 1;
    }

    for (let j = 0; j < item.places.length; j += 1) {
      const place = item.places[j];
      const placeSlug = toSlug(`${item.city}-${place.name}`);
      const existing = await SightseeingLocation.findOne({ slug: placeSlug });
      if (!existing) {
        await SightseeingLocation.create({
          destinationId: dest?._id || null,
          city: item.city,
          state: "Uttar Pradesh",
          name: place.name,
          slug: placeSlug,
          category: place.category,
          defaultDuration: place.defaultDuration,
          bestTimeToVisit: place.bestTimeToVisit,
          displayOrder: j + 1,
          isActive: true,
        });
        sightseeingCount += 1;
      }
    }
  }

  let roomCount = 0;
  const roomIds = [];
  for (let i = 0; i < ROOM_CATEGORIES_SEED.length; i += 1) {
    const rc = ROOM_CATEGORIES_SEED[i];
    const slug = toSlug(rc.name);
    let doc = await RoomCategory.findOne({ slug });
    if (!doc) {
      doc = await RoomCategory.create({
        ...rc,
        slug,
        displayOrder: i + 1,
        isActive: true,
      });
      roomCount += 1;
    }
    roomIds.push(doc._id);
  }

  let accCount = 0;
  for (let i = 0; i < ACCOMMODATION_CATEGORIES_SEED.length; i += 1) {
    const ac = ACCOMMODATION_CATEGORIES_SEED[i];
    const slug = toSlug(ac.name);
    const existing = await AccommodationCategory.findOne({ slug });
    if (!existing) {
      await AccommodationCategory.create({
        ...ac,
        slug,
        allowedRoomCategoryIds: roomIds,
        displayOrder: i + 1,
        isActive: true,
      });
      accCount += 1;
    }
  }

  let addonCatCount = 0;
  let addonCount = 0;
  for (let i = 0; i < ADDON_CATEGORIES_SEED.length; i += 1) {
    const cat = ADDON_CATEGORIES_SEED[i];
    const catSlug = toSlug(cat.name);
    let catDoc = await TourAddonCategory.findOne({ slug: catSlug });
    if (!catDoc) {
      catDoc = await TourAddonCategory.create({
        name: cat.name,
        slug: catSlug,
        description: cat.description,
        displayOrder: i + 1,
        isActive: true,
      });
      addonCatCount += 1;
    }

    for (let j = 0; j < cat.addons.length; j += 1) {
      const addon = cat.addons[j];
      const existing = await TourAddon.findOne({ code: addon.code });
      if (!existing) {
        await TourAddon.create({
          categoryId: catDoc._id,
          ...addon,
          scope: "GLOBAL",
          displayOrder: j + 1,
          isActive: true,
        });
        addonCount += 1;
      }
    }
  }

  return {
    destinationsCreated: destCount,
    sightseeingCreated: sightseeingCount,
    roomCategoriesCreated: roomCount,
    accommodationCategoriesCreated: accCount,
    addonCategoriesCreated: addonCatCount,
    addonsCreated: addonCount,
  };
};
