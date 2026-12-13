// Adds the demo gift list to an account: npm run db:seed -- <username>
// A gift already on the list is not added twice.
import { pool } from '../src/db.js';

const gifts = [
  'unlock junior',
  'tshirt mérinos',
  'bom buster',
  'frugies',
  'journal doudou Bretagne',
  'bougie en graine ?',
  'kit fabrication piment',
  "dessin a l'eau",
  'peluche pieuvre ?',
];

const [username] = process.argv.slice(2);
if (!username) {
  console.error('Usage: npm run db:seed -- <username>');
  process.exit(1);
}
const { rows } = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
if (!rows[0]) {
  console.error(`unknown user: ${username}`);
  process.exit(1);
}
const userId = rows[0].id;

let added = 0;
for (const label of gifts) {
  const result = await pool.query(
    `INSERT INTO gifts (user_id, label)
     SELECT $1, $2::varchar
     WHERE NOT EXISTS (SELECT 1 FROM gifts WHERE user_id = $1 AND lower(label) = lower($2))`,
    [userId, label],
  );
  added += result.rowCount;
}
console.log(`${added} gift(s) added for ${username}`);
await pool.end();
