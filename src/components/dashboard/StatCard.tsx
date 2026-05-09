export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="surface-base rounded-card p-4">
      <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-100">{value}</p>
    </article>
  );
}
