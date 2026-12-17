import { Router } from 'express';
import { requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildUniqueUsername,
  createUser,
  deleteUserById,
  findUserByEmail,
  findUserById,
  listUsers,
  toPublicUser,
  updateUser,
} from '../models/userModel.js';
import { hashPassword } from '../services/passwordService.js';

const router = Router();

// All admin endpoints require an authenticated administrator.
router.use(requireAuth, requireRole('admin'));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    res.status(200).json({
      message: 'Selamat datang di panel administrator CivicTrace.',
      admin: { id: req.user.id, role: req.user.role },
    });
  }),
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await listUsers();
    res.status(200).json({ users: users.map(toPublicUser) });
  }),
);

router.post(
  '/users',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const rawIdentifier = String(req.body?.email || req.body?.identifier || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (req.body?.role !== undefined && req.body.role !== 'user') {
      return res.status(403).json({
        error: {
          code: 'admin_locked',
          message: 'Akun Administrator hanya diperuntukkan bagi akun resmi CivicTrace. Pengguna baru hanya dapat terdaftar sebagai Masyarakat.',
        },
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama lengkap harus 2 sampai 100 karakter.' } });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier) || rawIdentifier.length > 160) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Format email pengguna tidak valid.' } });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Password harus 8 sampai 128 karakter.' } });
    }

    const existing = await findUserByEmail(rawIdentifier);
    if (existing) {
      return res.status(409).json({ error: { code: 'conflict', message: 'Email sudah terdaftar di database.' } });
    }

    const created = await createUser({
      username: await buildUniqueUsername(rawIdentifier.split('@')[0]),
      name,
      email: rawIdentifier,
      passwordHash: await hashPassword(password),
      provider: 'credentials',
      emailVerified: true,
      role: 'user',
      accountStatus: 'active',
    });

    res.status(201).json({ user: toPublicUser(created) });
  }),
);

router.patch(
  '/users/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const target = await findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Pengguna tidak ditemukan.' } });
    }

    const updates = {};
    if (req.body?.name !== undefined) {
      const cleanName = String(req.body.name).trim();
      if (cleanName.length < 2 || cleanName.length > 100) {
        return res.status(422).json({ error: { code: 'validation_error', message: 'Nama harus 2 sampai 100 karakter.' } });
      }
      updates.name = cleanName;
    }

    if (req.body?.role !== undefined && req.body.role !== target.role) {
      return res.status(403).json({
        error: {
          code: 'role_locked',
          message: 'Role pengguna tidak dapat diubah. Hanya akun resmi CivicTrace yang memiliki akses Administrator.',
        },
      });
    }

    if (req.body?.accountStatus !== undefined) {
      const status = req.body.accountStatus;
      if (['active', 'suspended', 'pending'].includes(status)) {
        if ((target.id === req.user.id || target.role === 'admin') && status !== 'active') {
          return res.status(403).json({
            error: { code: 'invalid_operation', message: 'Akun Administrator tidak dapat dinonaktifkan.' },
          });
        }
        updates.accountStatus = status;
      }
    }

    const updated = await updateUser(target.id, updates);
    res.status(200).json({ user: toPublicUser(updated) });
  }),
);

router.delete(
  '/users/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const target = await findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Pengguna tidak ditemukan.' } });
    }
    if (target.id === req.user.id || target.role === 'admin') {
      return res.status(403).json({
        error: { code: 'admin_protected', message: 'Akun Administrator resmi CivicTrace tidak dapat dihapus.' },
      });
    }

    await deleteUserById(target.id);
    res.status(200).json({ deleted: true });
  }),
);

export const adminRouter = router;
