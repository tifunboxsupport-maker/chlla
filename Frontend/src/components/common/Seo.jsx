import { useEffect } from "react";
import { BUSINESS_INFO } from "../../constants/business";

const SITE_NAME = import.meta.env.VITE_APP_NAME || BUSINESS_INFO.brandName;
const SITE_URL = import.meta.env.VITE_SITE_URL || BUSINESS_INFO.websiteUrl;

function upsertMeta(attrName, attrValue, content) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export default function Seo({
  title,
  fullTitle,
  description,
  canonicalPath = "/",
  canonicalUrl,
  ogImage,
  noIndex = false,
}) {
  useEffect(() => {
    const computedTitle =
      fullTitle || (title ? `${title} | ${SITE_NAME}` : SITE_NAME);
    document.title = computedTitle;

    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
      upsertMeta("name", "twitter:description", description);
    }

    upsertMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");
    upsertMeta("property", "og:title", computedTitle);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", computedTitle);

    const canonicalHref =
      canonicalUrl ||
      `${SITE_URL.replace(/\/$/, "")}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`;
    upsertMeta("property", "og:url", canonicalHref);

    if (ogImage) {
      upsertMeta("property", "og:image", ogImage);
      upsertMeta("name", "twitter:image", ogImage);
    }

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", canonicalHref);
  }, [title, fullTitle, description, canonicalPath, canonicalUrl, ogImage, noIndex]);

  return null;
}
