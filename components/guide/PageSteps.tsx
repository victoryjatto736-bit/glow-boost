// A short "how this page works" strip shown at the top of a page.
export default function PageSteps({ steps, current, title = 'How it works' }: {
  steps: string[]; current?: number; title?: string;
}) {
  return (
    <section aria-label={title} className="rounded-3xl border border-line bg-white p-4 sm:p-5">
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-rose">{title}</p>
      <ol className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {steps.map((s, i) => {
          const state = current === undefined ? 'todo' : i < current ? 'done' : i === current ? 'now' : 'todo';
          return (
            <li key={s} className="flex items-start gap-3">
              <span aria-hidden className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-extrabold ${
                state === 'done' ? 'bg-rose text-white' : state === 'now' ? 'bg-ink text-white' : 'bg-soft text-rose-deep'}`}>
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span className={`text-sm leading-snug ${state === 'now' ? 'font-bold text-ink' : 'font-semibold text-muted'}`}>
                {s}{state === 'now' && <span className="sr-only"> (you are here)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
