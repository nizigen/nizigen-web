export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-white/8 bg-white/[0.03] py-16 text-slate-400">
      <p className="text-lg text-slate-300">{message}</p>
      <p className="mt-2 text-sm text-slate-500">等这里有内容了，再回来继续往下翻。</p>
    </div>
  );
}
