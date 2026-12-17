import { randomUUID } from 'node:crypto';
import { query, queryOne, withTransaction } from '../db/index.js';

const REVIEW_COLUMNS = `r.id, r.user_id AS "userId", r.name, r.rating, r.comment, r.location, r.address, r.district,
  r.report_title AS "reportTitle", r.report_description AS "reportDescription",
  r.report_date AS "reportDate", r.likes, r.created_at AS "createdAt"`;

function mapReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.userId || null,
    name: row.name,
    date: (row.createdAt || '').slice(0, 10),
    rating: Number(row.rating) || 5,
    comment: row.comment,
    location: row.location || '',
    address: row.address || '',
    district: row.district || '',
    reportTitle: row.reportTitle || '',
    reportDescription: row.reportDescription || '',
    reportDate: row.reportDate || '',
    likes: Number(row.likes) || 0,
    likedByMe: Boolean(row.likedByMe),
    createdAt: row.createdAt,
  };
}

function normalizeViewer(viewer) {
  if (!viewer) {
    return { userId: null, visitorHash: null, ipHash: null };
  }
  if (typeof viewer === 'string') {
    return { userId: viewer, visitorHash: null, ipHash: null };
  }
  return {
    userId: viewer.userId || null,
    visitorHash: viewer.visitorHash || null,
    ipHash: viewer.ipHash || null,
  };
}

export async function listReviews(viewer = null) {
  const { userId, visitorHash, ipHash } = normalizeViewer(viewer);
  if (!userId && !visitorHash && !ipHash) {
    const rows = await query(
      `SELECT ${REVIEW_COLUMNS}, FALSE AS "likedByMe"
       FROM reviews r
       ORDER BY r.created_at DESC`,
    );
    return rows.map(mapReview);
  }

  const rows = await query(
    `SELECT ${REVIEW_COLUMNS},
       (
         ($1::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_likes rl
           WHERE rl.review_id = r.id AND rl.user_id = $1
         ))
         OR ($2::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_guest_likes rgl
           WHERE rgl.review_id = r.id AND rgl.visitor_hash = $2
         ))
         OR ($3::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_guest_likes rgl
           WHERE rgl.review_id = r.id AND rgl.ip_hash = $3
         ))
       ) AS "likedByMe"
     FROM reviews r
     ORDER BY r.created_at DESC`,
    [userId, visitorHash, ipHash],
  );
  return rows.map(mapReview);
}

export async function findReviewById(id, viewer = null) {
  const { userId, visitorHash, ipHash } = normalizeViewer(viewer);
  if (!userId && !visitorHash && !ipHash) {
    return mapReview(
      await queryOne(
        `SELECT ${REVIEW_COLUMNS}, FALSE AS "likedByMe"
         FROM reviews r
         WHERE r.id = $1`,
        [id],
      ),
    );
  }

  return mapReview(
    await queryOne(
      `SELECT ${REVIEW_COLUMNS},
         (
           ($2::text IS NOT NULL AND EXISTS (
             SELECT 1 FROM review_likes rl
             WHERE rl.review_id = r.id AND rl.user_id = $2
           ))
           OR ($3::text IS NOT NULL AND EXISTS (
             SELECT 1 FROM review_guest_likes rgl
             WHERE rgl.review_id = r.id AND rgl.visitor_hash = $3
           ))
           OR ($4::text IS NOT NULL AND EXISTS (
             SELECT 1 FROM review_guest_likes rgl
             WHERE rgl.review_id = r.id AND rgl.ip_hash = $4
           ))
         ) AS "likedByMe"
       FROM reviews r
       WHERE r.id = $1`,
      [id, userId, visitorHash, ipHash],
    ),
  );
}

export async function createReview({
  userId = null,
  name,
  rating,
  comment,
  location = '',
  address = '',
  district = '',
  reportTitle = '',
  reportDescription = '',
  reportDate = '',
}) {
  const id = `rev-${randomUUID()}`;
  const now = new Date().toISOString();
  await query(
    `INSERT INTO reviews (id, user_id, name, rating, comment, location, address, district,
      report_title, report_description, report_date, likes, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12)`,
    [
      id,
      userId,
      String(name).trim().slice(0, 100),
      Math.min(5, Math.max(1, Number(rating) || 5)),
      String(comment).trim().slice(0, 2000),
      String(location || '').trim().slice(0, 200),
      String(address || '').trim().slice(0, 300),
      String(district || '').trim().slice(0, 100),
      String(reportTitle || '').trim().slice(0, 200),
      String(reportDescription || '').trim().slice(0, 2000),
      String(reportDate || '').trim().slice(0, 20),
      now,
    ],
  );
  return findReviewById(id, { userId });
}

// Each user or guest (tracked via HttpOnly visitor cookie + hashed IP) can like a review at most once.
export async function likeReviewOnce(reviewId, viewer) {
  const { userId, visitorHash, ipHash } = normalizeViewer(viewer);

  return withTransaction(async (client) => {
    const existingRes = await client.query(
      `SELECT ${REVIEW_COLUMNS} FROM reviews r WHERE r.id = $1 FOR UPDATE`,
      [reviewId],
    );
    const existing = existingRes.rows[0] ?? null;
    if (!existing) {
      return { review: null, alreadyLiked: false };
    }

    const alreadyRes = await client.query(
      `SELECT 1 AS found
       WHERE
         ($2::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_likes WHERE review_id = $1 AND user_id = $2
         ))
         OR ($3::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_guest_likes WHERE review_id = $1 AND visitor_hash = $3
         ))
         OR ($4::text IS NOT NULL AND EXISTS (
           SELECT 1 FROM review_guest_likes WHERE review_id = $1 AND ip_hash = $4
         ))`,
      [reviewId, userId, visitorHash, ipHash],
    );

    if (alreadyRes.rows.length > 0) {
      return {
        review: mapReview({ ...existing, likedByMe: true }),
        alreadyLiked: true,
      };
    }

    const now = new Date().toISOString();

    if (userId) {
      const insertedUserLike = await client.query(
        `INSERT INTO review_likes (review_id, user_id, created_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (review_id, user_id) DO NOTHING
         RETURNING review_id`,
        [reviewId, userId, now],
      );
      if (insertedUserLike.rows.length === 0) {
        return {
          review: mapReview({ ...existing, likedByMe: true }),
          alreadyLiked: true,
        };
      }
      if (visitorHash && ipHash) {
        await client.query(
          `INSERT INTO review_guest_likes (id, review_id, visitor_hash, ip_hash, created_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT DO NOTHING`,
          [randomUUID(), reviewId, visitorHash, ipHash, now],
        );
      }
    } else {
      if (!visitorHash || !ipHash) {
        return { review: mapReview({ ...existing, likedByMe: false }), alreadyLiked: false };
      }
      const insertedGuestLike = await client.query(
        `INSERT INTO review_guest_likes (id, review_id, visitor_hash, ip_hash, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [randomUUID(), reviewId, visitorHash, ipHash, now],
      );
      if (insertedGuestLike.rows.length === 0) {
        return {
          review: mapReview({ ...existing, likedByMe: true }),
          alreadyLiked: true,
        };
      }
    }

    const updatedRes = await client.query(
      `UPDATE reviews r
       SET likes = likes + 1
       WHERE r.id = $1
       RETURNING ${REVIEW_COLUMNS}`,
      [reviewId],
    );

    return {
      review: mapReview({ ...updatedRes.rows[0], likedByMe: true }),
      alreadyLiked: false,
    };
  });
}
