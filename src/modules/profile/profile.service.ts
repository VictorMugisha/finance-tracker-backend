import { compare, hash } from "bcryptjs"
import { ApiError } from "../../shared/errors/api-error.js"
import type { UserDto } from "../users/users.dto.js"
import { usersRepository } from "../users/users.repository.js"
import * as usersService from "../users/users.service.js"
import type { ChangePasswordInput, UpdateProfileInput } from "./profile.dto.js"

export async function getProfile(userId: string): Promise<UserDto> {
  return usersService.getById(userId)
}

export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<UserDto> {
  return usersService.update(userId, {
    name: input.name,
    phone: input.phone,
  })
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput
): Promise<{ updated: boolean }> {
  const user = await usersRepository.findById(userId)
  if (!user) {
    throw new ApiError(404, "User not found")
  }

  const passwordMatches = await compare(input.currentPassword, user.passwordHash)
  if (!passwordMatches) {
    throw new ApiError(400, "Current password is incorrect")
  }

  await usersRepository.update(userId, {
    passwordHash: await hash(input.newPassword, 10),
  })

  return { updated: true }
}
