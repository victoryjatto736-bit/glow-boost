// Runs db/schema.sql against DATABASE_URL.  Usage: DATABASE_URL=... npm run db:setup
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL first.');
  process.exit(1);
}
const sql = neon(url);
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');

// Split on semicolons at line ends; the schema has no functions or DO blocks.
const statements = schema
  .split(/;\s*\n/)
  .map((s) => s.replace(/--.*$/gm, '').trim())
  .filter(Boolean);

for (const stmt of statements) {
  await sql(stmt);
}
console.log(`Done: ran ${statements.length} statements.`);
