import { z } from "zod";

export const locationSchema = z.object({
  address: z.string().trim().max(300).optional(),
  placeName: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  placeId: z.string().trim().max(200).optional(),
});

/**
 * Map / Distance provider abstraction.
 * No external map API (Google Maps / Mapbox) is configured yet.
 * Never invents distances when no provider or explicit estimate is available.
 */
export const distanceProvider = {
  providerName: process.env.MAP_PROVIDER || "unconfigured",

  async resolveDistanceKm({ providedDistanceKm }) {
    if (
      providedDistanceKm !== undefined &&
      providedDistanceKm !== null &&
      Number(providedDistanceKm) > 0
    ) {
      return {
        distanceKm: Number(providedDistanceKm),
        source: "PROVIDED_ESTIMATE",
        provider: this.providerName,
      };
    }

    return {
      distanceKm: null,
      source: "UNAVAILABLE",
      provider: this.providerName,
    };
  },
};
