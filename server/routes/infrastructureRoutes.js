import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createInfrastructure,
  deleteInfrastructure,
  findInfrastructureById,
  listInfrastructures,
  updateInfrastructure,
} from '../models/infraModel.js';
import { broadcastInfraChange } from '../services/realtimeService.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  const items = await listInfrastructures();
  res.status(200).json({ items });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const item = await findInfrastructureById(req.params.id);
  if (!item) return res.status(404).json({ error: { code: 'not_found', message: 'Infrastruktur tidak ditemukan.' } });
  res.status(200).json({ item });
}));

router.post('/', requireRole('admin'), asyncHandler(async (req, res) => {
  const { name } = req.body || {};
  if (!name || String(name).trim().length === 0) {
    return res.status(422).json({ error: { code: 'validation_error', message: 'Nama infrastruktur wajib diisi.' } });
  }
  const item = await createInfrastructure(req.body || {});
  broadcastInfraChange({ type: 'created', infraId: item.id });
  res.status(201).json({ item });
}));

router.patch('/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const result = await updateInfrastructure(req.params.id, req.body || {});
  if (!result.ok) {
    return res.status(result.status).json({ error: { code: 'error', message: result.error } });
  }
  broadcastInfraChange({ type: 'updated', infraId: req.params.id });
  res.status(200).json({ item: result.item });
}));

router.delete('/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const result = await deleteInfrastructure(req.params.id);
  if (!result.ok) {
    return res.status(result.status).json({ error: { code: 'error', message: result.error } });
  }
  broadcastInfraChange({ type: 'deleted', infraId: req.params.id });
  res.status(200).json({ deleted: true });
}));

export const infrastructureRouter = router;
