import { Router } from "express"
import { authMiddleware } from "../../shared/middlewares/auth.middleware.js"
import * as profileController from "./profile.controller.js"

export const profileRouter = Router()

profileRouter.use(authMiddleware)

/**
 * @openapi
 * /profile:
 *   get:
 *     summary: Get the current user's profile
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile fetched
 *       401:
 *         description: Unauthorized
 */
profileRouter.get("/", profileController.getProfile)

/**
 * @openapi
 * /profile:
 *   patch:
 *     summary: Update the current user's name and phone
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *                 example: "0799303355"
 *     responses:
 *       200:
 *         description: Profile updated
 *       409:
 *         description: Phone number already in use
 */
profileRouter.patch("/", profileController.updateProfile)

/**
 * @openapi
 * /profile/password:
 *   patch:
 *     summary: Change the current user's password
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password updated
 *       400:
 *         description: Current password is incorrect
 */
profileRouter.patch("/password", profileController.changePassword)
