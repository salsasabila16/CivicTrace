import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createInfrastructure,
  deleteInfrastructure,
  findInfrastructureById,
  listInfrastructures,
  updateInfrastructure,
} from '../models/infraModel.js';
import { broadcastInfraChange, realtimeBus } from '../services/realtimeService.js';

const router = Router();

// Public read endpoints so citizens & guests can inspect public infrastructure records and proofs.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await listInfrastructures();
    res.status(200).json({ items });
  }),
);

// Real-time Server-Sent Events stream for infrastructure updates.
router.get('/stream', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  const send = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  send({ type: 'connected', scope: 'infrastructure' });

  const onChange = (payload) => {
    if (payload?.scope === 'infrastructure') {
      send(payload);
    }
  };
  realtimeBus.on('change', onChange);

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    realtimeBus.off('change', onChange);
  });
});

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const item = await findInfrastructureById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Infrastruktur tidak ditemukan.' } });
    }
    res.status(200).json({ item });
  }),
);

// Authenticated citizen/admin endpoint to submit a new damage report into PostgreSQL.
router.post(
  '/report',
  requireAuth,
  requireCsrf,
  asyncHandler(async (req, res) => {
    const input = req.body || {};
    const title = String(input.title || '').trim();
    const description = String(input.description || '').trim();
    const locationName = String(input.locationName || title).trim();

    if (!locationName) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama jalan atau lokasi wajib diisi.' } });
    }
    if (!title) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Judul laporan wajib diisi.' } });
    }
    if (!description) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Deskripsi kerusakan wajib diisi.' } });
    }

    const today = new Date().toISOString().slice(0, 10);
    const incidentDate = String(input.date || today).slice(0, 10);
    const incidentId = `inc-${Date.now()}-${randomUUID().slice(0, 6)}`;
    const isAdminRepair = req.user.role === 'admin' && input.type === 'Perbaikan';
    const initialStatus = isAdminRepair ? 'Dalam Penanganan' : 'Dilaporkan';
    const cleanPhotoUrl = typeof input.photoUrl === 'string' ? input.photoUrl.trim() : '';
    const reporterName = String(input.reporter || req.user.name || 'Warga Pelapor').trim();

    const newIncident = {
      id: incidentId,
      date: incidentDate,
      title,
      description,
      type: isAdminRepair ? 'Perbaikan' : 'Kerusakan',
      condition: input.condition || 'Rusak Ringan',
      resolutionStatus: initialStatus,
      reporter: reporterName,
      reporterId: req.user.email || req.user.username || '',
      ownerUserId: req.user.id,
      category: input.category || 'Jalan',
      verificationStatus: initialStatus === 'Dilaporkan' ? 'pending' : 'accepted',
      statusHistory: [
        {
          status: initialStatus,
          note:
            initialStatus === 'Dilaporkan'
              ? 'Laporan diterima dan menunggu verifikasi administrator.'
              : 'Laporan perbaikan dicatat oleh petugas.',
          at: new Date().toISOString(),
          by: reporterName,
        },
      ],
      ...(cleanPhotoUrl ? { photoUrl: cleanPhotoUrl } : {}),
    };

    const existingInfraId =
      input.existingInfraId && input.existingInfraId !== 'new' ? String(input.existingInfraId) : null;

    if (existingInfraId) {
      const existing = await findInfrastructureById(existingInfraId);
      if (!existing) {
        return res.status(404).json({ error: { code: 'not_found', message: 'Lokasi infrastruktur tidak ditemukan.' } });
      }
      const updatedIncidents = [...(existing.incidents || []), newIncident].sort((a, b) =>
        String(a.date || '').localeCompare(String(b.date || '')),
      );
      const latest = updatedIncidents[updatedIncidents.length - 1];
      const result = await updateInfrastructure(existingInfraId, {
        condition: latest.condition,
        resolutionStatus: latest.resolutionStatus,
        lastUpdated: latest.date,
        incidents: updatedIncidents,
      });
      broadcastInfraChange({ type: 'updated', infraId: existingInfraId });
      return res.status(201).json({ item: result.item, incident: newIncident });
    }

    const newInfra = await createInfrastructure({
      id: `infra-${Date.now()}-${randomUUID().slice(0, 6)}`,
      name: locationName,
      category: input.category || 'Jalan',
      address: String(input.address || locationName || 'Kawasan Kota Banjar').trim(),
      district: String(input.district || 'Kecamatan Banjar').trim(),
      lat: typeof input.lat === 'number' && !Number.isNaN(input.lat) ? input.lat : -7.37,
      lng: typeof input.lng === 'number' && !Number.isNaN(input.lng) ? input.lng : 108.535,
      condition: input.condition || 'Rusak Ringan',
      resolutionStatus: initialStatus,
      lastUpdated: incidentDate,
      thumbnailUrl: cleanPhotoUrl,
      beforePhotoUrl: cleanPhotoUrl,
      afterPhotoUrl: '',
      beforeCaption: cleanPhotoUrl
        ? `Dokumentasi laporan awal: ${title}`
        : 'Belum ada foto dokumentasi lapangan.',
      afterCaption: 'Menunggu dokumentasi bukti setelah penanganan selesai.',
      summary: description,
      incidents: [newIncident],
    });

    broadcastInfraChange({ type: 'created', infraId: newInfra.id });
    return res.status(201).json({ item: newInfra, incident: newIncident });
  }),
);

