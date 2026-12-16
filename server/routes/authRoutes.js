import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/authValidators.js';
import { requireAuth, requireCsrf } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  changePassword,
  forgotPassword,
  getConfig,
  login,
  logout,
  me,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import {
  loginLimiter,
  passwordResetLimiter,
  registerLimiter,
} from '../middleware/rateLimit.js';

export const authRouter = Router();

authRouter.get('/config', getConfig);

authRouter.post('/login', loginLimiter, validateBody(loginSchema), asyncHandler(login));
authRouter.post('/register', registerLimiter, validateBody(registerSchema), asyncHandler(register));

authRouter.post('/logout', requireAuth, requireCsrf, logout);
authRouter.get('/me', requireAuth, me);
authRouter.patch('/profile', requireAuth, requireCsrf, asyncHandler(updateProfile));
authRouter.post('/change-password', requireAuth, requireCsrf, asyncHandler(changePassword));

authRouter.post(
  '/forgot-password',
  passwordResetLimiter,
  validateBody(forgotPasswordSchema),
  asyncHandler(forgotPassword),
);
authRouter.post(
  '/reset-password',
  passwordResetLimiter,
  validateBody(resetPasswordSchema),
  asyncHandler(resetPassword),
);
