import { Router } from 'express';
import { requireAuth, requireCsrf } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { adjustReviewLikes, createReview, listReviews } from '../models/reviewModel.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const reviews = await listReviews();
    res.status(200).json({ reviews });
  }),
);

router.post(
  '/',
  requireAuth,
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
  asyncHandler(async (req, res) => {
    const delta = req.body?.delta === -1 ? -1 : 1;
    const review = await adjustReviewLikes(req.params.id, delta);
    if (!review) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Ulasan tidak ditemukan.' } });
    }
    res.status(200).json({ review });
  }),
);

export const reviewRouter = router;
