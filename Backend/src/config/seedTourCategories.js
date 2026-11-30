import { TourCategory } from "../models/index.js";

const INITIAL_TOUR_CATEGORIES = [
  { name: "Adventure", slug: "adventure", displayOrder: 1 },
  { name: "Heritage & Culture", slug: "heritage-culture", displayOrder: 2 },
  { name: "Honeymoon", slug: "honeymoon", displayOrder: 3 },
  { name: "Family Holiday", slug: "family-holiday", displayOrder: 4 },
  { name: "Pilgrimage", slug: "pilgrimage", displayOrder: 5 },
  { name: "Wildlife", slug: "wildlife", displayOrder: 6 },
  { name: "Beach & Island", slug: "beach-island", displayOrder: 7 },
  { name: "Luxury", slug: "luxury", displayOrder: 8 },
  { name: "Group Tour", slug: "group-tour", displayOrder: 9 },
];

export const seedTourCategories = async () => {
  for (const cat of INITIAL_TOUR_CATEGORIES) {
    await TourCategory.updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
};
