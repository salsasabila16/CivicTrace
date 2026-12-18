import { CATEGORIES_STORAGE_KEY, DEFAULT_CATEGORIES } from '../data/seedData';
import { parseRouteFromLocation } from './routes';

export const DELETED_REPORTS_STORAGE_KEY = 'civictrace_deleted_reports_v2';

export function loadStoredArray(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearLegacyLocalStorage() {
  if (typeof window === 'undefined') return;
  const legacyKeys = [
    'civictrace_demo_v3',
    'civictrace_demo_v4',
    'civictrace_demo_v5',
    'civictrace_auth_v1',
    'civictrace_users_v1',
    'civictrace_my_reports_v1',
    'civictrace_my_reports_v2',
    'civictrace_deleted_reports_v1',
  ];
  try {
    legacyKeys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore restricted storage errors
  }
}

export function getInitialRoute() {
  if (typeof window === 'undefined') {
    return { activeView: 'landing', activeTab: 'proof', selectedInfraId: null };
  }
  return parseRouteFromLocation(window.location);
}

export function loadStoredCategories() {
  if (typeof window === 'undefined') return DEFAULT_CATEGORIES;
  try {
    const raw = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) return DEFAULT_CATEGORIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((c) => typeof c === 'string' && c.trim().length > 0);
    }
    return DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}