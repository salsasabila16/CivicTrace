const CITIZEN_TAB_TO_PATH = {
  'report-form': '/kirim-laporan',
  'my-reports': '/status-laporan',
  proof: '/semua-laporan',
  'review-report': '/ulasan',
};

const ADMIN_TAB_TO_PATH = {
  'admin-dashboard': '/admin',
  'admin-reports': '/admin/aduan',
  'admin-verification': '/admin/verifikasi',
  'admin-infrastructure': '/admin/infrastruktur',
  'admin-handling': '/admin/penanganan',
  'admin-history': '/admin/riwayat',
  'admin-users': '/admin/pengguna',
  'admin-settings': '/admin/pengaturan',
};

const PATH_TO_ROUTE = {
  '/': { activeView: 'landing', activeTab: 'proof' },
  '/login': { activeView: 'login', activeTab: 'proof' },
  '/kirim-laporan': { activeView: 'app', activeTab: 'report-form' },
  '/lapor': { activeView: 'app', activeTab: 'report-form' },
  '/status-laporan': { activeView: 'app', activeTab: 'my-reports' },
  '/semua-laporan': { activeView: 'app', activeTab: 'proof' },
  '/bukti-penanganan': { activeView: 'app', activeTab: 'proof' },
  '/ulasan': { activeView: 'app', activeTab: 'review-report' },
  '/laporan': { activeView: 'app', activeTab: 'detail' },
  '/admin': { activeView: 'admin', activeTab: 'admin-dashboard' },
  '/admin/aduan': { activeView: 'admin', activeTab: 'admin-reports' },
  '/admin/verifikasi': { activeView: 'admin', activeTab: 'admin-verification' },
  '/admin/infrastruktur': { activeView: 'admin', activeTab: 'admin-infrastructure' },
  '/admin/penanganan': { activeView: 'admin', activeTab: 'admin-handling' },
  '/admin/riwayat': { activeView: 'admin', activeTab: 'admin-history' },
  '/admin/pengguna': { activeView: 'admin', activeTab: 'admin-users' },
  '/admin/pengaturan': { activeView: 'admin', activeTab: 'admin-settings' },
};

const PAGE_TITLES = {
  landing: 'CivicTrace | Pemantauan Infrastruktur Kota Banjar',
  login: 'Masuk Akun | CivicTrace',
  'report-form': 'Kirim Laporan | CivicTrace',
  'my-reports': 'Status Laporan Saya | CivicTrace',
  proof: 'Semua Laporan & Bukti Penanganan | CivicTrace',
  'review-report': 'Laporan Ulasan | CivicTrace',
  detail: 'Detail Laporan Infrastruktur | CivicTrace',
  'admin-dashboard': 'Dashboard Administrator | CivicTrace',
  'admin-reports': 'Manajemen Aduan | CivicTrace Admin',
  'admin-verification': 'Verifikasi Laporan | CivicTrace Admin',
  'admin-infrastructure': 'Data Infrastruktur | CivicTrace Admin',
  'admin-handling': 'Penanganan Laporan | CivicTrace Admin',
  'admin-history': 'Riwayat Penyelesaian | CivicTrace Admin',
  'admin-users': 'Manajemen Pengguna | CivicTrace Admin',
  'admin-settings': 'Pengaturan Administrator | CivicTrace Admin',
};

function normalizePathname(pathname) {
  if (!pathname || pathname === '/') return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

export function normalizeCitizenTab(tab) {
  if (tab === 'documentation' || tab === 'citizen-reports') return 'report-form';
  return tab;
}

export function parseRouteFromLocation(locationLike) {
  if (!locationLike) {
    return { activeView: 'landing', activeTab: 'proof', selectedInfraId: null };
  }

  const pathname = normalizePathname(locationLike.pathname);
  const search = locationLike.search || '';
  const hash = locationLike.hash || '';

  if (hash === '#/login' || new URLSearchParams(search).has('reset_token')) {
    return { activeView: 'login', activeTab: 'proof', selectedInfraId: null };
  }

  if (pathname.startsWith('/laporan/')) {
    const rawId = pathname.slice('/laporan/'.length);
    try {
      const id = decodeURIComponent(rawId).trim();
      if (id) {
        return { activeView: 'app', activeTab: 'detail', selectedInfraId: id };
      }
    } catch {
      return { activeView: 'app', activeTab: 'detail', selectedInfraId: null };
    }
  }

  const matched = PATH_TO_ROUTE[pathname];
  if (matched) {
    return { ...matched, selectedInfraId: null };
  }

  return { activeView: 'landing', activeTab: 'proof', selectedInfraId: null };
}

export function buildPathForState({ activeView, activeTab, selectedInfraId }) {
  if (activeView === 'landing') return '/';
  if (activeView === 'login') return '/login';

  if (activeView === 'admin') {
    return ADMIN_TAB_TO_PATH[activeTab] || '/admin';
  }

  const tab = normalizeCitizenTab(activeTab);
  if (tab === 'detail') {
    return selectedInfraId ? `/laporan/${encodeURIComponent(selectedInfraId)}` : '/laporan';
  }
  return CITIZEN_TAB_TO_PATH[tab] || '/semua-laporan';
}

export function getPageTitle({ activeView, activeTab }) {
  if (activeView === 'landing') return PAGE_TITLES.landing;
  if (activeView === 'login') return PAGE_TITLES.login;
  const tab = activeView === 'admin' ? activeTab : normalizeCitizenTab(activeTab);
  return PAGE_TITLES[tab] || PAGE_TITLES.landing;
}
