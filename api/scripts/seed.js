// Adds the demo gift list, with recipients, to an account: npm run db:seed -- <username>
// A gift already on the list is not added twice.
import { pool } from '../src/db.js';

const gifts = [
  ['unlock junior', 'niece 1'],
  ['tshirt mérinos', 'frere'],
  ['bom buster', 'maman'],
  ['frugies', 'papa'],
  ['journal doudou Bretagne', 'niece 2'],
  ['bougie en graine ?', 'belle soeur'],
  ['kit fabrication piment', 'beau frere'],
  ["dessin a l'eau", 'niece 3'],
  ['peluche pieuvre ?', 'niece 4'],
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
for (const [label, recipient] of gifts) {
  const result = await pool.query(
    `INSERT INTO gifts (user_id, label, recipient)
     SELECT $1, $2::varchar, $3
     WHERE NOT EXISTS (SELECT 1 FROM gifts WHERE user_id = $1 AND lower(label) = lower($2))`,
    [userId, label, recipient],
  );
  added += result.rowCount;
}
console.log(`${added} gift(s) added for ${username}`);
await pool.end();
