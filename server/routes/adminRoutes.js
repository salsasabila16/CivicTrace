import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findUserById } from '../models/userModel.js';

const router = Router();

// All admin endpoints require an authenticated administrator.
router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Selamat datang di panel administrator CivicTrace.',
    admin: { id: req.user.id, role: req.user.role },
  });
}));

router.get('/users', asyncHandler(async (req, res) => {
  // Minimal: return the authenticated admin's own record to avoid leaking all accounts.
  const user = await findUserById(req.user.id);
  res.status(200).json({ users: user ? [user] : [] });
}));

export const adminRouter = router;