export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-card border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </article>
  );
}
