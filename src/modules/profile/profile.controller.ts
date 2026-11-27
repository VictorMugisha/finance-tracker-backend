import type { Request, Response } from "express"
import { sendSuccess } from "../../shared/http/response.js"
import { changePasswordSchema, updateProfileSchema } from "./profile.dto.js"
import * as profileService from "./profile.service.js"

export async function getProfile(req: Request, res: Response): Promise<void> {
  const profile = await profileService.getProfile(req.user!.id)
  sendSuccess(res, 200, "Profile fetched successfully", profile)
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const input = updateProfileSchema.parse(req.body)
  const profile = await profileService.updateProfile(req.user!.id, input)
  sendSuccess(res, 200, "Profile updated successfully", profile)
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const input = changePasswordSchema.parse(req.body)
  const result = await profileService.changePassword(req.user!.id, input)
  sendSuccess(res, 200, "Password updated successfully", result)
}
