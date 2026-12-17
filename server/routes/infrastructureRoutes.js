import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { optionalAuth, requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { contentWriteLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createInfrastructure,
  deleteInfrastructure,
  findInfrastructureById,
  listInfrastructures,
  updateInfrastructure,
} from '../models/infraModel.js';
import { broadcastInfraChange, realtimeBus } from '../services/realtimeService.js';
import {
  sanitizeCategory,
  sanitizeInfrastructureForViewer,
  sanitizeText,
  validateCoordinates,
  validatePhotoFields,
  validateStatusAndCondition,
} from '../validators/infrastructureValidators.js';

const router = Router();

// Per-IP SSE connection limit to prevent connection exhaustion.
const MAX_SSE_PER_IP = 10;
const sseConnectionsByIp = new Map();

// Public read endpoints with automatic PII stripping (reporter emails hidden from public/other users).
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const items = await listInfrastructures();
    const sanitized = items.map((item) => sanitizeInfrastructureForViewer(item, req.user));
    res.status(200).json({ items: sanitized });
  }),
);

// Real-time Server-Sent Events stream for infrastructure updates.
router.get('/stream', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const currentCount = sseConnectionsByIp.get(clientIp) || 0;
  if (currentCount >= MAX_SSE_PER_IP) {
    return res.status(429).json({
      error: { code: 'too_many_requests', message: 'Terlalu banyak koneksi pembaruan aktif.' },
    });
  }
  sseConnectionsByIp.set(clientIp, currentCount + 1);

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
    const nextCount = (sseConnectionsByIp.get(clientIp) || 1) - 1;
    if (nextCount <= 0) {
      sseConnectionsByIp.delete(clientIp);
    } else {
      sseConnectionsByIp.set(clientIp, nextCount);
    }
  });
});

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const item = await findInfrastructureById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Infrastruktur tidak ditemukan.' } });
    }
    res.status(200).json({ item: sanitizeInfrastructureForViewer(item, req.user) });
  }),
);

// Citizen-only endpoint to submit a new damage report into PostgreSQL.
router.post(
  '/report',
  contentWriteLimiter,
  requireAuth,
  requireRole('user'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const input = req.body || {};
    const title = sanitizeText(input.title, 200);
    const description = sanitizeText(input.description, 3000);
    const locationName = sanitizeText(input.locationName || title, 200);

    if (!locationName) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama jalan atau lokasi wajib diisi.' } });
    }
    if (!title) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Judul laporan wajib diisi.' } });
    }
    if (!description) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Deskripsi kerusakan wajib diisi.' } });
    }

    const coordErr = validateCoordinates(input.lat, input.lng);
    if (coordErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: coordErr } });
    }
    const photoErr = validatePhotoFields(input);
    if (photoErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: photoErr } });
    }
    const statusErr = validateStatusAndCondition({ condition: input.condition });
    if (statusErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: statusErr } });
    }

    const today = new Date().toISOString().slice(0, 10);
    const incidentDate = sanitizeText(input.date || today, 10) || today;
    const incidentId = `inc-${Date.now()}-${randomUUID().slice(0, 6)}`;
    const isAdminRepair = req.user.role === 'admin' && input.type === 'Perbaikan';
    const initialStatus = isAdminRepair ? 'Dalam Penanganan' : 'Dilaporkan';
    const cleanPhotoUrl = typeof input.photoUrl === 'string' ? input.photoUrl.trim() : '';
    const reporterName = sanitizeText(input.reporter || req.user.name || 'Warga Pelapor', 100) || 'Warga Pelapor';
    const category = sanitizeCategory(input.category);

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
      category,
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
      input.existingInfraId && input.existingInfraId !== 'new' ? sanitizeText(input.existingInfraId, 128) : null;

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
      return res.status(201).json({
        item: sanitizeInfrastructureForViewer(result.item, req.user),
        incident: newIncident,
      });
    }

    const newInfra = await createInfrastructure({
      id: `infra-${Date.now()}-${randomUUID().slice(0, 6)}`,
      name: locationName,
      category,
      address: sanitizeText(input.address || locationName || 'Kawasan Kota Banjar', 300),
      district: sanitizeText(input.district || 'Kecamatan Banjar', 100),
      lat: typeof input.lat === 'number' && Number.isFinite(input.lat) ? input.lat : -7.37,
      lng: typeof input.lng === 'number' && Number.isFinite(input.lng) ? input.lng : 108.535,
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
    return res.status(201).json({
      item: sanitizeInfrastructureForViewer(newInfra, req.user),
      incident: newIncident,
    });
  }),
);

// Citizen-only endpoint to edit their own unverified report (locked once verified by admin).
router.patch(
  '/:id/incidents/:incidentId',
  requireAuth,
  requireRole('user'),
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
    const photoErr = validatePhotoFields(patch);
    if (photoErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: photoErr } });
    }
    const statusErr = validateStatusAndCondition({ condition: patch.condition });
    if (statusErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: statusErr } });
    }

    const nextTitle = sanitizeText(patch.title ?? targetInc.title, 200);
    const nextDesc = sanitizeText(patch.description ?? targetInc.description, 3000);
    const nextCategory = sanitizeCategory(patch.category || targetInc.category || existing.category);
    const nextCondition = patch.condition || targetInc.condition || existing.condition;
    const nextLocation = sanitizeText(patch.locationName ?? existing.name, 200);
    const nextAddress = sanitizeText(patch.address ?? existing.address, 300) || nextLocation;
    const nextDistrict = sanitizeText(patch.district || existing.district, 100);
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
    return res.status(200).json({ item: sanitizeInfrastructureForViewer(result.item, req.user) });
  }),
);

// Admin-only full CRUD endpoints.
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 200);
    if (!name) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Nama infrastruktur wajib diisi.' } });
    }
    const coordErr = validateCoordinates(body.lat, body.lng);
    if (coordErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: coordErr } });
    }
    const photoErr = validatePhotoFields(body);
    if (photoErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: photoErr } });
    }
    const statusErr = validateStatusAndCondition(body);
    if (statusErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: statusErr } });
    }
    const item = await createInfrastructure({ ...body, name });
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
    const body = req.body || {};
    const coordErr = validateCoordinates(body.lat, body.lng);
    if (coordErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: coordErr } });
    }
    const photoErr = validatePhotoFields(body);
    if (photoErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: photoErr } });
    }
    const statusErr = validateStatusAndCondition(body);
    if (statusErr) {
      return res.status(422).json({ error: { code: 'validation_error', message: statusErr } });
    }
    const existing = await findInfrastructureById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: { code: 'not_found', message: 'Data infrastruktur tidak ditemukan.' } });
    }
    if (existing.resolutionStatus === 'Selesai') {
      return res.status(409).json({
        error: { code: 'already_completed', message: 'Laporan yang sudah selesai tidak dapat diubah lagi.' },
      });
    }
    const result = await updateInfrastructure(req.params.id, body);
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
