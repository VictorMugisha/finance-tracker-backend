import { z } from "zod"

const phoneSchema = z
  .string({ error: "Phone is required" })
  .trim()
  .regex(/^07\d{8}$/, "Phone must be 10 digits starting with 07")

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Name cannot be empty").optional(),
    phone: phoneSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: "No fields to update",
  })

export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: "Current password is required" }).min(1),
  newPassword: z
    .string({ error: "New password is required" })
    .min(6, "Password must be at least 6 characters"),
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
