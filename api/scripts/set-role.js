// Gives an account its role: npm run db:set-role -- <username> <admin|user>
import { pool } from '../src/db.js';

const [username, role] = process.argv.slice(2);
if (!username || !['admin', 'user'].includes(role)) {
  console.error('Usage: npm run db:set-role -- <username> <admin|user>');
  process.exit(1);
}
const { rowCount } = await pool.query('UPDATE users SET role = $2 WHERE username = $1', [username, role]);
console.log(rowCount ? `${username} is now ${role}` : `unknown user: ${username}`);
await pool.end();
