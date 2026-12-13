// Creates an account: npm run db:create-user -- <username> <password>
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

const [username, password] = process.argv.slice(2);
if (!username || !password) {
  console.error('Usage: npm run db:create-user -- <username> <password>');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 10);
await pool.query('INSERT INTO users (username, password_hash) VALUES ($1, $2)', [username, hash]);
console.log(`user created: ${username}`);
await pool.end();
