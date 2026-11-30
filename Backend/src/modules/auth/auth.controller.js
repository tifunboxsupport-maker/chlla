import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as authService from "./auth.service.js";

const getRequestMetadata = (req) => ({
  userAgent: req.get("user-agent") || "",
  ipAddress: req.ip || "",
});

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(
    req.body,
    getRequestMetadata(req)
  );
  res
    .status(201)
    .json(new ApiResponse(201, result, "Customer registered successfully"));
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(
    req.body,
    getRequestMetadata(req)
  );
  res.status(200).json(new ApiResponse(200, result, "Login successful"));
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshAccessToken(
    req.body.refreshToken,
    getRequestMetadata(req)
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Token refreshed successfully"));
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.body.refreshToken);
  res.status(200).json(new ApiResponse(200, null, "Logged out successfully"));
});

export const me = asyncHandler(async (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { user: req.user }, "Profile fetched"));
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Password changed successfully"));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result.resetToken ? { resetToken: result.resetToken } : null,
        "If an account with that email exists, a password reset link has been sent."
      )
    );
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, null, "Password has been reset successfully"));
});
