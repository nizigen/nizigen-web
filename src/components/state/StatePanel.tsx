type StatePanelProps = {
  title: string;
  description: string;
  actionLabel?: string;
};

export function StatePanel({ title, description, actionLabel }: StatePanelProps) {
  return (
    <section className="surface-base rounded-card p-5">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      {actionLabel ? (
        <button
          type="button"
          className="focus-ring btn-primary mt-4 px-4 py-2 text-sm"
        >
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
}
