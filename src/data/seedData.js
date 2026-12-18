export const DEMO_STORAGE_KEY = 'civictrace_demo_v5';
export const CATEGORIES_STORAGE_KEY = 'civictrace_categories_v1';
export const DEFAULT_CATEGORIES = [
    'Jalan',
    'Jembatan',
    'Drainase',
    'Lampu Jalan',
    'Trotoar',
];
export const BANJAR_BOUNDS = {
    minLat: -7.435,
    maxLat: -7.315,
    minLng: 108.485,
    maxLng: 108.62,
};
export const BANJAR_DISTRICTS = [
    'Kecamatan Banjar',
    'Kecamatan Pataruman',
    'Kecamatan Purwaharja',
    'Kecamatan Langensari',
];
export function isWithinBanjarBounds(lat, lng) {
    return (Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= BANJAR_BOUNDS.minLat &&
        lat <= BANJAR_BOUNDS.maxLat &&
        lng >= BANJAR_BOUNDS.minLng &&
        lng <= BANJAR_BOUNDS.maxLng);
}
// Lokasi "Berulang" = punya minimal 2 insiden bertipe Kerusakan.
export function getDamageIncidentCount(item) {
    if (!item || !Array.isArray(item.incidents)) return 0;
    return item.incidents.filter((inc) => inc?.type === 'Kerusakan').length;
}
export function isRecurringLocation(item) {
    return getDamageIncidentCount(item) >= 2;
}
// Berulang dan belum selesai.
export function isActiveRecurringLocation(item) {
    if (!item) return false;
    return (getDamageIncidentCount(item) >= 2 &&
        item.condition !== 'Baik' &&
        item.resolutionStatus !== 'Selesai');
}

export const SEED_INFRASTRUCTURES = [];
