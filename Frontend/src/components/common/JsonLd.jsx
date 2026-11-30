import { useEffect } from "react";
import { BUSINESS_INFO } from "../../constants/business";

export function JsonLd({ id = "structured-data", data }) {
  useEffect(() => {
    if (!data) return;
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = id;
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
    return () => {
      const existing = document.getElementById(id);
      if (existing) existing.remove();
    };
  }, [id, data]);

  return null;
}

export function buildTravelAgencySchema(profile = {}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: profile.businessName || BUSINESS_INFO.brandName,
    url: profile.websiteUrl || BUSINESS_INFO.websiteUrl,
    telephone: profile.phone || BUSINESS_INFO.phoneDisplay,
    email: profile.email || BUSINESS_INFO.email,
    description: profile.description || BUSINESS_INFO.description,
    areaServed: (profile.serviceAreas && profile.serviceAreas.length
      ? profile.serviceAreas
      : ["Varanasi", "Ayodhya", "Prayagraj", "Bodh Gaya"]
    ).map((area) => ({ "@type": "Place", name: area })),
    address: {
      "@type": "PostalAddress",
      ...(profile.address ? { streetAddress: profile.address } : {}),
      addressLocality: "Varanasi",
      addressRegion: "Uttar Pradesh",
      addressCountry: "IN",
    },
  };

  schema.logo = profile.logoUrl || BUSINESS_INFO.logoUrl;
  if (profile.openingHours) {
    schema.openingHours = profile.openingHours;
  }
  if (profile.geoCoordinates?.lat && profile.geoCoordinates?.lng) {
    schema.geo = {
      "@type": "GeoCoordinates",
      latitude: profile.geoCoordinates.lat,
      longitude: profile.geoCoordinates.lng,
    };
  }
  if (Array.isArray(profile.socialProfiles) && profile.socialProfiles.length > 0) {
    schema.sameAs = profile.socialProfiles;
  }

  return schema;
}

export function buildFaqSchema(faqs = []) {
  const valid = (faqs || []).filter((f) => f.question && f.answer);
  if (valid.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
