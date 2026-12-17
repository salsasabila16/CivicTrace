import { Router } from 'express';
import { config } from '../config/env.js';
import { optionalAuth, requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { contentWriteLimiter, reviewLikeLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hmac, randomToken, timingSafeEqualString } from '../utils/crypto.js';
import { createReview, likeReviewOnce, listReviews } from '../models/reviewModel.js';

const router = Router();

const VISITOR_COOKIE_NAME = 'ct_visitor';
const VISITOR_COOKIE_TTL_MS = 365 * 24 * 60 * 60 * 1000;
const VISITOR_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;

function extractClientIp(req) {
  const raw = String(req.ip || req.socket?.remoteAddress || '').trim();
  if (!raw) return 'unknown';
  return raw.replace(/^::ffff:/i, '').slice(0, 64);
}

function isAllowedRequestOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  const host = req.get('host');
  if (host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host.toLowerCase() === host.toLowerCase()) return true;
    } catch {
      return false;
    }
  }
  return config.frontendOrigins.some((allowed) => {
    if (allowed === origin) return true;
    if (allowed.includes('*')) {
      const escaped = allowed
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\*/g, '[^/]+');
      return new RegExp(`^${escaped}$`, 'i').test(origin);
    }
    return false;
  });
}

function resolveViewerIdentity(req, res, { ensureVisitorCookie = false } = {}) {
  const rawCookie = typeof req.cookies?.[VISITOR_COOKIE_NAME] === 'string'
    ? req.cookies[VISITOR_COOKIE_NAME].trim()
    : '';
  let visitorToken = VISITOR_TOKEN_RE.test(rawCookie) ? rawCookie : '';

  if (!visitorToken && ensureVisitorCookie) {
    visitorToken = randomToken(24);
    res.cookie(VISITOR_COOKIE_NAME, visitorToken, {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: VISITOR_COOKIE_TTL_MS,
    });
  }

  const clientIp = extractClientIp(req);
  const ipHash = hmac(config.sessionSecret, `review-like-ip:${clientIp}`);
  const visitorHash = visitorToken
    ? hmac(config.sessionSecret, `review-like-visitor:${visitorToken}`)
    : null;

  return {
    userId: req.user?.id || null,
    visitorHash,
    ipHash,
  };
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const viewer = resolveViewerIdentity(req, res, { ensureVisitorCookie: false });
    const reviews = await listReviews(viewer);
    res.status(200).json({ reviews });
  }),
);

router.post(
  '/',
  contentWriteLimiter,
  requireAuth,
  requireRole('user'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const {
      name,
      rating,
      comment,
      location,
      address,
      district,
      reportTitle,
      reportDescription,
      reportDate,
    } = req.body || {};

    const cleanName = String(name || req.user?.name || '').trim();
    const cleanComment = String(comment || '').trim();
    const cleanLocation = String(location || reportTitle || '').trim();
    const parsedRating = Number(rating);

    if (cleanName.length < 2) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama wajib diisi minimal 2 karakter.' } });
    }
    if (!cleanLocation) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Jalan atau lokasi yang diulas wajib diisi.' } });
    }
    if (cleanComment.length < 3) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Ulasan wajib diisi minimal 3 karakter.' } });
    }
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Rating harus bernilai 1 sampai 5.' } });
    }

    const review = await createReview({
      userId: req.user.id,
      name: cleanName,
      rating: parsedRating,
      comment: cleanComment,
      location: cleanLocation,
      address: address || '',
      district: district || '',
      reportTitle: reportTitle || cleanLocation,
      reportDescription: reportDescription || '',
      reportDate: reportDate || '',
    });

    res.status(201).json({ review });
  }),
);

router.post(
  '/:id/like',
  reviewLikeLimiter,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const reviewId = String(req.params.id || '').trim();
    if (!reviewId || reviewId.length > 128) {
      return res.status(400).json({ error: { code: 'invalid_id', message: 'ID ulasan tidak valid.' } });
    }

    if (req.user) {
      if (req.user.role === 'admin') {
        return res.status(403).json({
          error: { code: 'forbidden', message: 'Mode Administrator tidak dapat menyukai ulasan warga.' },
        });
      }
      const csrfHeader = req.get('x-csrf-token') || req.body?._csrf || '';
      if (!req.session || !timingSafeEqualString(csrfHeader, req.session.csrfToken)) {
        return res.status(403).json({
          error: { code: 'forbidden', message: 'Token CSRF tidak valid. Muat ulang halaman lalu coba lagi.' },
        });
      }
    } else if (!isAllowedRequestOrigin(req)) {
      return res.status(403).json({
        error: { code: 'forbidden', message: 'Permintaan lintas situs tidak diizinkan.' },
      });
    }

    const viewer = resolveViewerIdentity(req, res, { ensureVisitorCookie: true });
    const { review, alreadyLiked } = await likeReviewOnce(reviewId, viewer);

    if (!review) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Ulasan tidak ditemukan.' } });
    }
    if (alreadyLiked) {
      return res.status(409).json({
        error: { code: 'already_liked', message: 'Anda sudah menyukai ulasan ini.' },
        review,
      });
    }
    res.status(200).json({ review });
  }),
);

export const reviewRouter = router;
