import { config } from '../config/env.js';
import {
  buildUniqueUsername,
  createUser,
  findUserByEmail,
  findUserById,
  findUserByIdentifier,
  toPublicUser,
  updateUser,
} from '../models/userModel.js';
import {
  createSession,
  revokeAllUserSessions,
  revokeSession,
} from '../models/sessionModel.js';
import {
  createPasswordReset,
  findValidPasswordReset,
  markPasswordResetUsed,
} from '../models/passwordResetModel.js';
import { burnPasswordCheck, hashPassword, verifyPassword } from './passwordService.js';
import { sendPasswordResetEmail } from './mailService.js';
import { unauthorized, forbidden, badRequest, conflict } from '../utils/errors.js';

const GENERIC_LOGIN_ERROR = 'Email/username atau password salah.';
const REMEMBER_ME_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SHORT_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function assertAccountActive(user) {
  if (!user) return;
  if (user.accountStatus === 'suspended') {
    throw forbidden('Akun ini dinonaktifkan. Hubungi administrator CivicTrace.');
  }
  if (user.accountStatus === 'pending') {
    throw forbidden('Akun ini belum diaktifkan. Hubungi administrator CivicTrace.');
  }
}

export async function startSession(user, meta, { rememberMe = true } = {}) {
  const ttlMs = rememberMe ? REMEMBER_ME_TTL_MS : SHORT_SESSION_TTL_MS;
  const { token, csrfToken, expiresAt } = await createSession({
    userId: user.id,
    userAgent: meta?.userAgent,
    ip: meta?.ip,
    ttlMs,
  });
  return {
    token,
    csrfToken,
    expiresAt,
    rememberMe,
    cookieMaxAgeMs: rememberMe ? ttlMs : null,
    user: toPublicUser(user),
  };
}

export async function loginWithPassword({ emailOrUsername, password, rememberMe = false }, meta) {
  const identifier = String(emailOrUsername || '').trim();
  const user = await findUserByIdentifier(identifier);

  if (!user) {
    await burnPasswordCheck(password);
    throw unauthorized(GENERIC_LOGIN_ERROR);
  }

  if (!user.passwordHash) {
    await burnPasswordCheck(password);
    // Google-only account: do not reveal which provider exists.
    throw unauthorized(GENERIC_LOGIN_ERROR);
  }

  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (!passwordOk) {
    throw unauthorized(GENERIC_LOGIN_ERROR);
  }

  assertAccountActive(user);

  return await startSession(user, meta, { rememberMe: Boolean(rememberMe) });
}

export async function registerWithPassword(
  { name, email, username: requestedUsername, password },
  meta,
) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw conflict('Email sudah terdaftar. Silakan masuk atau gunakan email lain.');
  }

  const username = requestedUsername
    ? String(requestedUsername).trim()
    : await buildUniqueUsername(normalizedEmail.split('@')[0]);

  const user = await createUser({
    username,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
    provider: 'credentials',
    emailVerified: false,
    role: 'user',
    accountStatus: 'active',
  });

  return await startSession(user, meta);
}

export async function requestPasswordReset({ emailOrUsername }) {
  const identifier = String(emailOrUsername || '').trim();
  const user = await findUserByIdentifier(identifier);

  // Always behave the same so the endpoint cannot be used to discover accounts.
  if (!user || user.accountStatus !== 'active') {
    return { requested: true, resetUrl: null };
  }

  const { token } = await createPasswordReset(user.id);
  const resetUrl = `${config.frontendUrl}/?reset_token=${encodeURIComponent(token)}`;

  await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });

  return {
    requested: true,
    resetUrl: config.exposeDevResetLink ? resetUrl : null,
  };
}

export async function resetPasswordWithToken({ token, password }) {
  const reset = await findValidPasswordReset(token);
  if (!reset) {
    throw badRequest('Token reset tidak valid atau sudah kedaluwarsa.', {
      code: 'reset_token_invalid',
    });
  }

  const user = await findUserById(reset.userId);
  if (!user) {
    throw badRequest('Token reset tidak valid atau sudah kedaluwarsa.', {
      code: 'reset_token_invalid',
    });
  }

  await updateUser(user.id, {
    passwordHash: await hashPassword(password),
    provider: user.googleId ? user.provider : 'credentials',
  });

  await markPasswordResetUsed(reset.id);
  // All existing sessions are invalidated after a password change.
  await revokeAllUserSessions(user.id);

  return { reset: true };
}

export function currentUser(user) {
  return toPublicUser(user);
}

export async function endSession(sessionId) {
  await revokeSession(sessionId);
}
