type StatePanelProps = {
  title: string;
  description: string;
  actionLabel?: string;
};

export function StatePanel({ title, description, actionLabel }: StatePanelProps) {
  return (
    <section className="surface-base rounded-[28px] p-5 md:p-6">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">{description}</p>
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
