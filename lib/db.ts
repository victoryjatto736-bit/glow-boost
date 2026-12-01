import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let _sql: NeonQueryFunction<false, false> | null = null;

function client() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    _sql = neon(url);
  }
  return _sql;
}

/** Tagged-template query: await sql`select * from users where id = ${id}` */
export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  return client()(strings, ...values) as Promise<any[]>;
}

/** Plain query with $1, $2 placeholders, for dynamic WHERE clauses. */
export function query(text: string, params: unknown[] = []) {
  return client()(text, params) as Promise<any[]>;
}

/** Postgres NUMERIC comes back as a string; convert safely. */
export const num = (v: unknown) => (v == null ? 0 : Number(v));
