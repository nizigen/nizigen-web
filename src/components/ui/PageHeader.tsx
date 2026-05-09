type PageHeaderProps = {
  title: string;
  subtitle: string;
};

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="mb-5 border-b border-white/10 pb-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Nizigen Interface</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
    </header>
  );
}
