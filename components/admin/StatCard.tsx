export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'gold' | 'warn';
}) {
  const toneClass = tone === 'gold' ? 'border-t-gold' : tone === 'warn' ? 'border-t-sale' : 'border-t-ink';
  return (
    <div className={`card border-t-2 p-5 ${toneClass}`}>
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">{label}</p>
      <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
