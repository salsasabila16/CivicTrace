import { config } from '../config/env.js';
import { findSessionByToken, touchSession } from '../models/sessionModel.js';
import { timingSafeEqualString } from '../utils/crypto.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export function sessionCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/',
    ...(maxAge ? { maxAge } : {}),
  };
}

export function clearSessionCookieOptions() {
  const { maxAge, ...rest } = sessionCookieOptions();
  return rest;
}

export async function readSession(req) {
  const cookieName = config.sessionCookieName;
  const raw = req.cookies?.[cookieName];
  return raw ? await findSessionByToken(raw) : null;
}

export function requireRole(...allowedRoles) {
  return async function roleGuard(req, res, next) {
    try {
      // Re-read the account from the database so the role is never trusted from the client.
      const { findUserById } = await import('../models/userModel.js');
      const dbUser = await findUserById(req.user?.id);
      if (!dbUser) {
        return next(unauthorized());
      }
      if (!allowedRoles.includes(dbUser.role)) {
        return next(forbidden('Akses ditolak: hak akses tidak mencukupi.'));
      }
      req.user = { ...req.user, role: dbUser.role };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export async function optionalAuth(req, res, next) {
  try {
    const found = await readSession(req);
    if (found && found.user.accountStatus === 'active') {
      req.user = found.user;
      req.session = found.session;
    }
    return next();
  } catch {
    return next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const found = await readSession(req);
    if (!found) {
      res.clearCookie(config.sessionCookieName, clearSessionCookieOptions());
      return next(unauthorized());
    }

    if (found.user.accountStatus !== 'active') {
      return next(forbidden('Akun ini tidak aktif.'));
    }

    req.user = found.user;
    req.session = found.session;
    // Fire and forget; do not block the request on touch.
    touchSession(found.session.id).catch(() => {});
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireCsrf(req, res, next) {
  if (!req.session) return next(unauthorized());

  const header = req.get('x-csrf-token') || req.body?._csrf || '';
  if (!timingSafeEqualString(header, req.session.csrfToken)) {
    return next(forbidden('Token CSRF tidak valid. Muat ulang halaman lalu coba lagi.'));
  }
  return next();
}