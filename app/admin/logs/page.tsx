import { sql } from '@/lib/db';
import { dateTime } from '@/lib/format';

export const metadata = { title: 'Activity log' };

export default async function Logs() {
  const rows = await sql`SELECT l.*, u.username FROM admin_logs l JOIN users u ON u.id = l.admin_id ORDER BY l.id DESC LIMIT 200`;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Activity log</h1>
        <p className="mt-1 text-muted">Every admin action — balance changes, refunds, settings and more.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="table-head"><tr><th className="th">When</th><th className="th">Admin</th><th className="th">Action</th><th className="th">Details</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="td whitespace-nowrap text-sub">{dateTime(r.created_at)}</td>
                <td className="td font-bold">@{r.username}</td>
                <td className="td font-mono text-xs">{r.action}</td>
                <td className="td">{r.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-6 py-12 text-center text-muted">No activity yet.</p>}
      </div>
    </div>
  );
}
