export default function CircleLoading() {
  return (
    <div className="space-y-4">
      <div className="h-20 animate-pulse rounded-3xl bg-white/5" />
      <div className="h-56 animate-pulse rounded-3xl bg-white/5" />
      <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
    </div>
  );
}
