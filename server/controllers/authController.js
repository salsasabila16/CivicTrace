import { config } from '../config/env.js';
import {
  currentUser,
  endSession,
  loginWithPassword,
  registerWithPassword,
  requestPasswordReset,
  resetPasswordWithToken,
  startSession,
} from '../services/authService.js';
import {
  clearSessionCookieOptions,
  sessionCookieOptions,
} from '../middleware/authenticate.js';
import { findUserById, toPublicUser, updateUser } from '../models/userModel.js';
import { revokeOtherUserSessions } from '../models/sessionModel.js';
import { hashPassword, verifyPassword } from '../services/passwordService.js';

function setSessionCookie(res, session) {
  const maxAge = session.cookieMaxAgeMs === undefined ? config.sessionTtlMs : session.cookieMaxAgeMs;
  res.cookie(config.sessionCookieName, session.token, sessionCookieOptions(maxAge));
}

function clearSessionCookie(res) {
  res.clearCookie(config.sessionCookieName, clearSessionCookieOptions());
}

function clientMeta(req) {
  return { userAgent: req.get('user-agent') || null, ip: req.ip || null };
}

function sessionResponse(res, session, extra = {}) {
  setSessionCookie(res, session);
  return res.status(200).json({
    user: session.user,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
    ...extra,
  });
}

export async function getConfig(req, res) {
  return res.status(200).json({
    googleEnabled: false,
    sessionCookieName: config.sessionCookieName,
    passwordMinLength: 8,
  });
}

export async function login(req, res) {
  const { email_or_username: emailOrUsername, password, remember_me: rememberMe = false } = req.validated;
  const session = await loginWithPassword({ emailOrUsername, password, rememberMe }, clientMeta(req));
  return sessionResponse(res, session);
}

export async function register(req, res) {
  const { name, email, username, password } = req.validated;
  const session = await registerWithPassword(
    { name, email, username, password },
    clientMeta(req),
  );
  return sessionResponse(res, session, { created: true });
}

export async function logout(req, res) {
  await endSession(req.session.id);
  clearSessionCookie(res);
  return res.status(200).json({ loggedOut: true });
}

export function me(req, res) {
  return res.status(200).json({
    user: currentUser(req.user),
    csrfToken: req.session.csrfToken,
    expiresAt: req.session.expiresAt,
  });
}

export async function updateProfile(req, res) {
  const cleanName = String(req.body?.name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    return res.status(422).json({
      error: { code: 'validation_error', message: 'Nama tampilan harus antara 2 hingga 80 karakter.' },
    });
  }
  const updated = await updateUser(req.user.id, { name: cleanName });
  return res.status(200).json({ user: toPublicUser(updated) });
}

export async function changePassword(req, res) {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!currentPassword) {
    return res.status(422).json({
      error: { code: 'validation_error', message: 'Password saat ini wajib diisi.' },
    });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return res.status(422).json({
      error: { code: 'validation_error', message: 'Password baru minimal 8 karakter.' },
    });
  }

  const dbUser = await findUserById(req.user.id);
  if (!dbUser || !dbUser.passwordHash) {
    return res.status(400).json({
      error: { code: 'invalid_account', message: 'Akun kredensial tidak ditemukan.' },
    });
  }

  const ok = await verifyPassword(dbUser.passwordHash, currentPassword);
  if (!ok) {
    return res.status(400).json({
      error: { code: 'invalid_password', message: 'Password saat ini tidak sesuai.' },
    });
  }

  await updateUser(dbUser.id, { passwordHash: await hashPassword(newPassword) });
  await revokeOtherUserSessions(dbUser.id, req.session?.id);
  return res.status(200).json({ changed: true });
}

export async function forgotPassword(req, res) {
  const { email_or_username: emailOrUsername } = req.validated;
  const result = await requestPasswordReset({ emailOrUsername });

  return res.status(200).json({
    message:
      'Jika akun dengan data tersebut terdaftar, tautan reset password sudah dibuat.',
    ...(result.resetUrl ? { devResetUrl: result.resetUrl } : {}),
  });
}

export async function resetPassword(req, res) {
  const { token, password } = req.validated;
  await resetPasswordWithToken({ token, password });
  clearSessionCookie(res);
  return res.status(200).json({
    message: 'Password berhasil diubah. Silakan masuk dengan password baru.',
  });
}

export { startSession };
