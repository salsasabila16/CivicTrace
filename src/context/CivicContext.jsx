import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  CATEGORIES_STORAGE_KEY,
  DEFAULT_CATEGORIES,
} from '../data/seedData';
import {
  adminUsersApi,
  authApi,
  connectInfraSSE,
  createInfrastructureApi,
  deleteInfrastructureApi,
  fetchInfrastructures,
  normalizeUserFromApi,
  setCsrfToken,
  submitCitizenReportApi,
  updateCitizenReportApi,
  updateInfrastructureApi,
} from '../lib/authApi';
import { computeCivicMetrics } from '../utils/civicMetrics';
import { formatTrackingCode, getTodayIso } from '../utils/formatters';
import {
  buildPathForState,
  getPageTitle,
  normalizeCitizenTab,
  parseRouteFromLocation,
} from '../utils/routes';

export { formatTrackingCode };

const DELETED_REPORTS_STORAGE_KEY = 'civictrace_deleted_reports_v2';

function loadStoredArray(key) {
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

function clearLegacyLocalStorage() {
  if (typeof window === 'undefined') return;
  try {
    // Clean old client-only demo storage so PostgreSQL is always the single source of truth.
    window.localStorage.removeItem('civictrace_demo_v3');
    window.localStorage.removeItem('civictrace_demo_v4');
    window.localStorage.removeItem('civictrace_demo_v5');
    window.localStorage.removeItem('civictrace_auth_v1');
    window.localStorage.removeItem('civictrace_users_v1');
    window.localStorage.removeItem('civictrace_my_reports_v1');
    window.localStorage.removeItem('civictrace_my_reports_v2');
    window.localStorage.removeItem('civictrace_deleted_reports_v1');
  } catch {
    // Ignore restricted storage errors
  }
}

function getInitialRoute() {
  if (typeof window === 'undefined') {
    return { activeView: 'landing', activeTab: 'proof', selectedInfraId: null };
  }
  return parseRouteFromLocation(window.location);
}

function loadStoredCategories() {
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

const CivicContext = createContext(null);

export const CivicProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const [itemsLoading, setItemsLoading] = useState(true);
  const [categories, setCategories] = useState(() => loadStoredCategories());
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [deletedReports, setDeletedReports] = useState(() => loadStoredArray(DELETED_REPORTS_STORAGE_KEY));

  // Admin access is strictly derived from the database-verified session role.
  const isAdmin = authUser?.role === 'admin';
  const accessMode = !authUser ? 'guest' : isAdmin ? 'admin' : 'user';

  const initialRouteRef = useRef(null);
  if (!initialRouteRef.current) {
    initialRouteRef.current = getInitialRoute();
  }

  const [appMode, setAppModeState] = useState('public');
  const [activeView, setActiveView] = useState(initialRouteRef.current.activeView);
  const [activeTab, setActiveTab] = useState(initialRouteRef.current.activeTab);
  const [selectedInfraId, setSelectedInfraId] = useState(initialRouteRef.current.selectedInfraId);
  const [pendingLandingSection, setPendingLandingSection] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState('Semua');

  const isPopstateNavRef = useRef(false);
  const replaceNextNavRef = useRef(false);
  const authRef = useRef({ authUser: null, isAdmin: false });
  authRef.current = { authUser, isAdmin };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.title = getPageTitle({ activeView, activeTab });

    // Wait for session restoration before altering /admin/* URLs on hard reload.
    if (authLoading && activeView === 'admin') return;

    const targetPath = buildPathForState({ activeView, activeTab, selectedInfraId });
    const preserveSearch = activeView === 'login' ? window.location.search : '';
    const preserveHash =
      activeView === 'landing' && window.location.hash && window.location.hash !== '#/login'
        ? window.location.hash
        : '';
    const nextUrl = `${targetPath}${preserveSearch}${preserveHash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (isPopstateNavRef.current) {
      isPopstateNavRef.current = false;
      replaceNextNavRef.current = false;
      return;
    }

    if (currentUrl !== nextUrl) {
      if (replaceNextNavRef.current || window.location.hash === '#/login') {
        window.history.replaceState({ activeView, activeTab, selectedInfraId }, '', nextUrl);
      } else {
        window.history.pushState({ activeView, activeTab, selectedInfraId }, '', nextUrl);
      }
    }
    replaceNextNavRef.current = false;
  }, [activeView, activeTab, selectedInfraId, authLoading]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handlePopState = () => {
      const parsed = parseRouteFromLocation(window.location);
      if (parsed.activeView === 'admin' && !authRef.current.isAdmin) {
        replaceNextNavRef.current = true;
        setActiveView(authRef.current.authUser ? 'app' : 'login');
        if (authRef.current.authUser) setActiveTab('report-form');
        return;
      }
      if (parsed.activeView === 'app' && authRef.current.isAdmin) {
        replaceNextNavRef.current = true;
        setActiveView('admin');
        setActiveTab('admin-dashboard');
        return;
      }
      if (parsed.activeView === 'app' && !authRef.current.authUser) {
        if (parsed.activeTab === 'report-form' || parsed.activeTab === 'my-reports') {
          replaceNextNavRef.current = true;
          setActiveView('login');
          return;
        }
      }
      isPopstateNavRef.current = true;
      setActiveView(parsed.activeView);
      setActiveTab(parsed.activeTab);
      if (parsed.selectedInfraId) {
        setSelectedInfraId(parsed.selectedInfraId);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    clearLegacyLocalStorage();
  }, []);

  const refreshInfrastructures = useCallback(async () => {
    try {
      const data = await fetchInfrastructures();
      setItems(data);
      setSelectedInfraId((prev) => {
        if (prev && data.some((d) => d.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch {
      // Keep current state on transient network glitch
    } finally {
      setItemsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshInfrastructures();
  }, [refreshInfrastructures]);

  useEffect(() => {
    const disconnect = connectInfraSSE((event) => {
      if (event?.scope === 'infrastructure' && event?.type !== 'connected') {
        refreshInfrastructures();
      }
    });
    return () => disconnect();
  }, [refreshInfrastructures]);

  const refreshAdminUsers = useCallback(async () => {
    if (!isAdmin) {
      setRegisteredUsers([]);
      return;
    }
    try {
      const users = await adminUsersApi.list();
      setRegisteredUsers(users);
    } catch {
      // ignore transient or unauthorized fetch failures
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshAdminUsers();
  }, [refreshAdminUsers]);

  const setAppMode = useCallback(
    (mode) => {
      if (mode === 'management' && !isAdmin) {
        setAppModeState('public');
        setActiveTab((prev) => (prev === 'reports' || prev === 'settings' ? 'overview' : prev));
        return;
      }
      setAppModeState(mode);
      if (mode === 'public') {
        setActiveTab((prev) => (prev === 'reports' || prev === 'settings' ? 'overview' : prev));
      }
    },
    [isAdmin],
  );

  const setAccessMode = useCallback(
    (mode) => {
      if (mode === 'admin') {
        if (isAdmin) setAppModeState('management');
        return;
      }
      setAppModeState('public');
    },
    [isAdmin],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    } catch {
      // storage quota or private mode
    }
  }, [categories]);

  useEffect(() => {
    if (!isAdmin && appMode === 'management') {
      setAppModeState('public');
    }
  }, [isAdmin, appMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DELETED_REPORTS_STORAGE_KEY, JSON.stringify(deletedReports));
    } catch {
      // Ignore storage errors
    }
  }, [deletedReports]);

  // Derive current user's submitted reports directly from PostgreSQL `items`
  // so logged-in citizens see their exact reports across any device/browser.
  const myReports = useMemo(() => {
    if (!authUser) return [];
    const uid = authUser.id;
    const email = (authUser.email || authUser.identifier || '').toLowerCase();
    const list = [];
    for (const infra of items) {
      for (const inc of infra.incidents || []) {
        const matchesOwner =
          Boolean(inc.isOwner) ||
          (uid && inc.ownerUserId && inc.ownerUserId === uid) ||
          (email && inc.reporterId && inc.reporterId.toLowerCase() === email);
        if (matchesOwner) {
          list.push({
            infraId: infra.id,
            incidentId: inc.id,
            trackingCode: formatTrackingCode(inc.id),
            submittedAt: inc.date || infra.lastUpdated,
            ownerIdentifier: inc.reporterId || email,
          });
        }
      }
    }
    return list;
  }, [items, authUser]);

  const selectedInfra = useMemo(
    () => items.find((item) => item.id === selectedInfraId) ?? items[0],
    [items, selectedInfraId],
  );

  const upsertLocalItem = useCallback((savedItem) => {
    if (!savedItem?.id) return;
    setItems((prev) => {
      const exists = prev.some((it) => it.id === savedItem.id);
      if (exists) return prev.map((it) => (it.id === savedItem.id ? savedItem : it));
      return [savedItem, ...prev];
    });
  }, []);

  const addIncidentReport = useCallback(
    async (input) => {
      try {
        const res = await submitCitizenReportApi(input);
        const savedItem = res.item;
        const savedIncident = res.incident;
        upsertLocalItem(savedItem);
        setSelectedInfraId(savedItem.id);
        const trackingCode = formatTrackingCode(savedIncident.id);
        return {
          ok: true,
          infraId: savedItem.id,
          incidentId: savedIncident.id,
          trackingCode,
        };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Gagal menyimpan laporan ke database. Silakan coba lagi.',
        };
      }
    },
    [upsertLocalItem],
  );

  const updateCitizenReport = useCallback(
    async (infraId, incidentId, patch) => {
      if (!infraId || !incidentId || !patch) {
        return { ok: false, error: 'Data laporan tidak valid.' };
      }
      try {
        const savedItem = await updateCitizenReportApi(infraId, incidentId, patch);
        upsertLocalItem(savedItem);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Laporan tidak dapat diperbarui.',
        };
      }
    },
    [upsertLocalItem],
  );

  const persistItemUpdate = useCallback(
    async (infraId, payload) => {
      try {
        const saved = await updateInfrastructureApi(infraId, payload);
        upsertLocalItem(saved);
        return { ok: true, item: saved };
      } catch (error) {
        // Re-sync from PostgreSQL so UI never drifts from DB truth
        refreshInfrastructures();
        return { ok: false, error: error?.message || 'Gagal memperbarui data di database.' };
      }
    },
    [upsertLocalItem, refreshInfrastructures],
  );

  const updateIncidentStatus = useCallback(
    async (infraId, incidentId, newStatus) => {
      const item = itemsRef.current.find((it) => it.id === infraId);
      if (!item) return { ok: false, error: 'Data tidak ditemukan.' };
      const today = getTodayIso();
      const nowIso = new Date().toISOString();
      const updatedIncidents = (item.incidents || []).map((inc) => {
        if (inc.id !== incidentId) return inc;
        return {
          ...inc,
          resolutionStatus: newStatus,
          ...(newStatus === 'Selesai' ? { completedAt: nowIso } : {}),
          statusHistory: [
            ...(inc.statusHistory || []),
            {
              status: newStatus,
              note: `Status diperbarui menjadi ${newStatus}.`,
              at: nowIso,
              by: authUser?.name || 'Pengelola',
            },
          ],
        };
      });
      const latest = updatedIncidents[updatedIncidents.length - 1];
      const isUpdatingLatest = Boolean(latest && latest.id === incidentId);
      const allResolved = updatedIncidents.every((inc) => inc.resolutionStatus === 'Selesai');
      let nextCondition = item.condition;
      if (isUpdatingLatest && latest) {
        nextCondition =
          newStatus === 'Selesai'
            ? 'Baik'
            : latest.condition === 'Baik'
              ? 'Rusak Ringan'
              : latest.condition;
      } else if (allResolved && newStatus === 'Selesai') {
        nextCondition = 'Baik';
      }

      return persistItemUpdate(infraId, {
        incidents: updatedIncidents,
        resolutionStatus: latest ? latest.resolutionStatus : newStatus,
        condition: nextCondition,
        lastUpdated: today,
      });
    },
    [authUser, persistItemUpdate],
  );

  const updateAfterPhoto = useCallback(
    async (infraId, photoUrl) => {
      return persistItemUpdate(infraId, {
        afterPhotoUrl: photoUrl,
        afterCaption: photoUrl ? 'Dokumentasi bukti penanganan terbaru oleh petugas' : '',
        lastUpdated: getTodayIso(),
      });
    },
    [persistItemUpdate],
  );

  const updateInfrastructureManagement = useCallback(
    async (infraId, updates) => {
      const item = itemsRef.current.find((it) => it.id === infraId);
      if (!item) return { ok: false, error: 'Data tidak ditemukan.' };
      const today = getTodayIso();
      const nextStatus = updates.resolutionStatus ?? item.resolutionStatus;
      const nextCondition = updates.condition ?? item.condition;
      const nextBeforePhoto = updates.beforePhotoUrl !== undefined ? updates.beforePhotoUrl : item.beforePhotoUrl;
      const nextBeforeCaption = updates.beforeCaption !== undefined ? updates.beforeCaption : item.beforeCaption;
      const nextAfterPhoto = updates.afterPhotoUrl !== undefined ? updates.afterPhotoUrl : item.afterPhotoUrl;
      const nextAfterCaption = updates.afterCaption !== undefined ? updates.afterCaption : item.afterCaption;
      const nextThumbnail =
        nextStatus === 'Selesai' && nextAfterPhoto?.trim()
          ? nextAfterPhoto
          : nextBeforePhoto?.trim()
            ? nextBeforePhoto
            : item.thumbnailUrl;

      let nextIncidents = (item.incidents || []).map((inc, idx) => {
        if (nextStatus === 'Selesai' && inc.resolutionStatus !== 'Selesai') {
          return { ...inc, resolutionStatus: 'Selesai' };
        }
        if (idx !== item.incidents.length - 1) return inc;
        return { ...inc, resolutionStatus: nextStatus };
      });

      const trimmedNote = updates.managementNote?.trim();
      if (trimmedNote) {
        const noteIncident = {
          id: `inc-mgmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: today,
          title:
            nextStatus === 'Selesai'
              ? 'Penanganan Selesai dan Verifikasi Lapangan'
              : 'Pembaruan Status Penanganan',
          description: trimmedNote,
          type: nextStatus === 'Selesai' ? 'Perbaikan' : 'Inspeksi',
          condition: nextCondition,
          resolutionStatus: nextStatus,
          reporter: authUser?.name || 'Pengelola Infrastruktur',
          category: item.category,
          ...(nextAfterPhoto?.trim() ? { photoUrl: nextAfterPhoto.trim() } : {}),
        };
        nextIncidents = [...nextIncidents, noteIncident];
      }

      return persistItemUpdate(infraId, {
        resolutionStatus: nextStatus,
        condition: nextCondition,
        beforePhotoUrl: nextBeforePhoto,
        beforeCaption: nextBeforeCaption,
        afterPhotoUrl: nextAfterPhoto,
        afterCaption: nextAfterCaption,
        thumbnailUrl: nextThumbnail,
        lastUpdated: today,
        incidents: nextIncidents,
      });
    },
    [authUser, persistItemUpdate],
  );

  const verifyReport = useCallback(
    async (infraId, incidentId, { decision, reason = '', actor = 'Administrator' }) => {
      const item = itemsRef.current.find((it) => it.id === infraId);
      if (!item) return { ok: false, error: 'Laporan tidak ditemukan.' };
      const today = getTodayIso();
      const now = new Date().toISOString();
      const accepted = decision !== 'reject';
      const nextStatus = accepted ? 'Diverifikasi' : 'Ditolak';
      const cleanReason = reason.trim();

      const incidents = (item.incidents || []).map((inc) => {
        if (inc.id !== incidentId) return inc;
        return {
          ...inc,
          resolutionStatus: nextStatus,
          verificationStatus: accepted ? 'accepted' : 'rejected',
          rejectionReason: accepted ? '' : cleanReason,
          verifiedAt: now,
          verifiedBy: actor,
          statusHistory: [
            ...(inc.statusHistory || []),
            {
              status: nextStatus,
              note: accepted
                ? 'Laporan diverifikasi sebagai laporan valid dan masuk antrean penanganan.'
                : `Laporan ditolak. Alasan: ${cleanReason}`,
              at: now,
              by: actor,
            },
          ],
        };
      });
      const latest = incidents[incidents.length - 1];
      return persistItemUpdate(infraId, {
        incidents,
        ...(latest?.id === incidentId ? { resolutionStatus: nextStatus } : {}),
        lastUpdated: today,
      });
    },
    [persistItemUpdate],
  );

  const handleReport = useCallback(
    async (
      infraId,
      incidentId,
      { status, note = '', afterPhotoUrl, afterCaption = '', condition, actor = 'Administrator' },
    ) => {
      const item = itemsRef.current.find((it) => it.id === infraId);
      if (!item) return { ok: false, error: 'Laporan tidak ditemukan.' };
      const today = getTodayIso();
      const now = new Date().toISOString();
      const cleanNote = note.trim();
      const hasPhotoField = afterPhotoUrl !== undefined;
      const cleanPhoto = hasPhotoField ? String(afterPhotoUrl || '').trim() : '';
      const cleanCaption = afterCaption.trim();

      const incidents = (item.incidents || []).map((inc) => {
        if (inc.id !== incidentId) return inc;
        return {
          ...inc,
          resolutionStatus: status,
          ...(condition ? { condition } : {}),
          followUpNote: cleanNote || inc.followUpNote,
          ...(hasPhotoField ? { afterPhotoUrl: cleanPhoto } : {}),
          ...(status === 'Selesai' ? { completedAt: now, completedBy: actor } : {}),
          statusHistory: [
            ...(inc.statusHistory || []),
            {
              status,
              note: cleanNote || `Status diperbarui menjadi ${status}.`,
              at: now,
              by: actor,
            },
          ],
        };
      });

      const latest = incidents[incidents.length - 1];
      const isLatest = latest?.id === incidentId;
      const allResolved = incidents
        .filter((inc) => inc.resolutionStatus !== 'Ditolak')
        .every((inc) => inc.resolutionStatus === 'Selesai');
      const nextCondition = condition
        ? condition
        : status === 'Selesai' && (isLatest || allResolved)
          ? 'Baik'
          : item.condition;
      const nextAfterPhoto = hasPhotoField ? cleanPhoto : item.afterPhotoUrl;
      const nextAfterCaption = hasPhotoField
        ? cleanPhoto
          ? cleanCaption || cleanNote || 'Dokumentasi setelah penanganan.'
          : ''
        : cleanCaption || item.afterCaption;
      const nextThumbnail =
        status === 'Selesai' && isLatest && nextAfterPhoto
          ? nextAfterPhoto
          : item.beforePhotoUrl || item.thumbnailUrl;

      return persistItemUpdate(infraId, {
        incidents,
        ...(isLatest ? { resolutionStatus: status } : {}),
        condition: nextCondition,
        afterPhotoUrl: nextAfterPhoto,
        afterCaption: nextAfterCaption,
        thumbnailUrl: nextThumbnail,
        lastUpdated: today,
      });
    },
    [persistItemUpdate],
  );

  const updateInfrastructureDetails = useCallback(
    async (infraId, updates) => {
      return persistItemUpdate(infraId, {
        ...updates,
        lastUpdated: getTodayIso(),
      });
    },
    [persistItemUpdate],
  );

  const addInfrastructureLocation = useCallback(
    async (input) => {
      const today = getTodayIso();
      const cleanPhoto = input.beforePhotoUrl?.trim() || '';
      const payload = {
        name: input.name.trim(),
        category: input.category,
        address: input.address.trim(),
        district: input.district.trim(),
        lat: Number(input.lat),
        lng: Number(input.lng),
        condition: input.condition || 'Rusak Ringan',
        resolutionStatus: input.condition === 'Baik' ? 'Selesai' : 'Diverifikasi',
        lastUpdated: today,
        thumbnailUrl: cleanPhoto,
        beforePhotoUrl: cleanPhoto,
        afterPhotoUrl: '',
        beforeCaption: input.beforeCaption?.trim() || 'Dokumentasi kondisi awal infrastruktur.',
        afterCaption: '',
        summary: input.summary?.trim() || 'Titik infrastruktur terdaftar pada basis data Kota Banjar.',
        incidents: [],
      };
      try {
        const saved = await createInfrastructureApi(payload);
        upsertLocalItem(saved);
        return { ok: true, item: saved };
      } catch (error) {
        return { ok: false, error: error?.message || 'Gagal menambah lokasi ke database.' };
      }
    },
    [upsertLocalItem],
  );

  const deleteInfrastructureLocation = useCallback(async (infraId) => {
    try {
      await deleteInfrastructureApi(infraId);
      setItems((prev) => prev.filter((item) => item.id !== infraId));
      setSelectedInfraId((prevId) => (prevId === infraId ? null : prevId));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || 'Gagal menghapus lokasi dari database.' };
    }
  }, []);

  const deleteInfrastructureReport = useCallback(
    async (infraId, { reasonCategory = 'Lainnya', reason = '', deletedBy = 'Admin Pengelola' } = {}) => {
      const cleanReason = (reason || '').trim();
      if (cleanReason.length < 10) {
        return { ok: false, error: 'Alasan penghapusan wajib diisi minimal 10 karakter.' };
      }
      const target = itemsRef.current.find((item) => item.id === infraId);
      if (!target) {
        return { ok: false, error: 'Laporan tidak ditemukan.' };
      }
      try {
        await deleteInfrastructureApi(infraId);
      } catch (error) {
        return { ok: false, error: error?.message || 'Gagal menghapus data di database.' };
      }

      const citizenIncident =
        (target.incidents || []).find((inc) => inc.reporter && inc.reporter !== 'Pengelola Infrastruktur') ||
        target.incidents?.[0];
      const entry = {
        id: `del-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        infraId: target.id,
        name: target.name,
        address: target.address,
        district: target.district,
        category: target.category,
        reporter: citizenIncident?.reporter || 'Warga Pelapor',
        reportedDate: target.lastUpdated,
        originalTitle: citizenIncident?.title || target.name,
        reasonCategory,
        reason: cleanReason,
        deletedBy,
        deletedAt: new Date().toISOString(),
        snapshot: target,
      };
      setDeletedReports((prev) => [entry, ...prev]);
      setItems((prev) => prev.filter((item) => item.id !== infraId));
      setSelectedInfraId((prevId) => (prevId === infraId ? null : prevId));
      return { ok: true };
    },
    [],
  );

  const restoreDeletedReport = useCallback(
    async (entryId) => {
      const entry = deletedReports.find((item) => item.id === entryId);
      if (!entry || !entry.snapshot) {
        return { ok: false, error: 'Arsip laporan tidak dapat dipulihkan.' };
      }
      try {
        const restored = await createInfrastructureApi(entry.snapshot);
        upsertLocalItem(restored);
        setDeletedReports((prev) => prev.filter((item) => item.id !== entryId));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error?.message || 'Gagal memulihkan arsip ke database.' };
      }
    },
    [deletedReports, upsertLocalItem],
  );

  const permanentlyDeleteReport = useCallback((entryId) => {
    setDeletedReports((prev) => prev.filter((item) => item.id !== entryId));
    return { ok: true };
  }, []);

  const permanentlyDeleteAllReports = useCallback(() => {
    setDeletedReports([]);
    return { ok: true };
  }, []);

  const addCategory = useCallback(
    (name) => {
      const clean = name.trim();
      if (!clean) return { ok: false, error: 'Nama kategori wajib diisi.' };
      if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: 'Kategori sudah tersedia.' };
      }
      setCategories((prev) => [...prev, clean]);
      return { ok: true };
    },
    [categories],
  );

  const renameCategory = useCallback(
    (oldName, newName) => {
      const clean = newName.trim();
      if (!clean) return { ok: false, error: 'Nama kategori baru wajib diisi.' };
      if (
        oldName.toLowerCase() !== clean.toLowerCase() &&
        categories.some((c) => c.toLowerCase() === clean.toLowerCase())
      ) {
        return { ok: false, error: 'Nama kategori tersebut sudah ada.' };
      }
      setCategories((prev) => prev.map((c) => (c === oldName ? clean : c)));
      return { ok: true };
    },
    [categories],
  );

  const deleteCategory = useCallback(
    (name) => {
      if (categories.length <= 1) {
        return { ok: false, error: 'Minimal harus terdapat satu kategori aktif.' };
      }
      const inUse = items.some((item) => item.category === name);
      if (inUse) {
        return {
          ok: false,
          error: 'Kategori masih digunakan oleh data infrastruktur. Ubah kategori lokasi terkait terlebih dahulu.',
        };
      }
      setCategories((prev) => prev.filter((c) => c !== name));
      return { ok: true };
    },
    [categories, items],
  );

  const addManagedUser = useCallback(async ({ name, identifier, password, role }) => {
    try {
      const created = await adminUsersApi.create({
        name: name?.trim(),
        email: identifier?.trim(),
        password,
        role: role === 'admin' ? 'admin' : 'user',
      });
      setRegisteredUsers((prev) => [created, ...prev]);
      return { ok: true, user: created };
    } catch (error) {
      return { ok: false, error: error?.message || 'Gagal menambah pengguna ke database.' };
    }
  }, []);

  const updateManagedUser = useCallback(
    async (idOrIdentifier, updates) => {
      const target = registeredUsers.find(
        (u) =>
          u.id === idOrIdentifier ||
          u.identifier?.toLowerCase() === String(idOrIdentifier || '').toLowerCase(),
      );
      if (!target?.id) {
        return { ok: false, error: 'Pengguna tidak ditemukan.' };
      }
      try {
        const updated = await adminUsersApi.update(target.id, updates);
        setRegisteredUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        if (authUser?.id && authUser.id === updated.id) {
          setAuthUser((prev) => (prev ? { ...prev, name: updated.name, role: updated.role } : prev));
        }
        return { ok: true, user: updated };
      } catch (error) {
        return { ok: false, error: error?.message || 'Gagal memperbarui pengguna.' };
      }
    },
    [registeredUsers, authUser],
  );

  const removeManagedUser = useCallback(
    async (idOrIdentifier) => {
      const target = registeredUsers.find(
        (u) =>
          u.id === idOrIdentifier ||
          u.identifier?.toLowerCase() === String(idOrIdentifier || '').toLowerCase(),
      );
      if (!target?.id) {
        return { ok: false, error: 'Pengguna tidak ditemukan.' };
      }
      try {
        await adminUsersApi.remove(target.id);
        setRegisteredUsers((prev) => prev.filter((u) => u.id !== target.id));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error?.message || 'Gagal menghapus pengguna.' };
      }
    },
    [registeredUsers],
  );

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || 'Gagal mengubah password.' };
    }
  }, []);

  const updateProfileName = useCallback(async (name) => {
    const cleanName = name.trim();
    if (!cleanName) {
      return { ok: false, error: 'Nama tidak boleh kosong.' };
    }
    try {
      const res = await authApi.updateProfile({ name: cleanName });
      const updated = normalizeUserFromApi(res.user);
      if (updated) {
        setAuthUser((prev) => (prev ? { ...prev, name: updated.name } : updated));
        setRegisteredUsers((prev) =>
          prev.map((u) => (u.id === updated.id ? { ...u, name: updated.name } : u)),
        );
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || 'Gagal memperbarui profil.' };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    refreshInfrastructures();
  }, [refreshInfrastructures]);

  const openInfraDetail = useCallback(
    (id) => {
      setSelectedInfraId(id);
      if (isAdmin) {
        setActiveTab('admin-reports');
        setActiveView('admin');
        return;
      }
      setActiveView('app');
      setActiveTab('detail');
    },
    [isAdmin],
  );

  const navigateToApp = useCallback(
    (tab = 'report-form', infraId) => {
      if (infraId) {
        setSelectedInfraId(infraId);
      }
      const normalizedTab = normalizeCitizenTab(tab);
      if (isAdmin) {
        setActiveTab(
          normalizedTab === 'proof' || normalizedTab === 'my-reports' || normalizedTab === 'detail'
            ? 'admin-reports'
            : 'admin-dashboard',
        );
        setActiveView('admin');
        return;
      }
      if (!authUser) {
        if (normalizedTab === 'report-form' || normalizedTab === 'my-reports') {
          setActiveView('login');
          return;
        }
        if (normalizedTab === 'detail' || normalizedTab === 'review-report') {
          setActiveTab(normalizedTab);
        } else {
          setActiveTab('proof');
        }
      } else if (
        normalizedTab === 'my-reports' ||
        normalizedTab === 'proof' ||
        normalizedTab === 'detail' ||
        normalizedTab === 'report-form' ||
        normalizedTab === 'review-report'
      ) {
        setActiveTab(normalizedTab);
      } else {
        setActiveTab('report-form');
      }
      setActiveView('app');
    },
    [authUser, isAdmin],
  );

  const navigateToLanding = useCallback((sectionId = null) => {
    setPendingLandingSection(typeof sectionId === 'string' ? sectionId : null);
    setActiveView('landing');
  }, []);

  const clearPendingLandingSection = useCallback(() => {
    setPendingLandingSection(null);
  }, []);

  const navigateToLogin = useCallback(() => {
    setActiveView('login');
  }, []);

  const navigateToAdmin = useCallback(
    (tab = 'admin-dashboard') => {
      if (!isAdmin) {
        replaceNextNavRef.current = true;
        setActiveView(authUser ? 'app' : 'login');
        return;
      }
      setActiveTab(tab);
      setActiveView('admin');
    },
    [isAdmin, authUser],
  );

  // Kept as safe wrappers: only real authenticated admins can enter admin view.
  const enterAdminPreview = useCallback(
    (tab = 'admin-dashboard') => {
      navigateToAdmin(tab);
    },
    [navigateToAdmin],
  );

  const exitAdminPreview = useCallback(() => {
    setActiveTab(authUser ? 'report-form' : 'proof');
    setActiveView('app');
  }, [authUser]);

  const loginUser = useCallback((user) => {
    const sessionUser = {
      id: user.id || '',
      name: user.name?.trim() || user.identifier?.trim() || 'Pengguna CivicTrace',
      identifier: user.identifier?.trim() || user.email?.trim() || '',
      email: user.email?.trim() || user.identifier?.trim() || '',
      username: user.username?.trim() || '',
      provider: user.provider || 'credentials',
      role: user.role === 'admin' ? 'admin' : 'user',
      ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
      signedInAt: new Date().toISOString(),
    };
    setAuthUser(sessionUser);
    try {
      window.sessionStorage.setItem('civictrace_view_v1', sessionUser.role === 'admin' ? 'admin' : 'app');
    } catch {
      // Ignore storage errors
    }
    if (sessionUser.role === 'admin') {
      setActiveTab('admin-dashboard');
      setActiveView('admin');
    } else {
      setActiveTab('report-form');
      setActiveView('app');
    }
  }, []);

  const logoutUser = useCallback(() => {
    authApi
      .logout()
      .catch(() => {
        // Clear local session even if server is temporarily unreachable
      })
      .finally(() => setCsrfToken(null));
    setAuthUser(null);
    setRegisteredUsers([]);
    try {
      window.sessionStorage.removeItem('civictrace_view_v1');
    } catch {
      // Ignore storage errors
    }
    setActiveView('login');
  }, []);

  // Restore the authenticated session from the HttpOnly server cookie on reload.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const googleReturned = params.get('auth') === 'success';
    const googleError = Boolean(params.get('auth_error'));
    const hasResetToken = params.has('reset_token');

    if (googleReturned) {
      params.delete('auth');
      params.delete('auth_new');
      const search = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`);
    }
    if (googleError) {
      replaceNextNavRef.current = true;
      setActiveView('login');
    }

    authApi
      .me()
      .then((result) => {
        if (cancelled) return;
        setCsrfToken(result.csrfToken);
        const user = normalizeUserFromApi(result.user);
        if (!user) return;
        const sessionUser = { ...user, signedInAt: new Date().toISOString() };
        setAuthUser(sessionUser);

        const initial = initialRouteRef.current;
        if (googleReturned) {
          loginUser(user);
          return;
        }
        if (initial.activeView === 'admin' && sessionUser.role !== 'admin') {
          replaceNextNavRef.current = true;
          setActiveTab('report-form');
          setActiveView('app');
          return;
        }
        if (initial.activeView === 'app' && sessionUser.role === 'admin') {
          replaceNextNavRef.current = true;
          setActiveTab('admin-dashboard');
          setActiveView('admin');
          return;
        }
        if (initial.activeView === 'login' && !hasResetToken) {
          replaceNextNavRef.current = true;
          if (sessionUser.role === 'admin') {
            setActiveTab('admin-dashboard');
            setActiveView('admin');
          } else {
            setActiveTab('report-form');
            setActiveView('app');
          }
        }
      })
      .catch((error) => {
        if (cancelled) return;
        if (googleReturned) {
          replaceNextNavRef.current = true;
          setActiveView('login');
          return;
        }
        if (error?.status === 401) {
          setCsrfToken(null);
          setAuthUser(null);
          try {
            window.sessionStorage.removeItem('civictrace_view_v1');
          } catch {
            // Ignore storage errors
          }
          setActiveView((view) => {
            if (view === 'admin') {
              replaceNextNavRef.current = true;
              return 'login';
            }
            if (
              view === 'app' &&
              (initialRouteRef.current.activeTab === 'report-form' ||
                initialRouteRef.current.activeTab === 'my-reports')
            ) {
              replaceNextNavRef.current = true;
              return 'login';
            }
            return view;
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAuthLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loginUser]);

  const metrics = useMemo(() => computeCivicMetrics(items, categories), [items, categories]);

  const value = useMemo(
    () => ({
      items,
      itemsLoading,
      categories,
      authUser,
      authLoading,
      isAdmin,
      registeredUsers,
      appMode,
      accessMode,
      myReports,
      deletedReports,
      activeView,
      activeTab,
      selectedInfraId,
      selectedInfra,
      pendingLandingSection,
      clearPendingLandingSection,
      searchQuery,
      selectedDistrictFilter,
      setAppMode,
      setAccessMode,
      setActiveTab,
      setSelectedInfraId,
      setSearchQuery,
      setSelectedDistrictFilter,
      refreshInfrastructures,
      addIncidentReport,
      updateCitizenReport,
      updateIncidentStatus,
      updateAfterPhoto,
      updateInfrastructureManagement,
      updateInfrastructureDetails,
      addInfrastructureLocation,
      deleteInfrastructureLocation,
      deleteInfrastructureReport,
      restoreDeletedReport,
      permanentlyDeleteReport,
      permanentlyDeleteAllReports,
      addCategory,
      renameCategory,
      deleteCategory,
      verifyReport,
      handleReport,
      addManagedUser,
      updateManagedUser,
      removeManagedUser,
      changePassword,
      updateProfileName,
      resetDemoData,
      openInfraDetail,
      navigateToApp,
      navigateToAdmin,
      enterAdminPreview,
      exitAdminPreview,
      navigateToLanding,
      navigateToLogin,
      loginUser,
      logoutUser,
      ...metrics,
    }),
    [
      items,
      itemsLoading,
      categories,
      authUser,
      authLoading,
      isAdmin,
      registeredUsers,
      appMode,
      accessMode,
      myReports,
      deletedReports,
      activeView,
      activeTab,
      selectedInfraId,
      selectedInfra,
      pendingLandingSection,
      clearPendingLandingSection,
      searchQuery,
      selectedDistrictFilter,
      setAppMode,
      setAccessMode,
      refreshInfrastructures,
      addIncidentReport,
      updateCitizenReport,
      updateIncidentStatus,
      updateAfterPhoto,
      updateInfrastructureManagement,
      updateInfrastructureDetails,
      addInfrastructureLocation,
      deleteInfrastructureLocation,
      deleteInfrastructureReport,
      restoreDeletedReport,
      permanentlyDeleteReport,
      permanentlyDeleteAllReports,
      addCategory,
      renameCategory,
      deleteCategory,
      verifyReport,
      handleReport,
      addManagedUser,
      updateManagedUser,
      removeManagedUser,
      changePassword,
      updateProfileName,
      resetDemoData,
      openInfraDetail,
      navigateToApp,
      navigateToAdmin,
      enterAdminPreview,
      exitAdminPreview,
      navigateToLanding,
      navigateToLogin,
      loginUser,
      logoutUser,
      metrics,
    ],
  );

  return <CivicContext.Provider value={value}>{children}</CivicContext.Provider>;
};

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) {
    throw new Error('useCivic must be used within a CivicProvider');
  }
  return ctx;
}
