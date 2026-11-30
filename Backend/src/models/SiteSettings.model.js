import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "MAIN" },
    businessProfile: {
      businessName: {
        type: String,
        trim: true,
        default: "Challa Brother Tour & Travels",
      },
      phone: { type: String, trim: true, default: "+91 79912 73003" },
      whatsappNumber: { type: String, trim: true, default: "917991273003" },
      email: {
        type: String,
        trim: true,
        default: "challabrotherstourandtravel@gmail.com",
      },
      websiteUrl: {
        type: String,
        trim: true,
        default: "https://challabrotherstourtravels.com",
      },
      location: {
        type: String,
        trim: true,
        default: "Varanasi, Uttar Pradesh, India",
      },
      address: { type: String, trim: true, default: "" },
      openingHours: { type: String, trim: true, default: "" },
      geoCoordinates: {
        lat: { type: String, trim: true, default: "" },
        lng: { type: String, trim: true, default: "" },
      },
      primaryCategory: {
        type: String,
        trim: true,
        default: "Travel Agent / Travel Company",
      },
      secondaryCategories: {
        type: [{ type: String, trim: true }],
        default: ["Taxi Service", "Tour Operator", "Car Rental Agency"],
      },
      serviceAreas: {
        type: [{ type: String, trim: true }],
        default: ["Varanasi", "Ayodhya", "Prayagraj", "Bodh Gaya", "Uttar Pradesh"],
      },
      description: {
        type: String,
        trim: true,
        default:
          "Travel and transport services, taxi booking, local sightseeing, outstation travel, vehicle rental and tour packages.",
      },
      logoUrl: {
        type: String,
        trim: true,
        default: "https://challabrotherstourtravels.com/images/logo.jpg",
      },
      socialProfiles: { type: [{ type: String, trim: true }], default: [] },
      gbpChecklist: {
        type: [
          {
            item: { type: String, trim: true, required: true },
            completed: { type: Boolean, default: false },
          },
        ],
        default: [
          { item: "Verify exact business name: Challa Brother Tour & Travels", completed: true },
          { item: "Add primary phone +91 79912 73003 and website URL", completed: true },
          { item: "Upload real office, fleet & Varanasi tour photos (avoid stock)", completed: false },
          { item: "Confirm street address & pin location on Google Maps", completed: false },
          { item: "Confirm opening hours in Google Business Profile", completed: false },
        ],
      },
      gbpPosts: {
        type: [
          {
            title: { type: String, trim: true, required: true },
            summary: { type: String, trim: true, required: true },
            ctaType: { type: String, trim: true, default: "CALL" },
            createdAt: { type: Date, default: Date.now },
          },
        ],
        default: [],
      },
      reviewResponseDrafts: {
        type: [
          {
            label: { type: String, trim: true, required: true },
            text: { type: String, trim: true, required: true },
          },
        ],
        default: [
          {
            label: "5-Star Appreciation",
            text: "Thank you for choosing Challa Brother Tour & Travels in Varanasi. We appreciate your feedback and look forward to serving you again.",
          },
          {
            label: "Constructive Feedback",
            text: "Thank you for sharing your experience with Challa Brother Tour & Travels. Please reach us at +91 79912 73003 so we can assist you directly.",
          },
        ],
      },
    },
    searchConsole: {
      preferredDomain: {
        type: String,
        trim: true,
        default: "https://challabrotherstourtravels.com",
      },
      verificationMethod: {
        type: String,
        enum: ["HTML_TAG", "HTML_FILE", "DNS"],
        default: "HTML_TAG",
      },
      verificationMetaTag: { type: String, trim: true, default: "" },
      verificationFileName: { type: String, trim: true, default: "" },
      verificationFileContent: { type: String, trim: true, default: "" },
      sitemapUrl: {
        type: String,
        trim: true,
        default: "https://challabrotherstourtravels.com/sitemap.xml",
      },
      ga4MeasurementId: { type: String, trim: true, default: "" },
      gtmContainerId: { type: String, trim: true, default: "" },
      robotsCustomRules: { type: String, trim: true, default: "" },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);
