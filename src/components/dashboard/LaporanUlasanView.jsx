import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search,
  Send,
  Star,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { useCivic } from '../../context/CivicContext';
import { formatDateId } from '../shared/reportUi';
import { cn } from '../../utils/cn';

const KECAMATAN_OPTIONS = [
  'Semua',
  'Kecamatan Banjar',
  'Kecamatan Pataruman',
  'Kecamatan Purwaharja',
  'Kecamatan Langensari',
];

const INITIAL_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Siti Nurhaliza',
    date: '2026-12-10',
    rating: 5,
    comment:
      'Terima kasih sudah cepat menanggapi laporan jalan rusak ini. Sekarang jalannya sudah jauh lebih baik!',
    location: 'Jalan Raya Banjar - Kec. Banjar',
    district: 'Kecamatan Banjar',
    likes: 12,
  },
  {
    id: 'rev-2',
    name: 'Rizky Pratama',
    date: '2026-12-08',
    rating: 5,
    comment:
      'Pelayanan sangat responsif dan transparan. Informasi penanganan sangat jelas.',
    location: 'Jembatan Cibeureum - Kec. Pataruman',
    district: 'Kecamatan Pataruman',
    likes: 8,
  },
  {
    id: 'rev-3',
    name: 'Dewi Anggraini',
    date: '2026-12-05',
    rating: 5,
    comment:
      'Aplikasi ini sangat membantu masyarakat untuk memantau perbaikan jalan di Kota Banjar.',
    location: 'Trotoar Alun-Alun - Kec. Purwaharja',
    district: 'Kecamatan Purwaharja',
    likes: 15,
  },
];

function getInitials(name) {
  const clean = (name || 'WG').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'WG';
}

