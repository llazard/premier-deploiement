import pg from 'pg';
import { config } from './config.js';

// Local Docker database: no SSL. Any other database (Neon): SSL required.
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(config.databaseUrl);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: isLocal ? false : { rejectUnauthorized: true },
});

// Neon pauses the database after 5 minutes of inactivity and closes idle connections.
// Without this listener, that closed connection would crash the API.
pool.on('error', (err) => {
  console.error('Idle database connection closed:', err.message);
});
