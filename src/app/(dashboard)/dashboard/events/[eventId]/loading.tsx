export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="h-8 w-64 rounded bg-slate-200" />
      <div className="mt-7 h-12 rounded bg-slate-200" />
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-32 rounded-xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
