import multer from "multer";
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from "../../config/cloudinary.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ALLOWED_FOLDERS = new Set([
  "vehicles",
  "tours",
  "hotels",
  "destinations",
  "banners",
  "profiles",
  "reviews",
  "general",
]);

const ADMIN_ONLY_FOLDERS = new Set([
  "vehicles",
  "tours",
  "hotels",
  "destinations",
  "banners",
]);

export const uploadImageMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new ApiError(400, "Only JPEG, PNG, WebP, and AVIF images are allowed")
      );
    }
    return cb(null, true);
  },
}).single("image");

export const uploadImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, "Image upload service is not configured");
  }

  if (!req.file) {
    throw new ApiError(400, "Image file is required under field 'image'");
  }

  const rawFolder = String(req.body?.folder || "general")
    .trim()
    .toLowerCase();
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "general";

  if (
    ADMIN_ONLY_FOLDERS.has(folder) &&
    !["ADMIN", "SUPER_ADMIN"].includes(req.user?.userType)
  ) {
    throw new ApiError(403, "Admin access required for this upload folder");
  }

  const result = await uploadBufferToCloudinary(req.file.buffer, {
    folder: `tour-platform/${folder}`,
  });

  res.status(201).json(
    new ApiResponse(
      201,
      {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      },
      "Image uploaded successfully"
    )
  );
});

export const deleteImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, "Image upload service is not configured");
  }

  const publicId = String(req.body?.publicId || "").trim();
  if (!publicId || !publicId.startsWith("tour-platform/")) {
    throw new ApiError(400, "Valid tour-platform publicId is required");
  }

  const result = await deleteFromCloudinary(publicId);
  res
    .status(200)
    .json(new ApiResponse(200, { result }, "Image deleted successfully"));
});
