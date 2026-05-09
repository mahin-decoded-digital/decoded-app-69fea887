import { Router } from 'express';
import { db } from '../lib/db.js';

type WithMongoId = { _id: string; [key: string]: unknown };
function project<T extends WithMongoId>(doc: T): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = doc;
  return { id: _id, ...rest } as Omit<T, '_id'> & { id: string };
}

interface Alert {
  horseId: string;
  type: string;
  severity: string;
  message: string;
  changeFromBaseline: number;
  acknowledged?: boolean;
  acknowledgedAt?: Date | null;
}

const router = Router();

// list
router.get('/', async (req, res) => {
  const items = await db.collection('alerts').find();
  res.json(items.map(project));
});

// create
router.post('/', async (req, res) => {
  const body = req.body as Partial<Alert>;
  if (!body || !body.horseId) {
    res.status(400).json({ error: 'horseId is required' });
    return;
  }
  const now = new Date().toISOString();
  const doc: Record<string, unknown> = {
    ...body,
    acknowledged: body.acknowledged ?? false,
    acknowledgedAt: body.acknowledgedAt ?? null,
    createdAt: now,
    updatedAt: now,
  };
  delete (doc as { id?: unknown }).id;
  const id = await db.collection('alerts').insertOne(doc);
  const created = await db.collection('alerts').findById(id);
  if (!created) {
    res.status(500).json({ error: 'failed to create' });
    return;
  }
  res.status(201).json(project(created));
});

// update
router.put('/:id', async (req, res) => {
  const body = req.body as Partial<Alert>;
  const now = new Date().toISOString();
  const found = await db.collection('alerts').findById(req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  await db.collection('alerts').updateOne(req.params.id, { ...body, updatedAt: now });
  const updated = await db.collection('alerts').findById(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(project(updated));
});

// delete
router.delete('/:id', async (req, res) => {
  const deleted = await db.collection('alerts').deleteOne(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({ success: true });
});

export default router;