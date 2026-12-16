import { randomUUID } from 'node:crypto';
import { query, queryOne } from '../db/index.js';

const REVIEW_COLUMNS = `id, user_id AS "userId", name, rating, comment, location, address, district,
  report_title AS "reportTitle", report_description AS "reportDescription",
  report_date AS "reportDate", likes, created_at AS "createdAt"`;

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
    createdAt: row.createdAt,
  };
}

export async function listReviews() {
  const rows = await query(`SELECT ${REVIEW_COLUMNS} FROM reviews ORDER BY created_at DESC`);
  return rows.map(mapReview);
}

export async function findReviewById(id) {
  return mapReview(await queryOne(`SELECT ${REVIEW_COLUMNS} FROM reviews WHERE id = $1`, [id]));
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
  return findReviewById(id);
}

export async function adjustReviewLikes(id, delta) {
  const step = delta < 0 ? -1 : 1;
  const row = await queryOne(
    `UPDATE reviews
     SET likes = GREATEST(0, likes + $1)
     WHERE id = $2
     RETURNING ${REVIEW_COLUMNS}`,
    [step, id],
  );
  return mapReview(row);
}
