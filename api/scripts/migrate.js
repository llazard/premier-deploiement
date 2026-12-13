// Runs every SQL file of migrations/ not yet applied, in name order.
// Locally: npm run db:migrate. On Neon: the same command, with Neon's DATABASE_URL in .env.
import { readdir, readFile } from 'node:fs/promises';
import { pool } from '../src/db.js';

const dir = new URL('../migrations/', import.meta.url);

await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(200) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
const { rows } = await pool.query('SELECT name FROM schema_migrations');
const applied = new Set(rows.map((row) => row.name));

const files = (await readdir(dir)).filter((file) => file.endsWith('.sql')).sort();
for (const file of files) {
  if (applied.has(file)) continue;
  const sql = await readFile(new URL(file, dir), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    await client.query('COMMIT');
    console.log(`applied: ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
console.log('migrations up to date');
await pool.end();
