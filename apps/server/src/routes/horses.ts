import { Router } from 'express';
import { db } from '../lib/db.js';

type WithMongoId = { _id: string; [key: string]: unknown };
function project<T extends WithMongoId>(doc: T): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = doc;
  return { id: _id, ...rest } as Omit<T, '_id'> & { id: string };
}

const router = Router();

// list
router.get('/', async (req, res) => {
  const items = await db.collection('horses').find();
  res.json(items.map(project));
});

// get
router.get('/:id', async (req, res) => {
  const item = await db.collection('horses').findById(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(project(item));
});

// create
router.post('/', async (req, res) => {
  const body = req.body as Partial<{
    name: string;
    breed: string;
    age: number;
    weightKg: number;
    profilePhotoUrl?: string | null;
    status?: string;
    baselineStepsPerDay?: number | null;
    notes?: string;
  }>;

  if (!body || !body.name) {
    res.status(400).json({ error: 'name is required' });
    return;
  }

  const now = new Date().toISOString();
  const doc: Record<string, unknown> = {
    ...body,
    status: body.status ?? 'active',
    createdAt: now,
    updatedAt: now,
  };
  delete (doc as { id?: unknown }).id;

  const id = await db.collection('horses').insertOne(doc);
  const created = await db.collection('horses').findById(id);
  if (!created) {
    res.status(500).json({ error: 'failed to create' });
    return;
  }
  res.status(201).json(project(created));
});

// update
router.put('/:id', async (req, res) => {
  const body = req.body as Partial<{
    name: string;
    breed: string;
    age: number;
    weightKg: number;
    profilePhotoUrl?: string | null;
    status?: string;
    baselineStepsPerDay?: number | null;
    notes?: string;
  }>;

  const now = new Date().toISOString();
  const found = await db.collection('horses').findById(req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  await db.collection('horses').updateOne(req.params.id, { ...body, updatedAt: now });
  const updated = await db.collection('horses').findById(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(project(updated));
});

// delete
router.delete('/:id', async (req, res) => {
  const deleted = await db.collection('horses').deleteOne(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({ success: true });
});

export default router;