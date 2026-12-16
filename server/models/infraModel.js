import { randomUUID } from 'node:crypto';
import { query, queryOne } from '../db/index.js';

const COLUMNS = `id, name, category, address, district, lat, lng, condition,
  resolution_status AS "resolutionStatus", last_updated AS "lastUpdated",
  thumbnail_url AS "thumbnailUrl", before_photo_url AS "beforePhotoUrl",
  after_photo_url AS "afterPhotoUrl", before_caption AS "beforeCaption",
  after_caption AS "afterCaption", summary, incidents,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    address: row.address,
    district: row.district,
    lat: row.lat,
    lng: row.lng,
    condition: row.condition,
    resolutionStatus: row.resolutionStatus,
    lastUpdated: row.lastUpdated,
    thumbnailUrl: row.thumbnailUrl,
    beforePhotoUrl: row.beforePhotoUrl,
    afterPhotoUrl: row.afterPhotoUrl,
    beforeCaption: row.beforeCaption,
    afterCaption: row.afterCaption,
    summary: row.summary,
    incidents: Array.isArray(row.incidents) ? row.incidents : (row.incidents ? JSON.parse(row.incidents) : []),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listInfrastructures() {
  const rows = await query(`SELECT ${COLUMNS} FROM infrastructures ORDER BY created_at DESC, name ASC`);
  return rows.map(mapRow);
}

export async function findInfrastructureById(id) {
  return mapRow(await queryOne(`SELECT ${COLUMNS} FROM infrastructures WHERE id = $1`, [id]));
}

export async function createInfrastructure(data) {
  const now = new Date().toISOString();
  const id = data.id || `infra-${randomUUID()}`;
  await query(
    `INSERT INTO infrastructures (id, name, category, address, district, lat, lng, condition,
      resolution_status, last_updated, thumbnail_url, before_photo_url, after_photo_url,
      before_caption, after_caption, summary, incidents, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
    [
      id,
      data.name,
      data.category ?? null,
      data.address ?? null,
      data.district ?? null,
      data.lat ?? null,
      data.lng ?? null,
      data.condition ?? null,
      data.resolutionStatus ?? 'Dilaporkan',
      data.lastUpdated ?? now.slice(0, 10),
      data.thumbnailUrl ?? null,
      data.beforePhotoUrl ?? null,
      data.afterPhotoUrl ?? null,
      data.beforeCaption ?? null,
      data.afterCaption ?? null,
      data.summary ?? null,
      JSON.stringify(data.incidents ?? []),
      now,
      now,
    ],
  );
  return findInfrastructureById(id);
}

export async function updateInfrastructure(id, fields) {
  const existing = await findInfrastructureById(id);
  if (!existing) return { ok: false, status: 404, error: 'Infrastruktur tidak ditemukan.' };

  const sets = [];
  const values = [];
  let idx = 1;
  const mapping = {
    name: 'name',
    category: 'category',
    address: 'address',
    district: 'district',
    lat: 'lat',
    lng: 'lng',
    condition: 'condition',
    resolutionStatus: 'resolution_status',
    lastUpdated: 'last_updated',
    thumbnailUrl: 'thumbnail_url',
    beforePhotoUrl: 'before_photo_url',
    afterPhotoUrl: 'after_photo_url',
    beforeCaption: 'before_caption',
    afterCaption: 'after_caption',
    summary: 'summary',
    incidents: 'incidents',
  };
  for (const [key, column] of Object.entries(mapping)) {
    if (!(key in fields) || fields[key] === undefined) continue;
    sets.push(`${column} = $${idx++}`);
    values.push(key === 'incidents' ? JSON.stringify(fields[key]) : fields[key]);
  }
  if (!sets.length) return { ok: true, item: existing };
  sets.push(`updated_at = $${idx++}`);
  values.push(new Date().toISOString(), id);
  await query(`UPDATE infrastructures SET ${sets.join(', ')} WHERE id = $${idx}`, values);
  return { ok: true, item: await findInfrastructureById(id) };
}

export async function deleteInfrastructure(id) {
  const existing = await findInfrastructureById(id);
  if (!existing) return { ok: false, status: 404, error: 'Infrastruktur tidak ditemukan.' };
  await query('DELETE FROM infrastructures WHERE id = $1', [id]);
  return { ok: true };
}
