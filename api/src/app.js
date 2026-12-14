import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { pool } from './db.js';
import { createToken, requireAuth } from './auth.js';

export const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// 200 if the API and the database answer, 503 otherwise. Render uses it after each deploy.
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', database: 'ok' });
  } catch {
    res.status(503).json({ api: 'ok', database: 'unreachable' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const { rows } = await pool.query('SELECT id, username, password_hash FROM users WHERE username = $1', [username]);
  const user = rows[0];
  if (!user) {
    return res.status(401).json({ error: 'Pseudo inconnu' });
  }
  if (!(await bcrypt.compare(password || '', user.password_hash))) {
    return res.status(401).json({ error: 'Mot de passe incorrect' });
  }
  res.json({ token: createToken(user), id: user.id, username: user.username });
});

// A list is read by its owner only: the account comes from the token, never from the URL.
app.get('/api/users/:userId/gifts', requireAuth, async (req, res) => {
  if (Number(req.params.userId) !== req.user.id) {
    return res.status(404).json({ error: 'Liste introuvable' });
  }
  const { rows } = await pool.query(
    'SELECT id, label, recipient FROM gifts WHERE user_id = $1 ORDER BY created_at',
    [req.params.userId],
  );
  res.json(rows);
});

app.post('/api/gifts', requireAuth, async (req, res) => {
  const label = (req.body.label || '').trim();
  const recipient = (req.body.recipient || '').trim() || null;
  if (!label) {
    return res.status(400).json({ error: 'Le cadeau est vide' });
  }
  const { rows } = await pool.query(
    'INSERT INTO gifts (user_id, label, recipient) VALUES ($1, $2, $3) RETURNING id, label, recipient',
    [req.user.id, label, recipient],
  );
  res.status(201).json(rows[0]);
});

// A gift of another account answers 404, like a gift that does not exist: the id reveals nothing.
app.get('/api/gifts/:id', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, label, recipient FROM gifts WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id],
  );
  if (!rows[0]) {
    return res.status(404).json({ error: 'Cadeau introuvable' });
  }
  res.json(rows[0]);
});

app.delete('/api/gifts/:id', requireAuth, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM gifts WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  if (!rowCount) {
    return res.status(404).json({ error: 'Cadeau introuvable' });
  }
  res.status(204).end();
});

// In production, the client never sees the stack trace: it stays in the logs.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  if (config.isProduction) {
    return res.status(status).json({ error: status < 500 ? err.message : 'Erreur serveur' });
  }
  res.status(status).json({ error: err.message, stack: err.stack });
});