function StarRating({ value, onChange, interactive = false, size = 'md' }) {
  const starSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  return (
    <div className="flex items-center gap-0.5" role={interactive ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const common = cn(starSize, filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300');
        if (!interactive) {
          return <Star key={star} className={common} />;
        }
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} bintang`}
            onClick={() => onChange?.(star)}
            className="rounded p-0.5 transition-transform hover:scale-110"
          >
            <Star className={common} />
          </button>
        );
      })}
    </div>
  );
}

export default function LaporanUlasanView() {
  const { authUser } = useCivic();
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('Semua');
  const [sort, setSort] = useState('newest');
  const [likedIds, setLikedIds] = useState({});
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: authUser?.name || '', roadName: '', address: '', description: '', reportDate: '', rating: 5, comment: '' });
  const [formError, setFormError] = useState('');

  const filteredReviews = useMemo(() => {
    const query = search.trim().toLowerCase();
    let list = reviews.filter((review) => {
      if (query && !review.name.toLowerCase().includes(query) && !review.comment.toLowerCase().includes(query)) {
        return false;
      }
      if (ratingFilter !== 'all' && review.rating !== Number(ratingFilter)) {
        return false;
      }
      if (districtFilter !== 'Semua' && review.district !== districtFilter) {
        return false;
      }
      return true;
    });

    list = [...list].sort((a, b) =>
      sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
    return list;
  }, [reviews, search, ratingFilter, districtFilter, sort]);

  const pageSize = showAll ? Math.max(filteredReviews.length, 1) : 6;
  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / (showAll ? filteredReviews.length || 1 : 6)));
  const currentPage = Math.min(page, totalPages);
  const pageReviews = useMemo(() => {
    if (showAll) return filteredReviews;
    const start = (currentPage - 1) * 6;
    return filteredReviews.slice(start, start + 6);
  }, [filteredReviews, currentPage, showAll]);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const toggleLike = (id) => {
    setLikedIds((prev) => {
      const next = { ...prev };
      const wasLiked = Boolean(next[id]);
      next[id] = !wasLiked;
      setReviews((current) =>
        current.map((review) =>
          review.id === id
            ? { ...review, likes: Math.max(0, review.likes + (wasLiked ? -1 : 1)) }
            : review,
        ),
      );
      return next;
    });
  };

  const handleOpenModal = () => {
    setForm({ name: authUser?.name || '', roadName: '', address: '', description: '', reportDate: '', rating: 5, comment: '' });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmitReview = (event) => {
    event.preventDefault();
    const cleanName = form.name.trim();
    const cleanComment = form.comment.trim();
    if (!cleanName) {
      setFormError('Nama wajib diisi.');
      return;
    }
    if (!form.roadName.trim()) {
      setFormError('Jalan rusak yang dilaporkan wajib diisi.');
      return;
    }
    if (!cleanComment) {
      setFormError('Ulasan wajib diisi.');
      return;
    }
    const entry = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      date: new Date().toISOString().slice(0, 10),
      rating: form.rating,
      comment: cleanComment,
      location: form.roadName.trim(),
      address: form.address.trim(),
      district: '',
      reportTitle: form.roadName.trim(),
      reportDescription: form.description.trim(),
      reportDate: form.reportDate,
      likes: 0,
    };
    setReviews((prev) => [entry, ...prev]);
    setModalOpen(false);
    setForm({ name: authUser?.name || '', roadName: '', address: '', description: '', reportDate: '', rating: 5, comment: '' });
    setFormError('');
    setPage(1);
    setShowAll(false);
  };

  return (
    <div className="space-y-6">
      {/* Rating summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-200/80 sm:grid-cols-4 sm:divide-y-0">
          {/* Average */}
          <div className="px-5 py-5 sm:px-6">
            <p className="text-xs font-medium text-slate-500">Rating Utama</p>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="text-[34px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#0B1B31]">4.8</span>
              <span className="text-xs font-normal text-slate-400">/ 5</span>
            </p>
            <div className="mt-2">
              <StarRating value={5} size="sm" />
            </div>
            <p className="mt-2 text-xs text-slate-400 tabular-nums">1.248 ulasan</p>
          </div>

          {/* Distribution */}
          <div className="px-5 py-5 sm:px-6">
            <p className="text-xs font-medium text-slate-500">Distribusi Rating</p>
            <div className="mt-3 space-y-1.5">
              {[
                { star: 5, pct: 82 },
                { star: 4, pct: 10 },
                { star: 3, pct: 5 },
                { star: 2, pct: 2 },
                { star: 1, pct: 1 },
              ].map((item) => (
                <div key={item.star} className="flex items-center gap-2 text-xs">
                  <span className="w-7 shrink-0 tabular-nums text-slate-600">{item.star}★</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right tabular-nums text-slate-400">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Total reviews */}
          <div className="px-5 py-5 sm:px-6">
            <p className="text-xs font-medium text-slate-500">Total Ulasan</p>
            <p className="mt-2 text-[34px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#0B1B31]">
              1.248
            </p>
            <p className="mt-2 text-xs text-slate-400">Ulasan terkumpul</p>
          </div>

          {/* Satisfaction */}
          <div className="px-5 py-5 sm:px-6">
            <p className="text-xs font-medium text-slate-500">Kepuasan Masyarakat</p>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Ulasan positif</span>
                <span className="text-sm font-bold tabular-nums text-emerald-700">98%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Puas penanganan</span>
                <span className="text-sm font-bold tabular-nums text-[#1D5FD6]">95%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(13,27,46,0.04)] sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleFilterChange(setSearch)(e.target.value)}
              placeholder="Cari nama atau isi ulasan..."
              className="ct-input pl-9 text-sm"
            />
          </div>
          <select
            value={ratingFilter}
            onChange={(e) => handleFilterChange(setRatingFilter)(e.target.value)}
            className="ct-input text-sm"
          >
            <option value="all">Semua Rating</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} Bintang
              </option>
            ))}
          </select>
          <select
            value={districtFilter}
            onChange={(e) => handleFilterChange(setDistrictFilter)(e.target.value)}
            className="ct-input text-sm"
          >
            {KECAMATAN_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'Semua' ? 'Semua Kecamatan' : option}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => handleFilterChange(setSort)(e.target.value)}
            className="ct-input text-sm"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
          </select>
        </div>
      </section>

      {/* Review cards */}
      <section className="space-y-4">
        {pageReviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
            <MessageSquare className="h-6 w-6 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-[#102A4C]">Belum ada ulasan</p>
            <p className="mt-1 text-xs text-slate-500">
              Jadilah yang pertama memberi ulasan tentang penanganan infrastruktur.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pageReviews.map((review) => (
              <article
                key={review.id}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(13,27,46,0.04)] transition-colors hover:border-slate-300"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E2F5A] text-xs font-bold text-white">
                    {getInitials(review.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#0B1B31]">{review.name}</p>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                        {formatDateId(review.date)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <StarRating value={review.rating} size="sm" />
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {review.comment}
                </p>

                {(review.location || review.address || review.reportDescription || review.reportDate) && (
                  <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
                    {review.location && (
                      <div className="flex items-start gap-2">
                        <span className="shrink-0 font-medium text-slate-600">Jalan:</span>
                        <span className="min-w-0 text-slate-500">{review.location}</span>
                      </div>
                    )}
                    {review.address && (
                      <div className="flex items-start gap-2">
                        <span className="shrink-0 font-medium text-slate-600">Lokasi:</span>
                        <span className="min-w-0 text-slate-500">{review.address}</span>
                      </div>
                    )}
                    {review.reportDescription && (
                      <div className="flex items-start gap-2">
                        <span className="shrink-0 font-medium text-slate-600">Deskripsi:</span>
                        <span className="min-w-0 line-clamp-2 text-slate-500">{review.reportDescription}</span>
                      </div>
                    )}
                    {review.reportDate && (
                      <div className="flex items-start gap-2">
                        <span className="shrink-0 font-medium text-slate-600">Tanggal:</span>
                        <span className="tabular-nums text-slate-500">{formatDateId(review.reportDate)}</span>
                      </div>
                    )}
                  </dl>
                )}

                <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleLike(review.id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      likedIds[review.id]
                        ? 'border-blue-200 bg-blue-50 text-[#1D5FD6]'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300',
                    )}
                    aria-pressed={Boolean(likedIds[review.id])}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {review.likes}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination + show all */}
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          {!showAll && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors',
                    pageNumber === currentPage
                      ? 'bg-[#0E2F5A] text-white'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
                aria-label="Halaman berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              if (showAll) {
                setShowAll(false);
                setPage(1);
              } else {
                setShowAll(true);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0E2F5A] transition-colors hover:bg-slate-50"
          >
            {showAll ? 'Tampilkan 6 Ulasan' : 'Lihat Semua Ulasan'}
          </button>
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-slate-200/80 bg-[#F3F7FD] p-6 text-center sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-[#102A4C] sm:text-2xl">
          Bagikan Pendapat Anda!
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
          Ulasan Anda sangat berarti untuk membuat Kota Banjar lebih baik lagi.
        </p>
        <button
          type="button"
          onClick={handleOpenModal}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0E2F5A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#19355F]"
        >
          Tulis Ulasan Sekarang
          <Send className="h-4 w-4" />
        </button>
      </section>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06101f]/55 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A4C]">Tulis Ulasan</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Nama
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }));
                    setFormError('');
                  }}
                  placeholder="Nama Anda"
                  className="ct-input text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Jalan rusak yang dilaporkan
                </label>
                <input
                  type="text"
                  value={form.roadName}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, roadName: e.target.value }));
                    setFormError('');
                  }}
                  placeholder="Contoh: Jalan Raya Banjar"
                  className="ct-input text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Alamat lokasi
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, address: e.target.value }));
                    setFormError('');
                  }}
                  placeholder="Alamat lokasi yang dilaporkan"
                  className="ct-input text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, description: e.target.value }));
                    setFormError('');
                  }}
                  placeholder="Deskripsi kerusakan..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B1B31] placeholder:text-slate-400 focus:border-[#1D5FD6] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/15"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={form.reportDate}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, reportDate: e.target.value }));
                    setFormError('');
                  }}
                  className="ct-input text-sm"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Rating
                </span>
                <StarRating
                  value={form.rating}
                  onChange={(value) => setForm((prev) => ({ ...prev, rating: value }))}
                  interactive
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Komentar
                </label>
                <textarea
                  rows={4}
                  value={form.comment}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, comment: e.target.value }));
                    setFormError('');
                  }}
                  placeholder="Tulis ulasan Anda..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B1B31] placeholder:text-slate-400 focus:border-[#1D5FD6] focus:outline-none focus:ring-2 focus:ring-[#1D5FD6]/15"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0E2F5A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#19355F]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Kirim Ulasan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
