import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCivic } from '../../context/CivicContext';
import { Card, EmptyState } from '../ui';
import { ActionTooltip, AdminStatCard, Modal, formatDateId } from './adminUi';

const ROLE_LABELS = {
  admin: 'Administrator',
  user: 'Masyarakat',
};

export const AdminUsersView = () => {
  const {
    registeredUsers,
    reports,
    authUser,
    addManagedUser,
    removeManagedUser,
  } = useCivic();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua');
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [formState, setFormState] = useState({ name: '', identifier: '', password: '' });
  const [formError, setFormError] = useState('');

  const reportCountByIdentifier = useMemo(() => {
    const map = new Map();
    for (const report of reports) {
      if (!report.reporterId) continue;
      const key = report.reporterId.toLowerCase();
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [reports]);

  const adminCount = registeredUsers.filter((entry) => entry.role === 'admin').length;
  const userCount = registeredUsers.filter((entry) => entry.role !== 'admin').length;

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registeredUsers.filter((entry) => {
      if (roleFilter === 'admin' && entry.role !== 'admin') return false;
      if (roleFilter === 'user' && entry.role === 'admin') return false;
      if (q) {
        const hay = `${entry.name || ''} ${entry.identifier || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registeredUsers, query, roleFilter]);

  const showNotice = (message) => {
    setErrorBanner('');
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4000);
  };

  const showError = (message) => {
    setNotice('');
    setErrorBanner(message);
  };

  const openAddModal = () => {
    setFormState({ name: '', identifier: '', password: '' });
    setFormError('');
    setAddOpen(true);
  };

  const handleAddUser = async (event) => {
    event.preventDefault();
    const result = await addManagedUser({ ...formState, role: 'user' });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setAddOpen(false);
    showNotice(`Akun Masyarakat "${formState.name.trim()}" berhasil ditambahkan ke database.`);
  };

  const handleRemove = async (entry) => {
    const confirmed = window.confirm(`Hapus akun "${entry.name}" (${entry.identifier})? Tindakan ini tidak dapat dibatalkan.`);
    if (!confirmed) return;
    const result = await removeManagedUser(entry.id || entry.identifier);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    showNotice(`Akun "${entry.name}" dihapus dari database.`);
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {errorBanner && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{errorBanner}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStatCard
          label="Total pengguna"
          value={registeredUsers.length}
          note="Akun terdaftar pada CivicTrace"
          icon={Users}
          tone="blue"
        />
        <AdminStatCard
          label="Administrator"
          value={adminCount}
          note="Hak akses penuh panel admin"
          icon={ShieldCheck}
          tone="slate"
        />
        <AdminStatCard
          label="Masyarakat"
          value={userCount}
          note="Akun pelapor & pemantau laporan"
          icon={UserPlus}
          tone="slate"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama atau email pengguna..."
                aria-label="Cari pengguna"
                className="ct-input pl-9"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              aria-label="Filter role pengguna"
              className="ct-select sm:w-52"
            >
              <option value="Semua">Role: Semua</option>
              <option value="admin">Administrator</option>
              <option value="user">Masyarakat</option>
            </select>
          </div>

          <button type="button" onClick={openAddModal} className="ct-btn ct-btn-primary ct-btn-sm shrink-0">
            <UserPlus className="h-4 w-4" />
            Tambah Pengguna
          </button>
        </div>

        {filteredUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Tidak ada pengguna ditemukan"
            description="Ubah kata kunci pencarian atau filter role untuk melihat akun lainnya."
            className="border-0 bg-transparent py-12"
          />
        ) : (
          <div className="overflow-x-auto ct-scroll">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Pengguna</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Laporan Dikirim</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((entry) => {
                  const isSelf = authUser?.identifier?.toLowerCase() === entry.identifier?.toLowerCase();
                  const isAdminAccount = entry.role === 'admin';
                  const cannotDelete = isSelf || isAdminAccount;
                  const reportCount = reportCountByIdentifier.get(entry.identifier?.toLowerCase()) || 0;
                  return (
                    <tr key={entry.identifier} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b1b31] text-xs font-bold text-white">
                            {(entry.name || 'U').slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0d1b2e]">
                              {entry.name || 'Pengguna CivicTrace'}
                              {isSelf && (
                                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#0E2F5A]">
                                  Anda
                                </span>
                              )}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">{entry.identifier}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            isAdminAccount
                              ? 'inline-flex items-center gap-1.5 rounded-full border border-[#0E2F5A]/20 bg-[#0E2F5A]/8 px-2.5 py-1 text-xs font-semibold text-[#0E2F5A]'
                              : 'inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600'
                          }
                        >
                          {isAdminAccount && <ShieldCheck className="h-3.5 w-3.5 shrink-0" />}
                          {ROLE_LABELS[isAdminAccount ? 'admin' : 'user']}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                        {reportCount > 0 ? `${reportCount} laporan` : '-'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {entry.createdAt ? formatDateId(entry.createdAt) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionTooltip
                          label={
                            isAdminAccount
                              ? 'Akun Administrator utama tidak dapat dihapus'
                              : isSelf
                                ? 'Akun sedang aktif'
                                : 'Hapus akun'
                          }
                          align="right"
                        >
                          <button
                            type="button"
                            onClick={() => handleRemove(entry)}
                            disabled={cannotDelete}
                            aria-label={`Hapus akun ${entry.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </ActionTooltip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <p>
          Hak akses Administrator hanya dimiliki oleh akun resmi CivicTrace dan tidak dapat dialihkan ke akun lain.
          Seluruh akun lainnya berperan sebagai Masyarakat untuk mengirim laporan dan memantau penanganannya.
        </p>
      </div>

      {addOpen && (
        <Modal
          title="Tambah Pengguna Baru"
          description="Akun baru langsung dapat digunakan untuk masuk ke CivicTrace."
          onClose={() => setAddOpen(false)}
          size="sm"
        >
          <form onSubmit={handleAddUser} className="space-y-4">
            <div>
              <label htmlFor="new-user-name" className="ct-label">
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                id="new-user-name"
                type="text"
                value={formState.name}
                onChange={(event) => {
                  setFormState((prev) => ({ ...prev, name: event.target.value }));
                  setFormError('');
                }}
                placeholder="Contoh: Asep Sunandar"
                className="ct-input"
                required
              />
            </div>

            <div>
              <label htmlFor="new-user-identifier" className="ct-label">
                Email / Username <span className="text-red-600">*</span>
              </label>
              <input
                id="new-user-identifier"
                type="text"
                value={formState.identifier}
                onChange={(event) => {
                  setFormState((prev) => ({ ...prev, identifier: event.target.value }));
                  setFormError('');
                }}
                placeholder="nama@email.com"
                className="ct-input"
                required
              />
            </div>

            <div>
              <label htmlFor="new-user-password" className="ct-label">
                Password <span className="text-red-600">*</span>
              </label>
              <input
                id="new-user-password"
                type="password"
                value={formState.password}
                onChange={(event) => {
                  setFormState((prev) => ({ ...prev, password: event.target.value }));
                  setFormError('');
                }}
                placeholder="Minimal 8 karakter"
                minLength={8}
                className="ct-input"
                required
              />
            </div>

            <div>
              <p className="ct-label">Hak Akses</p>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <span className="font-semibold text-[#0d1b2e]">Masyarakat</span>
                <span className="text-[11px] text-slate-500">Tetap (tidak dapat diubah ke admin)</span>
              </div>
            </div>

            {formError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setAddOpen(false)} className="ct-btn ct-btn-secondary ct-btn-sm">
                Batal
              </button>
              <button type="submit" className="ct-btn ct-btn-primary ct-btn-sm">
                <Plus className="h-4 w-4" />
                Simpan Akun
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default AdminUsersView;
