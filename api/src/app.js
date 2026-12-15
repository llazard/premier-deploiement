import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { pool } from './db.js';
import { createToken, requireAuth, requireRole, requireListOwner } from './middlewares/auth.js';
import { loginLimiter } from './middlewares/loginLimiter.js';
import { errorHandler } from './middlewares/errorHandler.js';

export const app = express();

// Render puts a proxy in front of the API: the client's IP is in X-Forwarded-For.
app.set('trust proxy', 1);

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

app.post('/api/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  const { rows } = await pool.query('SELECT id, username, role, password_hash FROM users WHERE username = $1', [username]);
  const user = rows[0];
  // One message for both cases: the answer never tells whether the username exists.
  if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
    return res.status(401).json({ error: 'Pseudo ou mot de passe incorrect' });
  }
  res.json({ token: createToken(user), id: user.id, username: user.username, role: user.role });
});

app.get('/api/users/:userId/gifts', requireAuth, requireListOwner, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, label, recipient FROM gifts WHERE user_id = $1 ORDER BY created_at',
    [req.params.userId],
  );
  res.json(rows);
});

app.post('/api/users/:userId/gifts', requireAuth, requireListOwner, async (req, res) => {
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

app.delete('/api/gifts/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM gifts WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  if (!rowCount) {
    return res.status(404).json({ error: 'Cadeau introuvable' });
  }
  res.status(204).end();
});

// The last middleware: what the client sees depends on NODE_ENV. See errorHandler.js.
app.use(errorHandler);
