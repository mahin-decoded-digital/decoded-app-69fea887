import { Router } from 'express';
import { db } from '../lib/db.js';

type WithMongoId = { _id: string; [key: string]: unknown };
function project<T extends WithMongoId>(doc: T): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = doc;
  return { id: _id, ...rest } as Omit<T, '_id'> & { id: string };
}

const router = Router();

router.get('/', async (req, res) => {
  const items = await db.collection('importSessions').find();
  res.json(items.map(project));
});

router.post('/', async (req, res) => {
  const body = req.body as {
    horseId?: string;
    fileName?: string;
    rowsImported?: number;
    rowsFailed?: number;
    status?: string;
    errorMessage?: string | null;
  };

  if (!body || !body.horseId) {
    res.status(400).json({ error: 'horseId is required' });
    return;
  }

  const now = new Date().toISOString();
  const doc: Record<string, unknown> = {
    ...body,
    status: body.status ?? 'pending',
    createdAt: now,
    updatedAt: now,
  };
  delete (doc as { id?: unknown }).id;

  const id = await db.collection('importSessions').insertOne(doc);
  const created = await db.collection('importSessions').findById(id);
  if (!created) {
    res.status(500).json({ error: 'failed to create' });
    return;
  }
  res.status(201).json(project(created));
});

export default router;