import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  authenticate,
  authorizeUserTypes,
} from "../../middlewares/auth.middleware.js";
import {
  deleteImage,
  uploadImage,
  uploadImageMiddleware,
} from "./upload.controller.js";

const uploadRouter = Router();

const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many image uploads, please try again later.",
  },
});

uploadRouter.post("/image", authenticate, uploadRateLimiter, uploadImageMiddleware, uploadImage);
uploadRouter.delete(
  "/image",
  authenticate,
  authorizeUserTypes("ADMIN"),
  deleteImage
);

export default uploadRouter;
