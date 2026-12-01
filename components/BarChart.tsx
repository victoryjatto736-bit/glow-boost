// Lightweight SVG bar chart (server-renderable, no chart library).
export default function BarChart({ data, format = (n: number) => String(n), label }: {
  data: { label: string; value: number }[];
  format?: (n: number) => string;
  label: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  return (
    <figure className="w-full">
      <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label={label}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2="100" y1={50 - g * 46} y2={50 - g * 46} stroke="#F6E3EA" strokeWidth="0.3" />
        ))}
        {data.map((d, i) => {
          const h = (d.value / max) * 46;
          return (
            <rect key={i} x={i * w + w * 0.18} y={50 - h} width={w * 0.64} height={Math.max(h, 0.4)} rx="1"
              fill={i === data.length - 1 ? '#C2255C' : '#F7A8C4'}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex justify-between text-[11px] font-semibold text-sub">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </figcaption>
    </figure>
  );
}
