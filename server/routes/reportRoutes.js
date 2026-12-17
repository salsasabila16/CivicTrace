import { Router } from 'express';
import { requireAuth, requireCsrf, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createReport,
  deleteReport,
  findReportById,
  listReportsForUser,
  updateReport,
} from '../models/reportModel.js';
import { realtimeBus, broadcastReportChange } from '../services/realtimeService.js';

const router = Router();
const ALLOWED_STATUSES = new Set(['Dilaporkan', 'Diverifikasi', 'Dalam Penanganan', 'Selesai', 'Ditolak']);

router.use(requireAuth, requireRole('user', 'admin'));

router.get('/', asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const reports = await listReportsForUser(req.user.id, isAdmin);
  res.status(200).json({ reports });
}));

router.post('/', requireCsrf, asyncHandler(async (req, res) => {
  const { title, description, status } = req.body || {};
  const cleanTitle = String(title || '').trim().slice(0, 200);
  if (!cleanTitle) {
    return res.status(422).json({ error: { code: 'validation_error', message: 'Judul wajib diisi.' } });
  }
  const cleanDescription = description ? String(description).trim().slice(0, 3000) : null;
  const isAdmin = req.user.role === 'admin';
  const resolvedStatus = isAdmin && ALLOWED_STATUSES.has(status) ? status : 'Dilaporkan';

  const report = await createReport({
    ownerId: req.user.id,
    title: cleanTitle,
    description: cleanDescription,
    status: resolvedStatus,
  });
  broadcastReportChange({ type: 'created', reportId: report.id, ownerId: req.user.id });
  res.status(201).json({ report });
}));

router.get('/stream', requireAuth, (req, res) => {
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

  send({ type: 'connected' });

  const onChange = (payload) => {
    if (payload.scope === 'report') {
      const isAdmin = req.user.role === 'admin';
      if (!isAdmin && payload.ownerId && payload.ownerId !== req.user.id) return;
    }
    send(payload);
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

router.get('/:id', asyncHandler(async (req, res) => {
  const report = await findReportById(req.params.id);
  if (!report) return res.status(404).json({ error: { code: 'not_found', message: 'Laporan tidak ditemukan.' } });
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && report.ownerUserId !== req.user.id) {
    return res.status(403).json({ error: { code: 'forbidden', message: 'Akses ditolak.' } });
  }
  res.status(200).json({ report });
}));

router.patch('/:id', requireCsrf, asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const body = req.body || {};
  const sanitizedPatch = {};
  if (body.title !== undefined) {
    const cleanTitle = String(body.title).trim().slice(0, 200);
    if (!cleanTitle) {
      return res.status(422).json({ error: { code: 'validation_error', message: 'Judul wajib diisi.' } });
    }
    sanitizedPatch.title = cleanTitle;
  }
  if (body.description !== undefined) {
    sanitizedPatch.description = body.description === null ? null : String(body.description).trim().slice(0, 3000);
  }
  if (isAdmin && body.status !== undefined && ALLOWED_STATUSES.has(body.status)) {
    sanitizedPatch.status = body.status;
  }

  const result = await updateReport(req.params.id, sanitizedPatch, req.user.id, isAdmin);
  if (!result.ok) {
    return res.status(result.status).json({ error: { code: result.status === 403 ? 'forbidden' : 'error', message: result.error } });
  }
  broadcastReportChange({ type: 'updated', reportId: req.params.id, ownerId: result.report.ownerUserId });
  res.status(200).json({ report: result.report });
}));

router.delete('/:id', requireCsrf, asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const result = await deleteReport(req.params.id, req.user.id, isAdmin);
  if (!result.ok) {
    return res.status(result.status).json({ error: { code: result.status === 403 ? 'forbidden' : 'error', message: result.error } });
  }
  broadcastReportChange({ type: 'deleted', reportId: req.params.id, ownerId: req.user.id });
  res.status(200).json({ deleted: true });
}));

export const reportRouter = router;