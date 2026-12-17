import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FileText, History, LayoutDashboard, Plus, Send, Settings, ShieldCheck } from 'lucide-react';
import { useCivic } from './context/CivicContext';
import { LandingPage } from './components/landing/LandingPage';
import { LandingNavbar } from './components/landing/LandingNavbar';
import { LoginPage } from './components/auth/LoginPage';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { CitizenHeroBanner } from './components/dashboard/CitizenHeroBanner';
import { CitizenReportFormView } from './components/dashboard/CitizenReportFormView';
import { CitizenMyReportsView } from './components/dashboard/CitizenMyReportsView';
import { CitizenProofView } from './components/dashboard/CitizenProofView';
import LaporanUlasanView from './components/dashboard/LaporanUlasanView';
import { InfrastructureDetailView } from './components/dashboard/InfrastructureDetailView';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { AdminReportsView } from './components/admin/AdminReportsView';
import { AdminVerificationView } from './components/admin/AdminVerificationView';
import { AdminInfrastructureView } from './components/admin/AdminInfrastructureView';
import { AdminHandlingView } from './components/admin/AdminHandlingView';
import { AdminHistoryView } from './components/admin/AdminHistoryView';
import { AdminUsersView } from './components/admin/AdminUsersView';
import { AdminSettingsView } from './components/admin/AdminSettingsView';

const CITIZEN_BANNER_TABS = new Set(['report-form', 'citizen-reports', 'my-reports', 'proof', 'review-report']);

