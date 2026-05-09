type StatePanelProps = {
  title: string;
  description: string;
  actionLabel?: string;
};

export function StatePanel({ title, description, actionLabel }: StatePanelProps) {
  return (
    <section className="rounded-card border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      {actionLabel ? (
        <button
          type="button"
          className="focus-ring mt-4 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
}
