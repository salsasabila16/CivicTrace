import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  FilePlus2,
  History,
  ImageOff,
  MapPin,
  Search,
} from 'lucide-react';
import { useCivic } from '../../context/CivicContext';
import {
  ReportDetailModal,
  ReportStatusBadge,
  formatDateId,
  formatResolutionDuration,
} from '../shared/reportUi';
import { cn } from '../../utils/cn';

const PUBLIC_VISIBLE_STATUSES = ['Diverifikasi', 'Dalam Penanganan', 'Selesai'];
const PUBLIC_VISIBLE_STATUS_SET = new Set(PUBLIC_VISIBLE_STATUSES);

export const PublicExplorationPanel = ({ limit = 3, fullPage = false }) => {
  const {
    reports,
    categories,
    totalReports,
    pendingReports,
    inProgressReports,
    completedReports,
    openInfraDetail,
    navigateToApp,
  } = useCivic();

  const [exploreTab, setExploreTab] = useState('all'); // 'all' | 'resolved'
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [selectedReport, setSelectedReport] = useState(null);

  const publicReports = useMemo(
    () => reports.filter((r) => PUBLIC_VISIBLE_STATUS_SET.has(r.resolutionStatus)),
    [reports],
  );
  const sourceReports = useMemo(
    () => (fullPage ? publicReports.slice(limit) : publicReports),
    [publicReports, fullPage, limit],
  );
  const publicTotal = sourceReports.length;
  const publicCompleted = useMemo(
    () => sourceReports.filter((r) => r.resolutionStatus === 'Selesai').length,
    [sourceReports],
  );

  const completionRate = totalReports > 0 ? Math.round((completedReports / totalReports) * 100) : 0;

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceReports.filter((report) => {
      if (exploreTab === 'resolved' && report.resolutionStatus !== 'Selesai') {
        return false;
      }
      if (exploreTab === 'all' && statusFilter !== 'Semua' && report.resolutionStatus !== statusFilter) {
        return false;
      }
      const cat = report.category || report.locationCategory;
      if (categoryFilter !== 'Semua' && cat !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${report.title} ${report.trackingCode} ${report.locationName} ${report.address} ${report.district} ${report.reporter}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceReports, exploreTab, statusFilter, categoryFilter, query]);

  const displayedReports = !fullPage && Number.isFinite(limit) ? filteredReports.slice(0, limit) : filteredReports;

  const stats = [
    {
      label: 'Total aduan',
      value: totalReports,
      primary: true,
    },
    {
      label: 'Menunggu verifikasi',
      value: pendingReports,
    },
    {
      label: 'Dalam penanganan',
      value: inProgressReports,
    },
    {
      label: 'Terselesaikan',
      value: completedReports,
    },
  ];

  return (
    <div className="mt-10 w-full max-w-[1390px] space-y-6 text-left">
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-[#FAFBFD] px-5 py-2.5 sm:px-6">
          <span className="text-xs font-medium text-slate-600">
            Ringkasan aduan Kota Banjar
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-slate-500">Tingkat penyelesaian</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200/90">
              <div
                className="h-full rounded-full bg-[#0E2F5A] transition-all duration-300"
                style={{ width: `${completionRate}%` }}
              />
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#0B1B31]">
              {completionRate}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-y divide-slate-200/80 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={cn(
                'px-5 py-4 sm:px-6 sm:py-5',
                idx % 2 === 1 && 'border-l border-slate-200/80 sm:border-l-0',
              )}
            >
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span
                  className={cn(
                    'text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums',
                    stat.primary ? 'text-[#0E2F5A]' : 'text-[#0B1B31]',
                  )}
                >
                  {stat.value}
                </span>
                <span className="text-xs font-normal text-slate-400">laporan</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 px-5 pt-5 pb-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 lg:max-w-2xl">
            <h3 className="text-lg font-extrabold tracking-tight text-[#102A4C] sm:text-xl">
              {fullPage ? 'Semua Penanganan Laporan' : 'Progres Penanganan & Penyelesaian Masalah'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Pantau laporan infrastruktur di Kota Banjar yang sedang diproses petugas hingga bukti sebelum dan sesudah perbaikan yang telah selesai.
            </p>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto lg:ml-auto lg:justify-end">
            <button
              type="button"
              onClick={() => navigateToApp('documentation')}
              className="ct-btn ct-btn-accent ct-btn-sm flex-1 sm:flex-none"
            >
              <FilePlus2 className="h-4 w-4 shrink-0" />
              Kirim Laporan
            </button>
            {!fullPage && (
              <button
                type="button"
                onClick={() => navigateToApp('proof')}
                className="ct-btn ct-btn-secondary ct-btn-sm flex-1 sm:flex-none"
              >
                Semua Laporan
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-y border-slate-100 bg-slate-50/60 px-5 py-3 lg:flex-row lg:items-center lg:justify-between sm:px-6">
          <div
            role="tablist"
            aria-label="Eksplorasi penanganan laporan publik"
            className="flex w-full items-center gap-5 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={exploreTab === 'all'}
              onClick={() => setExploreTab('all')}
              className={cn(
                'border-b-2 pb-1.5 text-[13px] font-semibold transition-colors',
                exploreTab === 'all'
                  ? 'border-[#1677F2] text-[#102A4C]'
                  : 'border-transparent text-slate-500 hover:text-[#102A4C]',
              )}
            >
              Diproses &amp; Selesai ({publicTotal})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={exploreTab === 'resolved'}
              onClick={() => setExploreTab('resolved')}
              className={cn(
                'border-b-2 pb-1.5 text-[13px] font-semibold transition-colors',
                exploreTab === 'resolved'
                  ? 'border-[#1677F2] text-[#102A4C]'
                  : 'border-transparent text-slate-500 hover:text-[#102A4C]',
              )}
            >
              Sudah Selesai ({publicCompleted})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
            <div className="relative sm:col-span-1 lg:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari jalan, kode, atau pelapor..."
                aria-label="Cari laporan publik"
                className="ct-input pl-9 text-xs"
              />
            </div>

            {exploreTab === 'all' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status laporan"
                className="ct-select text-xs lg:w-44"
              >
                <option value="Semua">Status: Semua</option>
                {PUBLIC_VISIBLE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            )}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter kategori laporan"
              className="ct-select text-xs lg:w-40"
            >
              <option value="Semua">Kategori: Semua</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {displayedReports.length === 0 ? (
          <div className="m-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center sm:m-6">
            <p className="text-sm font-semibold text-[#102A4C]">
              {sourceReports.length === 0
                ? 'Belum ada laporan yang sedang diproses atau selesai'
                : 'Belum ada laporan yang sesuai filter'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {sourceReports.length === 0
                ? 'Laporan warga yang telah diverifikasi dan mulai ditangani petugas akan tampil di sini.'
                : 'Coba ubah kata kunci pencarian atau pilih status dan kategori lainnya.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 sm:p-6 xl:grid-cols-3">
            {displayedReports.map((report) => {
              const isResolved = report.resolutionStatus === 'Selesai';
              const hasComparison = Boolean(isResolved && report.beforePhotoUrl && report.afterPhotoUrl);
              const duration = formatResolutionDuration(report.date, report.completedAt);

              return (
                <article
                  key={`${report.infraId}-${report.id}`}
                  className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-colors hover:border-slate-300"
                >
                  {hasComparison ? (
                    <div className="grid h-40 grid-cols-2 border-b border-slate-100 bg-slate-100">
                      <div className="relative overflow-hidden">
                        <img
                          src={report.beforePhotoUrl}
                          alt={`Sebelum: ${report.title}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <span className="absolute left-2 top-2 rounded bg-[#0b1b31]/85 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
                          SEBELUM
                        </span>
                      </div>
                      <div className="relative overflow-hidden border-l border-white">
                        <img
                          src={report.afterPhotoUrl}
                          alt={`Sesudah: ${report.title}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <span className="absolute left-2 top-2 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
                          SESUDAH
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-40 overflow-hidden border-b border-slate-100 bg-slate-100">
                      {report.beforePhotoUrl ? (
                        <img
                          src={report.beforePhotoUrl}
                          alt={report.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center gap-1.5 text-xs text-slate-400">
                          <ImageOff className="h-4 w-4" />
                          <span>Tanpa foto bukti</span>
                        </div>
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#102A4C] backdrop-blur">
                        {report.trackingCode}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <ReportStatusBadge status={report.resolutionStatus} />
                      <span className="text-[11px] font-medium tabular-nums text-slate-400">
                        {formatDateId(report.date)}
                      </span>
                    </div>

                    <h4 className="mt-2.5 line-clamp-1 text-sm font-bold text-[#102A4C]">
                      {report.title}
                    </h4>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span className="truncate">
                        {report.locationName} · {report.district}
                      </span>
                    </p>

                    {isResolved && report.followUpNote ? (
                      <div className="mt-3 rounded-md bg-emerald-50/60 p-2.5 text-xs">
                        <p className="font-semibold text-emerald-900">Hasil Penyelesaian:</p>
                        <p className="mt-0.5 line-clamp-2 text-emerald-800">{report.followUpNote}</p>
                        {duration && (
                          <p className="mt-1 text-[10px] font-medium text-emerald-700">
                            Waktu penyelesaian: {duration}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {report.followUpNote || report.description}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="truncate text-[11px] text-slate-400">
                        Pelapor: {report.reporter}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1677F2] transition-colors hover:text-[#102A4C]"
                      >
                        <History className="h-3.5 w-3.5" />
                        Riwayat &amp; Detail
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!fullPage && filteredReports.length > displayedReports.length && (
          <div className="flex justify-center border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={() => navigateToApp('proof')}
              className="ct-btn ct-btn-secondary ct-btn-sm"
            >
              Lihat semua {filteredReports.length} laporan di Portal Eksplorasi
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <ReportDetailModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onOpenLocation={(infraId) => openInfraDetail(infraId)}
      />
    </div>
  );
};

export default PublicExplorationPanel;
