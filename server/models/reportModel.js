import { randomUUID } from 'node:crypto';
import { query, queryOne } from '../db/index.js';

export async function createReport({ ownerId, title, description = null, status = 'Dilaporkan' }) {
  const now = new Date().toISOString();
  const id = randomUUID();
  await query(
    `INSERT INTO reports (id, owner_user_id, title, description, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, ownerId, title, description, status, now, now],
  );
  return findReportById(id);
}

export async function findReportById(id) {
  return queryOne(
    `SELECT id, owner_user_id AS "ownerUserId", title, description, status,
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM reports WHERE id = $1`,
    [id],
  );
}

export async function listReportsForUser(userId, isAdmin) {
  if (isAdmin) {
    return query(
      `SELECT id, owner_user_id AS "ownerUserId", title, description, status,
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM reports ORDER BY created_at DESC`,
    );
  }
  return query(
    `SELECT id, owner_user_id AS "ownerUserId", title, description, status,
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM reports WHERE owner_user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
}

export async function updateReport(id, fields, actorUserId, isAdmin) {
  const existing = await findReportById(id);
  if (!existing) return { ok: false, status: 404, error: 'Laporan tidak ditemukan.' };
  if (!isAdmin && existing.ownerUserId !== actorUserId) {
    return { ok: false, status: 403, error: 'Anda tidak berhak mengubah laporan ini.' };
  }

  const sets = [];
  const values = [];
  let idx = 1;
  if (fields.title !== undefined) { sets.push(`title = $${idx++}`); values.push(fields.title); }
  if (fields.description !== undefined) { sets.push(`description = $${idx++}`); values.push(fields.description); }
  if (fields.status !== undefined) { sets.push(`status = $${idx++}`); values.push(fields.status); }
  if (!sets.length) return { ok: true, report: existing };
  sets.push(`updated_at = $${idx++}`);
  values.push(new Date().toISOString(), id);
  await query(`UPDATE reports SET ${sets.join(', ')} WHERE id = $${idx}`, values);
  return { ok: true, report: await findReportById(id) };
}

export async function deleteReport(id, actorUserId, isAdmin) {
  const existing = await findReportById(id);
  if (!existing) return { ok: false, status: 404, error: 'Laporan tidak ditemukan.' };
  if (!isAdmin && existing.ownerUserId !== actorUserId) {
    return { ok: false, status: 403, error: 'Anda tidak berhak menghapus laporan ini.' };
  }
  await query('DELETE FROM reports WHERE id = $1', [id]);
  return { ok: true };
}