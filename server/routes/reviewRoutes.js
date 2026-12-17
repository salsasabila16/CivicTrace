import { Router } from 'express';
import { optionalAuth, requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { reviewLikeLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createReview, likeReviewOnce, listReviews } from '../models/reviewModel.js';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const reviews = await listReviews(req.user?.id || null);
    res.status(200).json({ reviews });
  }),
);

router.post(
  '/',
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
  requireAuth,
  requireRole('user'),
  requireCsrf,
  reviewLikeLimiter,
  asyncHandler(async (req, res) => {
    const { review, alreadyLiked } = await likeReviewOnce(req.params.id, req.user.id);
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
