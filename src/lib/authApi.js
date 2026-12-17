/**
 * Client for the CivicTrace backend (server/).
 *
 * Base URL: VITE_API_URL when set, otherwise `/api` (proxied by Vite locally and Vercel in prod).
 * The session lives in an HttpOnly cookie, so no token is stored in localStorage.
 */

export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class AuthApiError extends Error {
  constructor(message, { status = 0, code = 'request_failed', details = null } = {}) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get fieldErrors() {
    return this.details?.fields || null;
  }
}

let csrfToken = null;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export function getCsrfToken() {
  return csrfToken;
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new AuthApiError(
      'Server tidak dapat dihubungi. Periksa koneksi internet Anda lalu coba lagi.',
      { code: 'network_error' },
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const error = payload?.error || {};
    throw new AuthApiError(error.message || 'Terjadi kesalahan. Silakan coba lagi.', {
      status: response.status,
      code: error.code || 'request_failed',
      details: error.details || null,
    });
  }

  return payload || {};
}

export async function fetchInfrastructures() {
  const data = await request('/infrastructures');
  return Array.isArray(data.items) ? data.items : [];
}

export async function submitCitizenReportApi(payload) {
  return request('/infrastructures/report', { method: 'POST', body: payload });
}

export async function updateCitizenReportApi(infraId, incidentId, payload) {
  const data = await request(`/infrastructures/${encodeURIComponent(infraId)}/incidents/${encodeURIComponent(incidentId)}`, {
    method: 'PATCH',
    body: payload,
  });
  return data.item;
}

export async function createInfrastructureApi(payload) {
  const data = await request('/infrastructures', { method: 'POST', body: payload });
  return data.item;
}

export async function updateInfrastructureApi(id, payload) {
  const data = await request(`/infrastructures/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
  return data.item;
}

export async function deleteInfrastructureApi(id) {
  await request(`/infrastructures/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return true;
}

export function connectInfraSSE(onEvent) {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  const es = new EventSource(`${API_BASE}/infrastructures/stream`, { withCredentials: true });
  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data));
    } catch {
      /* ignore */
    }
  };
  es.onerror = () => {
    /* EventSource auto-reconnects */
  };
  return () => es.close();
}

export const authApi = {
  getConfig: () => request('/auth/config'),

  login: ({ identifier, password, rememberMe = false }) =>
    request('/auth/login', {
      method: 'POST',
      body: {
        email_or_username: identifier,
        password,
        remember_me: Boolean(rememberMe),
      },
    }),

  register: ({ name, email, password }) =>
    request('/auth/register', {
      method: 'POST',
      body: {
        name,
        email,
        password,
      },
    }),

  me: () => request('/auth/me'),

  logout: () => request('/auth/logout', { method: 'POST' }),

  updateProfile: ({ name }) =>
    request('/auth/profile', {
      method: 'PATCH',
      body: { name },
    }),

  changePassword: ({ currentPassword, newPassword }) =>
    request('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    }),

  forgotPassword: ({ identifier }) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: { email_or_username: identifier },
    }),

  resetPassword: ({ token, password }) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: { token, password },
    }),
};

export const adminUsersApi = {
  list: async () => {
    const data = await request('/admin/users');
    return Array.isArray(data.users) ? data.users : [];
  },

  create: async ({ name, email, identifier, password, role }) => {
    const data = await request('/admin/users', {
      method: 'POST',
      body: { name, email: email || identifier, password, role },
    });
    return data.user;
  },

  update: async (id, updates) => {
    const data = await request(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates,
    });
    return data.user;
  },

  remove: async (id) => {
    await request(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return true;
  },
};

export const reviewsApi = {
  list: async () => {
    const data = await request('/reviews');
    return Array.isArray(data.reviews) ? data.reviews : [];
  },

  create: async (payload) => {
    const data = await request('/reviews', { method: 'POST', body: payload });
    return data.review;
  },

  like: async (id) => {
    const data = await request(`/reviews/${encodeURIComponent(id)}/like`, {
      method: 'POST',
    });
    return data.review;
  },
};

export function normalizeUserFromApi(user) {
  if (!user) return null;
  return {
    id: user.id || '',
    name: user.name || user.email || 'Pengguna CivicTrace',
    identifier: user.email || user.username || '',
    email: user.email || '',
    username: user.username || '',
    provider: user.provider || 'credentials',
    role: user.role === 'admin' ? 'admin' : 'user',
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
    createdAt: user.createdAt || '',
    signedInAt: new Date().toISOString(),
  };
}
