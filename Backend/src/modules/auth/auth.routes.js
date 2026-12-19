import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.js";
import * as authController from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.validator.js";

const authRouter = Router();

const authRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many authentication attempts, please try again later.",
  },
});

authRouter.post(
  "/register",
  authRateLimiter,
  validate(registerSchema),
  authController.register
);

authRouter.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  authController.login
);

authRouter.post("/refresh", authRateLimiter, validate(refreshSchema), authController.refresh);

authRouter.post("/logout", validate(logoutSchema), authController.logout);

authRouter.get("/me", authenticate, authController.me);

authRouter.post(
  "/change-password",
  authenticate,
  authRateLimiter,
  validate(changePasswordSchema),
  authController.changePassword
);

authRouter.post(
  "/forgot-password",
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

authRouter.post(
  "/reset-password",
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

export default authRouter;
