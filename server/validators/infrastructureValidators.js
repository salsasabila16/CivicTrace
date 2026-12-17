const ALLOWED_CATEGORIES = new Set(['Jalan', 'Jembatan', 'Drainase', 'Lampu Jalan', 'Trotoar']);
const ALLOWED_CONDITIONS = new Set(['Baik', 'Rusak Ringan', 'Rusak Berat']);
const ALLOWED_STATUSES = new Set([
  'Dilaporkan',
  'Diverifikasi',
  'Dalam Penanganan',
  'Selesai',
  'Ditolak',
]);

const DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;
const SAFE_RELATIVE_IMAGE_RE = /^\/images\/[A-Za-z0-9._/-]+$/;
const MAX_PHOTO_LENGTH = 7 * 1024 * 1024; // ~5MB decoded image in base64

export function isSafePhotoUrl(value) {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > MAX_PHOTO_LENGTH) return false;
  if (SAFE_RELATIVE_IMAGE_RE.test(trimmed)) return true;
  if (DATA_IMAGE_RE.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeText(value, maxLength = 500) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, maxLength);
}

export function validateCoordinates(lat, lng) {
  if (lat !== undefined && lat !== null) {
    const n = Number(lat);
    if (!Number.isFinite(n) || n < -90 || n > 90) {
      return 'Koordinat lintang (latitude) tidak valid.';
    }
  }
  if (lng !== undefined && lng !== null) {
    const n = Number(lng);
    if (!Number.isFinite(n) || n < -180 || n > 180) {
      return 'Koordinat bujur (longitude) tidak valid.';
    }
  }
  return null;
}

export function validatePhotoFields(body) {
  const fields = ['photoUrl', 'thumbnailUrl', 'beforePhotoUrl', 'afterPhotoUrl'];
  for (const field of fields) {
    if (body[field] !== undefined && !isSafePhotoUrl(body[field])) {
      return `Format URL atau ukuran foto pada field "${field}" tidak valid.`;
    }
  }
  if (Array.isArray(body.incidents)) {
    for (const inc of body.incidents) {
      if (inc?.photoUrl !== undefined && !isSafePhotoUrl(inc.photoUrl)) {
        return 'Format URL atau ukuran foto pada riwayat laporan tidak valid.';
      }
      if (inc?.afterPhotoUrl !== undefined && !isSafePhotoUrl(inc.afterPhotoUrl)) {
        return 'Format URL atau ukuran foto bukti penanganan tidak valid.';
      }
    }
  }
  return null;
}

export function validateStatusAndCondition(body) {
  if (body.condition !== undefined && body.condition !== null && !ALLOWED_CONDITIONS.has(body.condition)) {
    return 'Kondisi infrastruktur tidak valid.';
  }
  if (
    body.resolutionStatus !== undefined &&
    body.resolutionStatus !== null &&
    !ALLOWED_STATUSES.has(body.resolutionStatus)
  ) {
    return 'Status penanganan tidak valid.';
  }
  return null;
}

export function sanitizeCategory(category) {
  const clean = sanitizeText(category, 60);
  if (!clean) return 'Jalan';
  return ALLOWED_CATEGORIES.has(clean) ? clean : clean;
}

/**
 * Strips private reporter identifiers (email addresses & internal user UUIDs)
 * from public infrastructure responses while marking `isOwner` for the authenticated
 * author and preserving full operational fields for authenticated administrators.
 */
export function sanitizeInfrastructureForViewer(item, viewerUser) {
  if (!item) return null;
  const isAdmin = viewerUser?.role === 'admin';
  if (isAdmin) return item;

  const viewerId = viewerUser?.id || '';
  const viewerEmail = String(viewerUser?.email || '').toLowerCase();

  const sanitizedIncidents = (Array.isArray(item.incidents) ? item.incidents : []).map((inc) => {
    const isOwner = Boolean(
      viewerUser &&
        ((viewerId && inc.ownerUserId && inc.ownerUserId === viewerId) ||
          (viewerEmail && inc.reporterId && String(inc.reporterId).toLowerCase() === viewerEmail)),
    );
    const { reporterId, ownerUserId, ...publicIncident } = inc;
    return {
      ...publicIncident,
      ...(isOwner ? { isOwner: true, reporterId } : {}),
    };
  });

  return {
    ...item,
    incidents: sanitizedIncidents,
  };
}
