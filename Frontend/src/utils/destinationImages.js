const LOCAL_DESTINATION_IMAGES = {
  agra: "/images/destinations/agra.jpg",
  ayodhya: "/images/destinations/ayodhya.jpg",
  "bodh-gaya": "/images/destinations/bodh-gaya.jpg",
  bodhgaya: "/images/destinations/bodh-gaya.jpg",
  gaya: "/images/destinations/bodh-gaya.jpg",
  lucknow: "/images/destinations/lucknow.jpg",
  prayagraj: "/images/destinations/prayagraj.jpg",
  allahabad: "/images/destinations/prayagraj.jpg",
  varanasi: "/images/hero-varanasi.jpg",
  kashi: "/images/hero-varanasi.jpg",
  chitrakoot: "/images/destinations/chitrakoot.jpg",
  "deva-sharif": "/images/destinations/deva-sharif.jpg",
  devasharif: "/images/destinations/deva-sharif.jpg",
};

/**
 * Returns a relevant local destination image for known circuits,
 * falling back to `destination.mainImage` or the Varanasi hero image.
 */
export function getDestinationImage(destination) {
  if (!destination) return "/images/hero-varanasi.jpg";
  const slugKey = String(destination.slug || "")
    .trim()
    .toLowerCase();
  const nameKey = String(destination.name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");

  const mapped = LOCAL_DESTINATION_IMAGES[slugKey] || LOCAL_DESTINATION_IMAGES[nameKey];
  const raw = String(destination.mainImage || "").trim();

  // Prefer custom admin-uploaded images, otherwise use the curated local destination photo
  if (raw && !raw.includes("images.unsplash.com")) {
    return raw;
  }
  return mapped || raw || "/images/hero-varanasi.jpg";
}
