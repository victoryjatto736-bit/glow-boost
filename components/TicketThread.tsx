import { dateTime } from '@/lib/format';

export default function TicketThread({ messages, viewerIsAdmin }: {
  messages: { id: number; is_admin: boolean; body: string; created_at: string; name?: string }[];
  viewerIsAdmin: boolean;
}) {
  return (
    <ol className="flex flex-col gap-4">
      {messages.map((m) => {
        const mine = m.is_admin === viewerIsAdmin;
        return (
          <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-3xl px-5 py-4 ${mine ? 'rounded-br-lg bg-rose text-white' : 'rounded-bl-lg border border-line bg-white'}`}>
              <p className={`mb-1 text-xs font-bold ${mine ? 'text-white/80' : 'text-sub'}`}>
                {m.is_admin ? 'Support' : m.name || 'Customer'} · {dateTime(m.created_at)}
              </p>
              <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
