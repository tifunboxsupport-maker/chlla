import { VehicleCategory } from "../models/index.js";

const INITIAL_CATEGORIES = [
  { name: "Hatchback", slug: "hatchback", vehicleType: "CAR", passengerCapacityRange: { min: 1, max: 4 }, luggageCapacity: 2, defaultFeatures: ["AC", "Music System"], displayOrder: 1 },
  { name: "Sedan", slug: "sedan", vehicleType: "CAR", passengerCapacityRange: { min: 1, max: 4 }, luggageCapacity: 3, defaultFeatures: ["AC", "Music System", "USB Charging"], displayOrder: 2 },
  { name: "SUV", slug: "suv", vehicleType: "SUV", passengerCapacityRange: { min: 1, max: 7 }, luggageCapacity: 4, defaultFeatures: ["AC", "Music System", "USB Charging"], displayOrder: 3 },
  { name: "MUV", slug: "muv", vehicleType: "SUV", passengerCapacityRange: { min: 1, max: 7 }, luggageCapacity: 4, defaultFeatures: ["AC", "Rear AC Vents"], displayOrder: 4 },
  { name: "Luxury Car", slug: "luxury-car", vehicleType: "LUXURY", passengerCapacityRange: { min: 1, max: 4 }, luggageCapacity: 3, defaultFeatures: ["AC", "Leather Seats", "Wi-Fi", "Bottled Water"], displayOrder: 5 },
  { name: "Premium Car", slug: "premium-car", vehicleType: "LUXURY", passengerCapacityRange: { min: 1, max: 4 }, luggageCapacity: 3, defaultFeatures: ["AC", "Leather Seats", "USB Charging"], displayOrder: 6 },
  { name: "Electric Car", slug: "electric-car", vehicleType: "CAR", passengerCapacityRange: { min: 1, max: 5 }, luggageCapacity: 3, defaultFeatures: ["AC", "Fast Charging", "Zero Emission"], displayOrder: 7 },
  { name: "Tempo Traveller", slug: "tempo-traveller", vehicleType: "VAN_TEMPO", passengerCapacityRange: { min: 8, max: 20 }, luggageCapacity: 12, defaultFeatures: ["AC", "Pushback Seats", "Music System"], displayOrder: 8 },
  { name: "Mini Bus", slug: "mini-bus", vehicleType: "BUS", passengerCapacityRange: { min: 15, max: 28 }, luggageCapacity: 20, defaultFeatures: ["AC", "Overhead Luggage Rack"], displayOrder: 9 },
  { name: "Standard Bus", slug: "standard-bus", vehicleType: "BUS", passengerCapacityRange: { min: 30, max: 50 }, luggageCapacity: 35, defaultFeatures: ["AC", "PA System"], displayOrder: 10 },
  { name: "Luxury Bus", slug: "luxury-bus", vehicleType: "BUS", passengerCapacityRange: { min: 30, max: 45 }, luggageCapacity: 40, defaultFeatures: ["AC", "Recliner Seats", "Wi-Fi", "Charging Ports"], displayOrder: 11 },
  { name: "Coach", slug: "coach", vehicleType: "COACH", passengerCapacityRange: { min: 35, max: 55 }, luggageCapacity: 50, defaultFeatures: ["AC", "Recliner Seats", "Underfloor Luggage"], displayOrder: 12 },
  { name: "Bike", slug: "bike", vehicleType: "BIKE", passengerCapacityRange: { min: 1, max: 2 }, luggageCapacity: 0, defaultFeatures: ["Helmet"], displayOrder: 13 },
  { name: "Other", slug: "other", vehicleType: "OTHER", passengerCapacityRange: { min: 1, max: 10 }, luggageCapacity: 2, defaultFeatures: [], displayOrder: 14 },
];

export const seedVehicleCategories = async () => {
  for (const cat of INITIAL_CATEGORIES) {
    await VehicleCategory.updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
};
