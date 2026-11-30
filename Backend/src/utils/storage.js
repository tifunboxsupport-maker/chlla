import crypto from "node:crypto";
import path from "node:path";
import { ApiError } from "./ApiError.js";

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
];

const BLOCKED_EXECUTABLE_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".js",
  ".mjs",
  ".cjs",
  ".php",
  ".py",
  ".rb",
  ".html",
  ".htm",
  ".svg",
  ".dll",
  ".msi",
]);

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const sanitizeFilename = (rawName) => {
  const base = path.posix.basename(String(rawName || "file").replace(/\\/g, "/"));
  const ext = path.posix.extname(base).toLowerCase();
  const safeStem = base
    .slice(0, base.length - ext.length)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);
  const rand = crypto.randomBytes(6).toString("hex");
  return `${safeStem || "doc"}-${rand}${ext}`;
};

/**
 * Storage abstraction layer.
 * Validates document references/metadata, blocks path traversal and executable
 * extensions, and provides a clean seam for signed URL generation.
 */
export const storageProvider = {
  providerName: process.env.STORAGE_PROVIDER || "unconfigured",

  validateDocumentMetadata({ fileRef, mimeType, sizeBytes }) {
    if (!fileRef || typeof fileRef !== "string") {
      throw new ApiError(400, "Document fileRef is required");
    }

    if (
      fileRef.includes("..") ||
      fileRef.includes("\0") ||
      fileRef.includes("\\")
    ) {
      throw new ApiError(400, "Invalid document path reference");
    }

    const cleanPath = fileRef.split("?")[0].split("#")[0];
    const ext = path.posix.extname(cleanPath).toLowerCase();
    if (ext && BLOCKED_EXECUTABLE_EXTENSIONS.has(ext)) {
      throw new ApiError(400, `Blocked unsafe file extension: ${ext}`);
    }
    if (ext && !ALLOWED_DOCUMENT_EXTENSIONS.includes(ext)) {
      throw new ApiError(
        400,
        `Unsupported document extension: ${ext}. Allowed: ${ALLOWED_DOCUMENT_EXTENSIONS.join(", ")}`
      );
    }

    if (mimeType && !ALLOWED_DOCUMENT_MIME_TYPES.includes(mimeType)) {
      throw new ApiError(
        400,
        `Unsupported document MIME type: ${mimeType}. Allowed: ${ALLOWED_DOCUMENT_MIME_TYPES.join(", ")}`
      );
    }

    if (sizeBytes !== undefined && sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
      throw new ApiError(400, "Document exceeds maximum allowed size of 10 MB");
    }

    return true;
  },

  isPrivateDocument(fileRef = "") {
    const lower = String(fileRef).toLowerCase();
    return (
      lower.includes("/kyc/") ||
      lower.includes("/driver-docs/") ||
      lower.includes("/business-docs/")
    );
  },

  async getSignedDocumentUrl(fileRef) {
    this.validateDocumentMetadata({ fileRef });
    return {
      url: fileRef,
      provider: this.providerName,
      isSigned: false,
      isPrivate: this.isPrivateDocument(fileRef),
    };
  },
};
