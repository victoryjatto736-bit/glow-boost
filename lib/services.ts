import 'server-only';
import { sql, num } from './db';

export type Svc = {
  id: number; name: string; platform: string; category: string; type: string; description: string | null;
  price: number; min_qty: number; max_qty: number; refill: boolean; cancel: boolean;
};

export async function enabledServices(): Promise<Svc[]> {
  const rows = await sql`
    SELECT id, name, platform, category, type, description, price, min_qty, max_qty, refill, cancel
    FROM services WHERE enabled = true AND price > 0 ORDER BY sort, platform, category, price`;
  return rows.map((r) => ({ ...r, price: num(r.price) })) as Svc[];
}
