export default function MovieDetailLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-5 w-36 rounded bg-zinc-800" />
      <div className="h-[420px] rounded-3xl border border-white/10 bg-[#121218]" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 h-96 rounded-3xl border border-white/10 bg-[#121218]" />
        <div className="lg:col-span-4 h-96 rounded-3xl border border-white/10 bg-[#121218]" />
      </div>
    </div>
  );
}
