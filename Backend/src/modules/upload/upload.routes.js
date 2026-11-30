import { Router } from "express";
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

uploadRouter.post("/image", authenticate, uploadImageMiddleware, uploadImage);
uploadRouter.delete(
  "/image",
  authenticate,
  authorizeUserTypes("ADMIN"),
  deleteImage
);

export default uploadRouter;
