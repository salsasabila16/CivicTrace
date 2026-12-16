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

function setSessionCookie(res, session) {
  res.cookie(config.sessionCookieName, session.token, sessionCookieOptions(config.sessionTtlMs));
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
  const { email_or_username: emailOrUsername, password } = req.validated;
  const session = await loginWithPassword({ emailOrUsername, password }, clientMeta(req));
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

// Re-exported for tests that need to mint a session directly.
export { startSession };
