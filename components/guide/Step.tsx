// A numbered step heading used inside forms: ① Title — short hint.
export default function Step({ n, title, hint, done = false, htmlFor, children }: {
  n: number; title: string; hint?: React.ReactNode; done?: boolean; htmlFor?: string; children?: React.ReactNode;
}) {
  const Title = htmlFor ? 'label' : 'span';
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-start gap-3">
        <span aria-hidden className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-extrabold ${
          done ? 'bg-rose text-white' : 'bg-ink text-white'}`}>
          {done ? '✓' : n}
        </span>
        <span className="flex min-w-0 flex-col">
          <Title {...(htmlFor ? { htmlFor } : {})} className="font-display text-base font-bold leading-7 text-ink">
            <span className="sr-only">Step {n}: </span>{title}
          </Title>
          {hint && <span className="text-sm leading-snug text-sub">{hint}</span>}
        </span>
      </div>
      {children && <div className="flex flex-col gap-2 sm:pl-10">{children}</div>}
    </div>
  );
}