export default function App() {
  const {
    activeView,
    activeTab,
    isAdmin,
    authLoading,
    accessMode,
    pendingLandingSection,
    setActiveTab,
    navigateToLogin,
  } = useCivic();
  const shouldReduceMotion = useReducedMotion();

  const pendingSectionRef = useRef(pendingLandingSection);
  pendingSectionRef.current = pendingLandingSection;

  useEffect(() => {
    if (activeView === 'landing' && pendingSectionRef.current) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView, activeTab]);

  const transition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] };
  const initialMotion = shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 };
  const animateMotion = shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 };
  const exitMotion = shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 };

  const normalizedCitizenTab =
    activeTab === 'citizen-reports' || activeTab === 'documentation' ? 'report-form' : activeTab;
  const isGuestGated =
    accessMode === 'guest' &&
    normalizedCitizenTab !== 'proof' &&
    normalizedCitizenTab !== 'review-report' &&
    normalizedCitizenTab !== 'detail';
  const showSharedCitizenBanner = !isGuestGated && CITIZEN_BANNER_TABS.has(normalizedCitizenTab);

  const getCitizenBannerProps = () => {
    if (normalizedCitizenTab === 'my-reports') {
      return {
        title: 'Status Laporan Saya',
        subtitle:
          'Pantau perkembangan setiap laporan kerusakan yang telah Anda kirim secara real-time.',
        ctaLabel: 'Buat Laporan Baru',
        ctaIcon: Plus,
        onCtaClick: () => setActiveTab('report-form'),
      };
    }
    if (normalizedCitizenTab === 'proof') {
      return {
        title: 'Bukti Penanganan',
        subtitle:
          'Dokumentasi sebelum dan sesudah perbaikan infrastruktur yang telah selesai dikerjakan di Kota Banjar.',
        ctaLabel: accessMode === 'guest' ? 'Login untuk Melapor' : 'Buat Laporan Baru',
        ctaIcon: Plus,
        onCtaClick:
          accessMode === 'guest' ? navigateToLogin : () => setActiveTab('report-form'),
      };
    }
    if (normalizedCitizenTab === 'review-report') {
      return {
        title: 'Laporan Ulasan',
        subtitle:
          'Berikan penilaian dan ulasan Anda terhadap penanganan infrastruktur di Kota Banjar.',
        ctaLabel: 'Tambah Ulasan',
        onCtaClick:
          accessMode === 'guest'
            ? navigateToLogin
            : () => window.dispatchEvent(new CustomEvent('civictrace:open-review-modal')),
      };
    }
    return {
      title: 'Lapor Kerusakan Infrastruktur',
      subtitle:
        'Laporkan kerusakan jalan, jembatan, drainase, lampu jalan, atau trotoar di wilayah Kota Banjar dengan mudah dan cepat.',
      ctaLabel: 'Mulai Lapor Sekarang',
      ctaIcon: Send,
      onCtaClick: () => {
        document.getElementById('citizen-report-form')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        window.setTimeout(() => document.getElementById('cf-loc')?.focus(), 300);
      },
    };
  };

  const renderCitizenTab = () => {
    if (isGuestGated) {
      if (authLoading) {
        return (
          <div className="py-16 text-center text-sm font-medium text-slate-500">
            Memuat halaman...
          </div>
        );
      }
      return <CitizenProofView />;
    }
    switch (normalizedCitizenTab) {
      case 'report-form':
        return <CitizenReportFormView />;
      case 'my-reports':
        return <CitizenMyReportsView />;
      case 'proof':
        return <CitizenProofView />;
      case 'review-report':
        return <LaporanUlasanView />;
      case 'detail':
        return <InfrastructureDetailView />;
      default:
        return accessMode === 'guest' ? <CitizenProofView /> : <CitizenReportFormView />;
    }
  };

  const getAdminBannerProps = () => {
    switch (activeTab) {
      case 'admin-reports':
        return {
          title: 'Manajemen Aduan',
          subtitle:
            'Tinjau seluruh aduan kerusakan jalan dan infrastruktur masyarakat lengkap dengan foto dan filter status.',
          ctaLabel: 'Buka Verifikasi',
          ctaIcon: ShieldCheck,
          onCtaClick: () => setActiveTab('admin-verification'),
        };
      case 'admin-infrastructure':
        return {
          title: 'Data Infrastruktur',
          subtitle:
            'Perbarui kondisi jalan, tambah atau sunting titik infrastruktur Kota Banjar, dan atur kategori kerusakan.',
          ctaLabel: 'Lihat Aduan Masuk',
          ctaIcon: FileText,
          onCtaClick: () => setActiveTab('admin-reports'),
        };
      case 'admin-verification':
        return {
          title: 'Verifikasi Laporan',
          subtitle:
            'Periksa kebenaran bukti kerusakan dan lokasi laporan warga sebelum diteruskan ke tim penanganan.',
          ctaLabel: 'Lihat Semua Aduan',
          ctaIcon: FileText,
          onCtaClick: () => setActiveTab('admin-reports'),
        };
      case 'admin-handling':
        return {
          title: 'Penanganan & Penyelesaian',
          subtitle:
            'Perbarui progres pekerjaan lapangan, unggah foto dokumentasi hasil perbaikan, dan catat penyelesaian.',
          ctaLabel: 'Lihat Riwayat',
          ctaIcon: History,
          onCtaClick: () => setActiveTab('admin-history'),
        };
      case 'admin-history':
        return {
          title: 'Riwayat Penyelesaian',
          subtitle:
            'Telusuri arsip laporan yang sudah ditangani lengkap dengan riwayat status dan dokumentasi perbaikan.',
          ctaLabel: 'Kembali ke Dashboard',
          ctaIcon: LayoutDashboard,
          onCtaClick: () => setActiveTab('admin-dashboard'),
        };
      case 'admin-users':
        return {
          title: 'Manajemen Pengguna',
          subtitle:
            'Kelola seluruh akun terdaftar, atur hak akses Administrator maupun Masyarakat, dan pantau aktivitasnya.',
          ctaLabel: 'Pengaturan Akun',
          ctaIcon: Settings,
          onCtaClick: () => setActiveTab('admin-settings'),
        };
      case 'admin-settings':
        return {
          title: 'Pengaturan Administrator',
          subtitle:
            'Perbarui profil administrator, ubah password akun, dan kelola sesi akses panel pengelola.',
          ctaLabel: 'Kembali ke Dashboard',
          ctaIcon: LayoutDashboard,
          onCtaClick: () => setActiveTab('admin-dashboard'),
        };
      case 'admin-dashboard':
      default:
        return {
          title: 'Dashboard Administrator',
          subtitle:
            'Pantau aktivitas laporan masyarakat, verifikasi, dan penyelesaian infrastruktur di wilayah Kota Banjar.',
          ctaLabel: 'Verifikasi Laporan',
          ctaIcon: ShieldCheck,
          onCtaClick: () => setActiveTab('admin-verification'),
        };
    }
  };

  const renderAdminTab = () => {
    switch (activeTab) {
      case 'admin-reports':
        return <AdminReportsView />;
      case 'admin-infrastructure':
        return <AdminInfrastructureView />;
      case 'admin-verification':
        return <AdminVerificationView />;
      case 'admin-handling':
        return <AdminHandlingView />;
      case 'admin-history':
        return <AdminHistoryView />;
      case 'admin-users':
        return <AdminUsersView />;
      case 'admin-settings':
        return <AdminSettingsView />;
      case 'admin-dashboard':
      default:
        return <AdminDashboardView />;
    }
  };

  const showPersistentPublicNavbar =
    activeView === 'landing' || (activeView === 'app' && accessMode === 'guest');

  return (
    <>
      {showPersistentPublicNavbar && <LandingNavbar />}
      <AnimatePresence mode="wait">
      {activeView === 'landing' ? (
        <motion.div
          key="view-landing"
          initial={initialMotion}
          animate={animateMotion}
          exit={exitMotion}
          transition={transition}
        >
          <LandingPage />
        </motion.div>
      ) : activeView === 'login' ? (
        <motion.div
          key="view-login"
          initial={initialMotion}
          animate={animateMotion}
          exit={exitMotion}
          transition={transition}
        >
          <LoginPage />
        </motion.div>
      ) : activeView === 'admin' && authLoading ? (
        <div
          key="view-admin-loading"
          className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-sm font-medium text-slate-500"
        >
          Memuat sesi administrator...
        </div>
      ) : (activeView === 'admin' || activeView === 'app') && isAdmin ? (
        <motion.div
          key="view-admin"
          initial={initialMotion}
          animate={animateMotion}
          exit={exitMotion}
          transition={transition}
        >
          <AdminLayout>
            <div className="w-full space-y-5">
              <CitizenHeroBanner {...getAdminBannerProps()} />

              <AnimatePresence mode="wait">
                <motion.div
                  key={`admin-${activeTab}`}
                  initial={initialMotion}
                  animate={animateMotion}
                  exit={exitMotion}
                  transition={transition}
                >
                  {renderAdminTab()}
                </motion.div>
              </AnimatePresence>
            </div>
          </AdminLayout>
        </motion.div>
      ) : (
        <motion.div
          key="view-app"
          initial={initialMotion}
          animate={animateMotion}
          exit={exitMotion}
          transition={transition}
        >
          <DashboardLayout>
            {showSharedCitizenBanner ? (
              <div className="w-full space-y-5">
                <CitizenHeroBanner {...getCitizenBannerProps()} />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`tab-${normalizedCitizenTab}`}
                    initial={initialMotion}
                    animate={animateMotion}
                    exit={exitMotion}
                    transition={transition}
                  >
                    {renderCitizenTab()}
                  </motion.div>
                </AnimatePresence>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`tab-${normalizedCitizenTab}`}
                  initial={initialMotion}
                  animate={animateMotion}
                  exit={exitMotion}
                  transition={transition}
                >
                  {renderCitizenTab()}
                </motion.div>
              </AnimatePresence>
            )}
          </DashboardLayout>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
