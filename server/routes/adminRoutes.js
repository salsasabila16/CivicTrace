import { Router } from 'express';
import { requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildUniqueUsername,
  countActiveAdmins,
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
    const role = req.body?.role === 'admin' ? 'admin' : 'user';

    if (name.length < 2) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama lengkap minimal 2 karakter.' } });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier)) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Format email pengguna tidak valid.' } });
    }
    if (password.length < 8) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Password minimal 8 karakter.' } });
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
      role,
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
      if (cleanName.length < 2) {
        return res.status(422).json({ error: { code: 'validation_error', message: 'Nama minimal 2 karakter.' } });
      }
      updates.name = cleanName;
    }

    if (req.body?.role !== undefined) {
      const nextRole = req.body.role === 'admin' ? 'admin' : 'user';
      if (target.role === 'admin' && nextRole !== 'admin') {
        const admins = await countActiveAdmins();
        if (admins <= 1) {
          return res.status(400).json({
            error: { code: 'last_admin', message: 'Minimal harus terdapat satu Administrator aktif.' },
          });
        }
      }
      updates.role = nextRole;
    }

    if (req.body?.accountStatus !== undefined) {
      const status = req.body.accountStatus;
      if (['active', 'suspended', 'pending'].includes(status)) {
        if (target.id === req.user.id && status !== 'active') {
          return res.status(400).json({
            error: { code: 'invalid_operation', message: 'Tidak dapat menonaktifkan akun Anda sendiri.' },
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
    if (target.id === req.user.id) {
      return res.status(400).json({
        error: { code: 'invalid_operation', message: 'Tidak dapat menghapus akun yang sedang digunakan.' },
      });
    }
    if (target.role === 'admin') {
      const admins = await countActiveAdmins();
      if (admins <= 1) {
        return res.status(400).json({
          error: { code: 'last_admin', message: 'Tidak dapat menghapus satu-satunya akun Administrator.' },
        });
      }
    }

    await deleteUserById(target.id);
    res.status(200).json({ deleted: true });
  }),
);

export const adminRouter = router;
