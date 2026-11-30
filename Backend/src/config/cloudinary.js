import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

const configured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET
);

if (configured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const isCloudinaryConfigured = () => configured;

export const uploadBufferToCloudinary = (buffer, options = {}) => {
  if (!configured) {
    return Promise.reject(new Error("Cloudinary is not configured"));
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        quality: "auto",
        fetch_format: "auto",
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );

    stream.end(buffer);
  });
};

export const deleteFromCloudinary = async (publicId) => {
  if (!configured) {
    throw new Error("Cloudinary is not configured");
  }
  return cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};

export { cloudinary };