// Authenticated citizen endpoint to edit their own unverified report (locked once verified by admin).
router.patch(
  '/:id/incidents/:incidentId',
  requireAuth,
  requireCsrf,
  asyncHandler(async (req, res) => {
    const existing = await findInfrastructureById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Laporan tidak ditemukan.' } });
    }

    const incidents = Array.isArray(existing.incidents) ? existing.incidents : [];
    const targetInc = incidents.find((inc) => inc.id === req.params.incidentId);
    if (!targetInc) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Detail laporan tidak ditemukan.' } });
    }

    const isOwner =
      (targetInc.ownerUserId && targetInc.ownerUserId === req.user.id) ||
      (targetInc.reporterId &&
        targetInc.reporterId.toLowerCase() === String(req.user.email || '').toLowerCase());

    if (!isOwner) {
      return res.status(403).json({
        error: { code: 'forbidden', message: 'Anda tidak berhak mengubah laporan milik pengguna lain.' },
      });
    }

    const isEditable =
      existing.resolutionStatus === 'Dilaporkan' &&
      targetInc.resolutionStatus === 'Dilaporkan' &&
      targetInc.verificationStatus !== 'accepted';

    if (!isEditable) {
      return res.status(400).json({
        error: {
          code: 'report_locked',
          message: 'Laporan sudah diverifikasi admin dan tidak dapat diubah lagi.',
        },
      });
    }

    const patch = req.body || {};
    const nextTitle = String(patch.title ?? targetInc.title).trim();
    const nextDesc = String(patch.description ?? targetInc.description).trim();
    const nextCategory = patch.category || targetInc.category || existing.category;
    const nextCondition = patch.condition || targetInc.condition || existing.condition;
    const nextLocation = String(patch.locationName ?? existing.name).trim();
    const nextAddress = String(patch.address ?? existing.address).trim() || nextLocation;
    const nextDistrict = patch.district || existing.district;
    const nextPhotoUrl =
      patch.photoUrl !== undefined
        ? String(patch.photoUrl || '').trim()
        : targetInc.photoUrl || existing.beforePhotoUrl || '';

    const nextIncidents = incidents.map((inc) => {
      if (inc.id !== req.params.incidentId) return inc;
      return {
        ...inc,
        title: nextTitle,
        description: nextDesc,
        category: nextCategory,
        condition: nextCondition,
        photoUrl: nextPhotoUrl || inc.photoUrl,
        statusHistory: [
          ...(inc.statusHistory || []),
          {
            status: inc.resolutionStatus,
            note: 'Pelapor memperbarui detail laporan sebelum verifikasi admin.',
            at: new Date().toISOString(),
            by: req.user.name || inc.reporter || 'Warga Pelapor',
          },
        ],
      };
    });

    const result = await updateInfrastructure(existing.id, {
      name: nextLocation,
      address: nextAddress,
      district: nextDistrict,
      category: nextCategory,
      condition: nextCondition,
      summary: nextDesc,
      lastUpdated: new Date().toISOString().slice(0, 10),
      ...(nextPhotoUrl
        ? {
            thumbnailUrl: nextPhotoUrl,
            beforePhotoUrl: nextPhotoUrl,
            beforeCaption: `Dokumentasi laporan awal: ${nextTitle}`,
          }
        : {}),
      incidents: nextIncidents,
    });

    broadcastInfraChange({ type: 'updated', infraId: existing.id });
    return res.status(200).json({ item: result.item });
  }),
);

// Admin-only full CRUD endpoints.
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const { name } = req.body || {};
    if (!name || String(name).trim().length === 0) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama infrastruktur wajib diisi.' } });
    }
    const item = await createInfrastructure(req.body || {});
    broadcastInfraChange({ type: 'created', infraId: item.id });
    res.status(201).json({ item });
  }),
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const result = await updateInfrastructure(req.params.id, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ error: { code: 'error', message: result.error } });
    }
    broadcastInfraChange({ type: 'updated', infraId: req.params.id });
    res.status(200).json({ item: result.item });
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const result = await deleteInfrastructure(req.params.id);
    if (!result.ok) {
      return res.status(result.status).json({ error: { code: 'error', message: result.error } });
    }
    broadcastInfraChange({ type: 'deleted', infraId: req.params.id });
    res.status(200).json({ deleted: true });
  }),
);

export const infrastructureRouter = router;
