export const MONTH_LABELS_ID = {
  '01': 'Jan',
  '02': 'Feb',
  '03': 'Mar',
  '04': 'Apr',
  '05': 'Mei',
  '06': 'Jun',
  '07': 'Jul',
  '08': 'Agu',
  '09': 'Sep',
  '10': 'Okt',
  '11': 'Nov',
  '12': 'Des',
};

export function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function formatMonthLabel(ym) {
  const [year, month] = String(ym || '').split('-');
  const shortMonth = MONTH_LABELS_ID[month] ?? month;
  return `${shortMonth} ${year}`;
}

export function formatDateId(iso, fallback = '-') {
  if (!iso) return fallback;
  const datePart = String(iso).slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return String(iso);
  const day = Number(parts[2]);
  const monthLabel = MONTH_LABELS_ID[parts[1]] ?? parts[1];
  if (!Number.isFinite(day)) return String(iso);
  return `${day} ${monthLabel} ${parts[0]}`;
}

export function getInitials(name, { isAdmin = false, fallback = 'WG' } = {}) {
  if (isAdmin) return 'AD';
  const clean = String(name || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || fallback;
}

/**
 * Formats a deterministic citizen-friendly tracking code (e.g. CT-2026-482)
 * from an incident ID.
 */
export function formatTrackingCode(incidentId) {
  let hash = 0;
  const source = String(incidentId || '');
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) % 900;
  }
  const numeric = String(100 + Math.abs(hash)).padStart(3, '0');
  const year = new Date().getFullYear();
  return `CT-${year}-${numeric}`;
}
