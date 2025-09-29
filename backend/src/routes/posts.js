import { Router } from 'express';
import { z } from 'zod';
import { ensureDataDir, readJsonDb, writeJsonDb } from '../storage/jsonDb.js';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from './auth.js';

export const postsRouter = Router();

const postSchema = z.object({
  id: z.string().uuid(),
  authorId: z.string().uuid(),
  title: z.string().min(1),
  content: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const upsertSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
});

postsRouter.get('/', async (_req, res, next) => {
  try {
    const db = await readJsonDb();
    const posts = db.posts
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(posts);
  } catch (err) {
    next(err);
  }
});

postsRouter.get('/:id', async (req, res, next) => {
  try {
    const db = await readJsonDb();
    const post = db.posts.find(p => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    res.json(post);
  } catch (err) {
    next(err);
  }
});

postsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    await ensureDataDir();
    const input = upsertSchema.parse(req.body);
    const db = await readJsonDb();
    const now = new Date().toISOString();
    const post = postSchema.parse({
      id: uuidv4(),
      authorId: req.user.id,
      title: input.title,
      content: input.content,
      createdAt: now,
      updatedAt: now,
    });
    db.posts.push(post);
    await writeJsonDb(db);
    res.status(201).json(post);
  } catch (err) {
    next(err);
  }
});

postsRouter.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const input = upsertSchema.parse(req.body);
    const db = await readJsonDb();
    const idx = db.posts.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });
    const post = db.posts[idx];
    if (post.authorId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    const updated = { ...post, ...input, updatedAt: new Date().toISOString() };
    db.posts[idx] = updated;
    await writeJsonDb(db);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

postsRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const db = await readJsonDb();
    const idx = db.posts.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });
    const post = db.posts[idx];
    if (post.authorId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    db.posts.splice(idx, 1);
    await writeJsonDb(db);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});


