import { CmsPage, Destination, FaqItem, SiteSettings, User } from "../models/index.js";

const DOMAIN = "https://challabrotherstourtravels.com";

export const DEFAULT_CMS_PAGES = [
  {
    slug: "home",
    pageType: "HOME",
    title: "Challa Brothers Tour & Travels | Taxi Service in Varanasi",
    h1: "Taxi Service in Varanasi, Tour Packages & Outstation Cab Booking",
    subtitle:
      "Travel and transport services, taxi booking, local sightseeing, outstation travel, vehicle rental and tour packages in Varanasi, Uttar Pradesh.",
    heroImage:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1600&q=80",
    heroImageAlt: "Varanasi Ganga ghats and evening view for local taxi and tour services",
    targetKeywords: [
      "Taxi service in Varanasi",
      "Cab service in Varanasi",
      "Varanasi tour and travels",
      "Car rental in Varanasi",
    ],
    seo: {
      title: "Challa Brothers Tour & Travels | Taxi Service in Varanasi",
      description:
        "Book reliable taxi services in Varanasi with Challa Brothers Tour & Travels. Local sightseeing, airport transfers, outstation cabs, tempo travellers, buses and pilgrimage tour packages. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "taxi-service-in-varanasi",
    pageType: "SERVICE",
    title: "Taxi Service in Varanasi",
    h1: "Taxi Service in Varanasi for Local, Airport & Outstation Travel",
    subtitle:
      "Book clean, comfortable taxis in Varanasi for Kashi Vishwanath darshan, Ganga Aarti, airport pickup, and intercity trips with Challa Brother Tour & Travels.",
    heroImage:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Taxi service in Varanasi near Ganga ghats and city routes",
    targetKeywords: ["Taxi service in Varanasi", "Varanasi taxi booking"],
    vehicleCategories: ["Hatchback", "Sedan", "SUV", "MUV", "Tempo Traveller"],
    highlights: [
      "Local Varanasi sightseeing and temple darshan taxi",
      "Lal Bahadur Shastri International Airport pickup and drop",
      "Outstation taxi to Ayodhya, Prayagraj, and Bodh Gaya",
      "Direct phone and WhatsApp enquiry at +91 79912 73003",
    ],
    contentSections: [
      {
        heading: "Trusted Taxi Booking in Varanasi",
        body: "Challa Brother Tour & Travels provides taxi booking and transport services across Varanasi, Uttar Pradesh. Whether you need a car for temple visits, railway station transfers, or multi-day family travel, you can enquire by phone, WhatsApp, or our online booking form.",
      },
      {
        heading: "Services Covered Under Varanasi Taxi Hire",
        body: "Our Varanasi taxi services cover half-day and full-day local city travel, Varanasi Airport transfers, Varanasi Junction and Banaras railway station pickups, and outstation cab journeys across Uttar Pradesh and Bihar.",
      },
    ],
    faqs: [
      {
        question: "How can I book a taxi in Varanasi?",
        answer:
          "You can book a taxi in Varanasi with Challa Brother Tour & Travels by calling +91 79912 73003, messaging on WhatsApp, or submitting the booking enquiry form on our website.",
      },
      {
        question: "Which vehicle options are available for Varanasi taxi service?",
        answer:
          "Depending on your group size and travel plan, we arrange Hatchbacks, Sedans, SUVs, MUVs, Tempo Travellers, Mini Buses, and Buses.",
      },
    ],
    internalLinks: [
      { label: "Varanasi Airport Taxi Service", to: "/varanasi-airport-taxi" },
      { label: "Varanasi Local Sightseeing Taxi", to: "/varanasi-local-sightseeing" },
      { label: "Varanasi to Ayodhya Taxi", to: "/varanasi-to-ayodhya-taxi" },
    ],
    seo: {
      title: "Taxi Service in Varanasi | Challa Brothers Tour & Travels",
      description:
        "Book taxi service in Varanasi with Challa Brother Tour & Travels for local sightseeing, airport transfers, and outstation trips. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/taxi-service-in-varanasi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "cab-service-in-varanasi",
    pageType: "SERVICE",
    title: "Cab Service in Varanasi",
    h1: "Cab Service in Varanasi & Chauffeur-Driven Car Rental",
    subtitle:
      "Comfortable cab service and car rental in Varanasi for business visits, family trips, and pilgrimage tours.",
    heroImage:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Chauffeur-driven cab service in Varanasi for city and highway travel",
    targetKeywords: ["Cab service in Varanasi", "Car rental in Varanasi"],
    vehicleCategories: ["Hatchback", "Sedan", "SUV", "MUV"],
    highlights: [
      "Chauffeur-driven sedans, SUVs, and MUVs in Varanasi",
      "Flexible point-to-point, hourly, and multi-day cab hire",
      "Direct support from our Varanasi travel desk",
    ],
    contentSections: [
      {
        heading: "Car Rental in Varanasi for Every Travel Need",
        body: "From solo travellers and couples needing a compact sedan to families preferring spacious SUVs and MUVs, Challa Brother Tour & Travels helps you plan smooth road travel across Varanasi and nearby destinations.",
      },
      {
        heading: "Simple Cab Enquiry & Transparent Trip Planning",
        body: "Share your pickup point, travel dates, and passenger count via WhatsApp or phone at +91 79912 73003 to receive vehicle availability and trip details.",
      },
    ],
    faqs: [
      {
        question: "Do you offer full-day car rental in Varanasi?",
        answer:
          "Yes, Challa Brother Tour & Travels offers half-day, full-day, and multi-day car rental in Varanasi with experienced local drivers.",
      },
    ],
    internalLinks: [
      { label: "Browse Available Vehicles", to: "/vehicles" },
      { label: "Outstation Taxi from Varanasi", to: "/outstation-taxi-varanasi" },
    ],
    seo: {
      title: "Cab Service in Varanasi & Car Rental | Challa Brothers",
      description:
        "Hire chauffeur-driven cabs and car rentals in Varanasi for city travel, station transfers, and highway trips. Contact +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/cab-service-in-varanasi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "varanasi-airport-taxi",
    pageType: "SERVICE",
    title: "Varanasi Airport Taxi Service",
    h1: "Varanasi Airport Taxi Service (Lal Bahadur Shastri Airport)",
    subtitle:
      "Reliable airport pickup and drop taxi between Varanasi Airport (VNS), city hotels, ghats, and nearby pilgrimage towns.",
    heroImage:
      "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Varanasi airport taxi transfer for flight arrivals and departures",
    targetKeywords: ["Varanasi airport taxi service", "VNS airport cab booking"],
    vehicleCategories: ["Sedan", "SUV", "MUV", "Tempo Traveller"],
    routeInfo: {
      origin: "Lal Bahadur Shastri International Airport (VNS), Babatpur",
      destination: "Varanasi City, Ghats, Hotels & Outstation",
      distanceNote: "Approx. 22–26 km to central Varanasi depending on drop area",
      travelTimeNote: "Typically 45–60 minutes depending on city traffic",
    },
    highlights: [
      "Pickup and drop at Lal Bahadur Shastri International Airport (Babatpur)",
      "Direct transfers to Kashi Vishwanath area, Assi Ghat, Cantt, and Sarnath",
      "Direct airport-to-Ayodhya and airport-to-Prayagraj outstation cabs",
    ],
    contentSections: [
      {
        heading: "Smooth Varanasi Airport Transfers",
        body: "Coordinate your flight arrival or departure time with Challa Brother Tour & Travels for timely pickup at Babatpur Airport. We arrange Sedans, SUVs, MUVs, and Tempo Travellers for individual travellers and groups.",
      },
    ],
    faqs: [
      {
        question: "Can I book a taxi from Varanasi Airport to my hotel or ghats?",
        answer:
          "Yes, you can pre-book a Varanasi Airport taxi pickup to hotels, Cantt, Assi Ghat, Godowlia access points, or Sarnath by calling +91 79912 73003.",
      },
    ],
    internalLinks: [
      { label: "Varanasi Local Sightseeing Taxi", to: "/varanasi-local-sightseeing" },
      { label: "Taxi Service in Varanasi", to: "/taxi-service-in-varanasi" },
    ],
    seo: {
      title: "Varanasi Airport Taxi Service | Babatpur VNS Pickup & Drop",
      description:
        "Book Varanasi Airport (VNS) taxi service for pickups and drops across Varanasi, ghats, and outstation routes. Call Challa Brothers at +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/varanasi-airport-taxi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "varanasi-local-sightseeing",
    pageType: "SERVICE",
    title: "Varanasi Local Sightseeing Taxi",
    h1: "Varanasi Local Sightseeing Taxi & Kashi Darshan Cab",
    subtitle:
      "Explore Kashi Vishwanath Temple, Dashashwamedh Ghat, Assi Ghat, Sarnath, BHU, and Ramnagar Fort with local Varanasi taxi service.",
    heroImage:
      "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Varanasi local sightseeing taxi tour covering ghats and temples",
    targetKeywords: ["Varanasi local sightseeing taxi", "Kashi darshan cab"],
    vehicleCategories: ["Hatchback", "Sedan", "SUV", "MUV", "Tempo Traveller"],
    highlights: [
      "Kashi Vishwanath Corridor & evening Ganga Aarti drop/pickup",
      "Sarnath Buddhist circuit & museum sightseeing",
      "Sankat Mochan, Durga Kund, Tulsi Manas Mandir & BHU Vishwanath Temple",
      "Ramnagar Fort & nearby heritage points",
    ],
    contentSections: [
      {
        heading: "Plan Your Varanasi Sightseeing Itinerary",
        body: "Navigating Varanasi's temple zones and ghat access roads is much easier with a local driver who understands parking zones and timing for morning Subah-e-Banaras and evening Ganga Aarti.",
      },
    ],
    faqs: [
      {
        question: "Do you provide local sightseeing taxi services in Varanasi?",
        answer:
          "Yes, Challa Brother Tour & Travels provides local sightseeing taxi services covering Kashi Vishwanath, Sarnath, Sankat Mochan, BHU, Assi Ghat, and Ramnagar Fort.",
      },
    ],
    internalLinks: [
      { label: "Explore Varanasi Destination Guide", to: "/destinations/varanasi" },
      { label: "Varanasi Tour Packages", to: "/tours" },
    ],
    seo: {
      title: "Varanasi Local Sightseeing Taxi | Kashi & Sarnath Cab",
      description:
        "Book Varanasi local sightseeing taxi for Kashi Vishwanath, Ganga Aarti, Sarnath, and BHU with Challa Brother Tour & Travels. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/varanasi-local-sightseeing`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "varanasi-to-ayodhya-taxi",
    pageType: "SERVICE",
    title: "Varanasi to Ayodhya Taxi",
    h1: "Varanasi to Ayodhya Taxi & Ram Mandir Darshan Cab",
    subtitle:
      "Book one-way or round-trip Varanasi to Ayodhya cabs and pilgrimage tour packages with experienced highway drivers.",
    heroImage:
      "https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Varanasi to Ayodhya taxi service for pilgrimage road trip",
    targetKeywords: ["Varanasi to Ayodhya taxi", "Varanasi to Ayodhya tour"],
    vehicleCategories: ["Sedan", "SUV", "MUV", "Tempo Traveller", "Mini Bus"],
    routeInfo: {
      origin: "Varanasi, Uttar Pradesh",
      destination: "Ayodhya, Uttar Pradesh",
      distanceNote: "Approx. 200–220 km via Purvanchal / Sultanpur highway corridor",
      travelTimeNote: "Typically 4 to 5 hours depending on traffic and route",
    },
    highlights: [
      "Same-day return or multi-day Varanasi to Ayodhya taxi",
      "Shri Ram Janmabhoomi, Hanuman Garhi, Kanak Bhawan & Saryu Ghat visits",
      "Combine Ayodhya with Prayagraj Triveni Sangam on request",
    ],
    contentSections: [
      {
        heading: "Comfortable Road Travel from Varanasi to Ayodhya",
        body: "Challa Brother Tour & Travels arranges well-maintained Sedans, SUVs, MUVs, and Tempo Travellers for families and pilgrim groups travelling from Varanasi to Ayodhya.",
      },
    ],
    faqs: [
      {
        question: "Do you offer tours from Varanasi to Ayodhya?",
        answer:
          "Yes, we offer both dedicated Varanasi to Ayodhya taxi bookings (one-way or round-trip) and combined Varanasi–Ayodhya–Prayagraj tour packages.",
      },
    ],
    internalLinks: [
      { label: "Ayodhya Destination Guide", to: "/destinations/ayodhya" },
      { label: "Varanasi to Prayagraj Taxi", to: "/varanasi-to-prayagraj-taxi" },
    ],
    seo: {
      title: "Varanasi to Ayodhya Taxi | Challa Brothers Tour & Travels",
      description:
        "Book Varanasi to Ayodhya taxi and pilgrimage tour cabs for Ram Mandir darshan with Challa Brother Tour & Travels. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/varanasi-to-ayodhya-taxi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "varanasi-to-prayagraj-taxi",
    pageType: "SERVICE",
    title: "Varanasi to Prayagraj Taxi",
    h1: "Varanasi to Prayagraj Taxi for Triveni Sangam & Outstation Trips",
    subtitle:
      "Convenient Varanasi to Prayagraj cab service for Triveni Sangam snan, Anand Bhawan, Bade Hanuman Mandir, and railway/airport drops.",
    heroImage:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Varanasi to Prayagraj taxi for Triveni Sangam travel",
    targetKeywords: ["Varanasi to Prayagraj taxi", "Varanasi to Allahabad cab"],
    vehicleCategories: ["Hatchback", "Sedan", "SUV", "MUV", "Tempo Traveller"],
    routeInfo: {
      origin: "Varanasi, Uttar Pradesh",
      destination: "Prayagraj, Uttar Pradesh",
      distanceNote: "Approx. 120–130 km via NH-19",
      travelTimeNote: "Typically 2.5 to 3.5 hours",
    },
    highlights: [
      "Same-day round trip from Varanasi to Triveni Sangam, Prayagraj",
      "One-way drop to Prayagraj city, railway station, or airport",
      "Combine with Vindhyachal Dham or Ayodhya on multi-day trips",
    ],
    contentSections: [
      {
        heading: "Direct NH-19 Travel Between Varanasi and Prayagraj",
        body: "Enjoy a smooth 2.5–3.5 hour drive from Varanasi to Prayagraj for holy Sangam visits, family functions, or corporate travel with Challa Brother Tour & Travels.",
      },
    ],
    faqs: [
      {
        question: "Can I do a same-day round trip from Varanasi to Prayagraj?",
        answer:
          "Yes, a same-day round trip from Varanasi to Prayagraj is a popular option, giving you time for Triveni Sangam, Bade Hanuman Ji, and Anand Bhawan.",
      },
    ],
    internalLinks: [
      { label: "Prayagraj Destination Guide", to: "/destinations/prayagraj" },
      { label: "Varanasi to Ayodhya Taxi", to: "/varanasi-to-ayodhya-taxi" },
    ],
    seo: {
      title: "Varanasi to Prayagraj Taxi | Sangam Day Trip & Cab Booking",
      description:
        "Book Varanasi to Prayagraj taxi for Triveni Sangam, same-day return, or one-way drop with Challa Brother Tour & Travels. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/varanasi-to-prayagraj-taxi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "varanasi-to-bodh-gaya-tour",
    pageType: "SERVICE",
    title: "Varanasi to Bodh Gaya Tour & Taxi",
    h1: "Varanasi to Bodh Gaya Tour & Outstation Taxi Service",
    subtitle:
      "Plan your Buddhist circuit and Pind Daan pilgrimage from Varanasi to Bodh Gaya & Gaya with comfortable cabs and tour packages.",
    heroImage:
      "https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Varanasi to Bodh Gaya tour and taxi service for Buddhist circuit",
    targetKeywords: ["Varanasi to Bodh Gaya taxi", "Varanasi to Bodh Gaya tour"],
    vehicleCategories: ["Sedan", "SUV", "MUV", "Tempo Traveller", "Mini Bus"],
    routeInfo: {
      origin: "Varanasi, Uttar Pradesh",
      destination: "Bodh Gaya & Gaya, Bihar",
      distanceNote: "Approx. 250–265 km via NH-19",
      travelTimeNote: "Typically 5 to 6 hours",
    },
    highlights: [
      "Mahabodhi Temple, Bodhi Tree, and international monasteries in Bodh Gaya",
      "Vishnupad Temple & Falgu River visits in Gaya",
      "Optional extensions to Rajgir and Nalanda",
    ],
    contentSections: [
      {
        heading: "Varanasi–Sarnath–Bodh Gaya Circuit Travel",
        body: "Challa Brother Tour & Travels offers dedicated outstation cabs and curated tour packages connecting Varanasi and Sarnath with Bodh Gaya and Gaya.",
      },
    ],
    faqs: [
      {
        question: "Do you provide Varanasi to Bodh Gaya and Gaya round-trip taxis?",
        answer:
          "Yes, we provide one-way, round-trip, and multi-day Varanasi to Bodh Gaya and Gaya taxi services and tour packages.",
      },
    ],
    internalLinks: [
      { label: "Bodh Gaya Destination Guide", to: "/destinations/bodh-gaya" },
      { label: "Browse Tour Packages", to: "/tours" },
    ],
    seo: {
      title: "Varanasi to Bodh Gaya Tour & Taxi | Challa Brothers",
      description:
        "Book Varanasi to Bodh Gaya taxi and Buddhist circuit tour packages with Challa Brother Tour & Travels. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/varanasi-to-bodh-gaya-tour`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "tempo-traveller-bus-rental-varanasi",
    pageType: "SERVICE",
    title: "Tempo Traveller and Bus Rental in Varanasi",
    h1: "Tempo Traveller & Bus Rental in Varanasi for Group Travel",
    subtitle:
      "Spacious Tempo Travellers, Mini Buses, and Buses in Varanasi for family pilgrimages, wedding guests, corporate groups, and outstation tours.",
    heroImage:
      "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Tempo traveller and bus rental in Varanasi for group tours",
    targetKeywords: ["Tempo traveller in Varanasi", "Bus rental in Varanasi"],
    vehicleCategories: ["Tempo Traveller", "Mini Bus", "Bus"],
    highlights: [
      "Group transport for local Varanasi sightseeing and airport transfers",
      "Outstation group trips to Ayodhya, Prayagraj, Bodh Gaya, and Chitrakoot",
      "Suitable for pilgrimage yatras, weddings, and school/college tours",
    ],
    contentSections: [
      {
        heading: "Group Transport Solutions in Varanasi",
        body: "Travelling together keeps group pilgrimages and family events stress-free. Challa Brother Tour & Travels arranges Tempo Travellers, Mini Buses, and full-size Buses based on your group size and itinerary.",
      },
    ],
    faqs: [
      {
        question: "Can I book a tempo traveller in Varanasi?",
        answer:
          "Yes, you can book Tempo Travellers, Mini Buses, and Buses in Varanasi for local sightseeing, weddings, and outstation tours by calling +91 79912 73003.",
      },
    ],
    internalLinks: [
      { label: "Browse Fleet & Vehicles", to: "/vehicles" },
      { label: "Outstation Taxi from Varanasi", to: "/outstation-taxi-varanasi" },
    ],
    seo: {
      title: "Tempo Traveller & Bus Rental in Varanasi | Challa Brothers",
      description:
        "Hire Tempo Travellers, Mini Buses, and Buses in Varanasi for group tours, weddings, and pilgrimage trips. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/tempo-traveller-bus-rental-varanasi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "outstation-taxi-varanasi",
    pageType: "SERVICE",
    title: "Outstation Taxi Service from Varanasi",
    h1: "Outstation Taxi Service from Varanasi & Pilgrimage Tour Packages",
    subtitle:
      "Book outstation cabs from Varanasi to Ayodhya, Prayagraj, Bodh Gaya, Vindhyachal, Lucknow, and nearby regional destinations.",
    heroImage:
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1400&q=80",
    heroImageAlt: "Outstation taxi service from Varanasi for highway and pilgrimage tours",
    targetKeywords: [
      "Outstation taxi from Varanasi",
      "Varanasi pilgrimage tour packages",
    ],
    vehicleCategories: ["Sedan", "SUV", "MUV", "Tempo Traveller", "Mini Bus", "Bus"],
    highlights: [
      "One-way drops and round-trip outstation packages from Varanasi",
      "Varanasi–Ayodhya–Prayagraj–Bodh Gaya multi-city pilgrimage circuits",
      "Choice of Sedans, SUVs, MUVs, Tempo Travellers, and Buses",
    ],
    contentSections: [
      {
        heading: "Intercity & Pilgrimage Travel from Varanasi",
        body: "Challa Brother Tour & Travels provides outstation taxi services from Varanasi across Uttar Pradesh and Bihar. Share your route, travel dates, and group size to plan your trip.",
      },
    ],
    faqs: [
      {
        question: "Do you provide outstation taxi services from Varanasi?",
        answer:
          "Yes, we provide outstation taxi services from Varanasi to Ayodhya, Prayagraj, Bodh Gaya, Gaya, Vindhyachal, Lucknow, and other regional destinations.",
      },
    ],
    internalLinks: [
      { label: "Varanasi to Ayodhya Taxi", to: "/varanasi-to-ayodhya-taxi" },
      { label: "Varanasi to Prayagraj Taxi", to: "/varanasi-to-prayagraj-taxi" },
      { label: "Varanasi to Bodh Gaya Tour", to: "/varanasi-to-bodh-gaya-tour" },
    ],
    seo: {
      title: "Outstation Taxi Service from Varanasi | Challa Brothers",
      description:
        "Book outstation taxi from Varanasi to Ayodhya, Prayagraj, Bodh Gaya, and pilgrimage circuits with Challa Brother Tour & Travels. Call +91 79912 73003.",
      canonicalUrl: `${DOMAIN}/outstation-taxi-varanasi`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "about-us",
    pageType: "ABOUT",
    title: "About Challa Brother Tour & Travels",
    h1: "About Challa Brother Tour & Travels — Varanasi",
    subtitle:
      "Your local travel and transport partner in Varanasi, Uttar Pradesh for taxi booking, sightseeing, outstation cabs, and tour packages.",
    contentSections: [
      {
        heading: "Who We Are",
        body: "Challa Brother Tour & Travels is a Varanasi-based travel company offering travel and transport services, taxi booking, local sightseeing, outstation travel, vehicle rental, and tour packages.",
      },
      {
        heading: "What We Provide",
        body: "From Varanasi Airport transfers and local Kashi darshan cabs to multi-day outstation trips to Ayodhya, Prayagraj, and Bodh Gaya, we assist individual travellers, families, and groups with dependable transport and tour coordination.",
      },
    ],
    seo: {
      title: "About Us | Challa Brother Tour & Travels Varanasi",
      description:
        "Learn about Challa Brother Tour & Travels in Varanasi, Uttar Pradesh — taxi booking, local sightseeing, outstation cabs, vehicle rental, and tour packages.",
      canonicalUrl: `${DOMAIN}/about-us`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "contact-us",
    pageType: "CONTACT",
    title: "Contact Challa Brother Tour & Travels",
    h1: "Contact Us — Varanasi Taxi & Tour Enquiries",
    subtitle:
      "Reach Challa Brother Tour & Travels by phone, WhatsApp, email, or our online enquiry form for taxi and tour package bookings.",
    contentSections: [
      {
        heading: "Direct Contact Details",
        body: "Phone & WhatsApp: +91 79912 73003 | Email: challabrotherstourandtravel@gmail.com | Location: Varanasi, Uttar Pradesh, India.",
      },
    ],
    seo: {
      title: "Contact Us | Challa Brother Tour & Travels Varanasi",
      description:
        "Contact Challa Brother Tour & Travels in Varanasi at +91 79912 73003 or challabrotherstourandtravel@gmail.com for taxi, tempo traveller, and tour enquiries.",
      canonicalUrl: `${DOMAIN}/contact-us`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "privacy-policy",
    pageType: "POLICY",
    title: "Privacy Policy",
    h1: "Privacy Policy — Challa Brother Tour & Travels",
    subtitle: "How we handle enquiry, booking, and contact information.",
    contentSections: [
      {
        heading: "Information We Collect",
        body: "When you submit a booking or enquiry form on challabrotherstourtravels.com, we collect your name, phone number, email address, and travel itinerary details solely to respond to your request and coordinate travel services.",
      },
      {
        heading: "Data Usage & Contact",
        body: "We do not sell personal customer information. For privacy questions or data removal requests, email challabrotherstourandtravel@gmail.com or call +91 79912 73003.",
      },
    ],
    seo: {
      title: "Privacy Policy | Challa Brother Tour & Travels",
      description:
        "Privacy Policy for Challa Brother Tour & Travels, Varanasi regarding booking, enquiry, and customer contact data.",
      canonicalUrl: `${DOMAIN}/privacy-policy`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "terms-and-conditions",
    pageType: "POLICY",
    title: "Terms and Conditions",
    h1: "Terms & Conditions — Challa Brother Tour & Travels",
    subtitle: "Booking, travel, and service terms for vehicle rentals and tour packages.",
    contentSections: [
      {
        heading: "Booking & Confirmation",
        body: "All taxi, vehicle rental, and tour package bookings are confirmed based on itinerary details, vehicle availability, and agreed fare terms shared at the time of booking.",
      },
      {
        heading: "Travel Guidelines",
        body: "Toll, parking, state entry taxes, and night driver allowances apply as specified in your trip quote. Passengers are requested to carry valid government photo identification during travel.",
      },
    ],
    seo: {
      title: "Terms & Conditions | Challa Brother Tour & Travels",
      description:
        "Read the service terms and conditions for taxi bookings, vehicle rentals, and tour packages with Challa Brother Tour & Travels.",
      canonicalUrl: `${DOMAIN}/terms-and-conditions`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
  {
    slug: "cancellation-refund-policy",
    pageType: "POLICY",
    title: "Cancellation & Refund Policy",
    h1: "Cancellation & Refund Policy — Challa Brother Tour & Travels",
    subtitle: "Guidelines for booking modifications, cancellations, and eligible refunds.",
    contentSections: [
      {
        heading: "Cancellation Requests",
        body: "To modify or cancel a confirmed taxi or tour booking, please contact our team at +91 79912 73003 or challabrotherstourandtravel@gmail.com as early as possible with your booking reference.",
      },
      {
        heading: "Refund Processing",
        body: "Applicable cancellation charges depend on notice period and third-party hotel or transport commitments. Approved refunds are processed back to the original payment method.",
      },
    ],
    seo: {
      title: "Cancellation & Refund Policy | Challa Brother Tour & Travels",
      description:
        "View the cancellation and refund policy for taxi bookings and tour packages with Challa Brother Tour & Travels, Varanasi.",
      canonicalUrl: `${DOMAIN}/cancellation-refund-policy`,
    },
    status: "PUBLISHED",
    publishedAt: new Date(),
  },
];

const DEFAULT_DESTINATIONS = [
  {
    name: "Varanasi",
    slug: "varanasi",
    country: "India",
    state: "Uttar Pradesh",
    city: "Varanasi",
    destinationType: "PILGRIMAGE",
    shortDescription:
      "One of the world's oldest living cities, renowned for Kashi Vishwanath Temple, sacred Ganga ghats, and Sarnath.",
    description:
      "Varanasi (Kashi) is the spiritual heart of Uttar Pradesh. Visitors experience morning boat rides along the ghats, darshan at Shri Kashi Vishwanath Temple, evening Ganga Aarti at Dashashwamedh Ghat, and heritage excursions to Sarnath and Ramnagar Fort.",
    mainImage:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=80",
    popularAttractions: [
      "Shri Kashi Vishwanath Temple",
      "Dashashwamedh Ghat & Ganga Aarti",
      "Assi Ghat",
      "Sarnath Buddhist Circuit",
      "Banaras Hindu University (BHU)",
      "Ramnagar Fort",
    ],
    bestTimeToVisit: "October to March",
    recommendedDuration: "2 to 3 Days",
    localTravelInfo:
      "Local sightseeing taxis, airport cabs from Babatpur (VNS), and Tempo Travellers are available through Challa Brother Tour & Travels.",
    seo: {
      title: "Varanasi Travel Guide, Sightseeing & Taxi Services",
      description:
        "Plan your Varanasi trip with local sightseeing cabs, airport transfers, and ghat darshan support from Challa Brother Tour & Travels.",
      keywords: ["Varanasi tour and travels", "Varanasi local sightseeing taxi"],
    },
    isActive: true,
    isFeatured: true,
  },
  {
    name: "Ayodhya",
    slug: "ayodhya",
    country: "India",
    state: "Uttar Pradesh",
    city: "Ayodhya",
    destinationType: "PILGRIMAGE",
    shortDescription:
      "Sacred pilgrimage city along the Saryu River, home to Shri Ram Janmabhoomi Mandir and Hanuman Garhi.",
    description:
      "Ayodhya is a major pilgrimage destination located approximately 200–220 km from Varanasi. Travellers visit Shri Ram Janmabhoomi Temple, Hanuman Garhi, Kanak Bhawan, and Ram Ki Paidi along the Saryu River.",
    mainImage:
      "https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1400&q=80",
    popularAttractions: [
      "Shri Ram Janmabhoomi Mandir",
      "Hanuman Garhi",
      "Kanak Bhawan",
      "Ram Ki Paidi & Saryu Ghat",
    ],
    bestTimeToVisit: "October to March",
    recommendedDuration: "1 to 2 Days",
    localTravelInfo:
      "Dedicated Varanasi to Ayodhya one-way and round-trip taxis and group Tempo Travellers available.",
    seo: {
      title: "Ayodhya Pilgrimage Guide & Varanasi to Ayodhya Taxi",
      description:
        "Visit Shri Ram Janmabhoomi and Ayodhya temples with reliable outstation taxis and tour packages from Varanasi.",
      keywords: ["Varanasi to Ayodhya taxi", "Ayodhya tour from Varanasi"],
    },
    isActive: true,
    isFeatured: true,
  },
  {
    name: "Prayagraj",
    slug: "prayagraj",
    country: "India",
    state: "Uttar Pradesh",
    city: "Prayagraj",
    destinationType: "PILGRIMAGE",
    shortDescription:
      "Historic city of the sacred Triveni Sangam where the Ganga, Yamuna, and mythical Saraswati meet.",
    description:
      "Located about 120–130 km from Varanasi via NH-19, Prayagraj is famous for Triveni Sangam, Bade Hanuman Ji Temple, Akshayavat, and Anand Bhawan.",
    mainImage:
      "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1400&q=80",
    popularAttractions: [
      "Triveni Sangam",
      "Bade Hanuman Mandir",
      "Anand Bhawan",
      "Prayagraj Fort",
    ],
    bestTimeToVisit: "October to March",
    recommendedDuration: "1 Day",
    localTravelInfo:
      "Same-day round-trip and one-way taxis from Varanasi to Prayagraj available daily.",
    seo: {
      title: "Prayagraj Sangam Travel Guide & Varanasi to Prayagraj Cab",
      description:
        "Book Varanasi to Prayagraj taxi for Triveni Sangam snan and city sightseeing with Challa Brother Tour & Travels.",
      keywords: ["Varanasi to Prayagraj taxi", "Prayagraj Sangam tour"],
    },
    isActive: true,
    isFeatured: true,
  },
  {
    name: "Bodh Gaya",
    slug: "bodh-gaya",
    country: "India",
    state: "Bihar",
    city: "Bodh Gaya",
    destinationType: "PILGRIMAGE",
    shortDescription:
      "UNESCO World Heritage Buddhist pilgrimage centre where Gautama Buddha attained enlightenment.",
    description:
      "Bodh Gaya and nearby Gaya in Bihar are key spiritual destinations connected by road to Varanasi. Visitors explore Mahabodhi Temple, the sacred Bodhi Tree, international monasteries, and Vishnupad Temple in Gaya.",
    mainImage:
      "https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=1400&q=80",
    popularAttractions: [
      "Mahabodhi Temple",
      "Sacred Bodhi Tree",
      "Great Buddha Statue",
      "Vishnupad Temple (Gaya)",
    ],
    bestTimeToVisit: "October to March",
    recommendedDuration: "1 to 2 Days",
    localTravelInfo:
      "Outstation cabs and Buddhist circuit packages from Varanasi to Bodh Gaya & Gaya.",
    seo: {
      title: "Bodh Gaya Travel Guide & Varanasi to Bodh Gaya Tour",
      description:
        "Explore Mahabodhi Temple and Gaya with Varanasi to Bodh Gaya outstation taxi and tour packages.",
      keywords: ["Varanasi to Bodh Gaya taxi", "Varanasi to Bodh Gaya tour"],
    },
    isActive: true,
    isFeatured: true,
  },
];

const DEFAULT_FAQS = [
  {
    question: "How can I book a taxi in Varanasi?",
    answer:
      "You can book a taxi in Varanasi with Challa Brother Tour & Travels by calling +91 79912 73003, messaging on WhatsApp, or submitting the booking enquiry form on our website.",
    category: "TAXI",
    pageSlug: "home",
    displayOrder: 1,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "Do you provide local sightseeing taxi services?",
    answer:
      "Yes, we provide half-day and full-day Varanasi local sightseeing taxi services covering Kashi Vishwanath Temple, Dashashwamedh Ghat, Assi Ghat, Sarnath, BHU, and Ramnagar Fort.",
    category: "TAXI",
    pageSlug: "home",
    displayOrder: 2,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "Can I book a taxi from Varanasi Airport?",
    answer:
      "Yes, we provide pickup and drop taxi services at Lal Bahadur Shastri International Airport (Babatpur, Varanasi) to city hotels, ghats, railway stations, and outstation destinations.",
    category: "AIRPORT",
    pageSlug: "home",
    displayOrder: 3,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "Do you provide outstation taxi services?",
    answer:
      "Yes, Challa Brother Tour & Travels offers one-way and round-trip outstation taxi services from Varanasi to Ayodhya, Prayagraj, Bodh Gaya, Gaya, Vindhyachal, and regional cities.",
    category: "OUTSTATION",
    pageSlug: "home",
    displayOrder: 4,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "Can I book a tempo traveller in Varanasi?",
    answer:
      "Yes, we offer Tempo Travellers, Mini Buses, and Buses in Varanasi for family pilgrimages, wedding guests, and group tours.",
    category: "TEMPO_TRAVELLER",
    pageSlug: "home",
    displayOrder: 5,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "Do you offer tours from Varanasi to Ayodhya?",
    answer:
      "Yes, we offer dedicated Varanasi to Ayodhya taxi trips as well as multi-city pilgrimage tour packages covering Varanasi, Ayodhya, Prayagraj, and Bodh Gaya.",
    category: "TOUR_PACKAGE",
    pageSlug: "home",
    displayOrder: 6,
    isPublished: true,
    includeInSchema: true,
  },
  {
    question: "How can I enquire about tour packages?",
    answer:
      "You can enquire about tour packages directly on our website tour pages, via our Contact page, by emailing challabrotherstourandtravel@gmail.com, or by calling/WhatsApping +91 79912 73003.",
    category: "TOUR_PACKAGE",
    pageSlug: "home",
    displayOrder: 7,
    isPublished: true,
    includeInSchema: true,
  },
];

let seededPromise = null;

export async function ensureCmsSeeded() {
  if (seededPromise) return seededPromise;
  seededPromise = (async () => {
    const existingSettings = await SiteSettings.findOne({ key: "MAIN" });
    if (!existingSettings) {
      await SiteSettings.create({ key: "MAIN" });
    }

    for (const page of DEFAULT_CMS_PAGES) {
      await CmsPage.updateOne(
        { slug: page.slug },
        { $setOnInsert: page },
        { upsert: true }
      );
    }

    const existingFaqCount = await FaqItem.countDocuments();
    if (existingFaqCount === 0) {
      await FaqItem.insertMany(DEFAULT_FAQS);
    }

    const existingDestCount = await Destination.countDocuments();
    if (existingDestCount === 0) {
      const anyAdmin = await User.findOne({ userType: "ADMIN" }).select("_id").lean();
      if (anyAdmin) {
        await Destination.insertMany(
          DEFAULT_DESTINATIONS.map((d) => ({ ...d, createdBy: anyAdmin._id }))
        );
      }
    }
  })().catch((err) => {
    seededPromise = null;
    console.error("CMS seed warning:", err.message);
  });
  return seededPromise;
}
