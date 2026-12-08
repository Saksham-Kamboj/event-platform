export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse p-8">
      <div className="h-8 w-56 rounded bg-slate-200" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-28 rounded-xl bg-slate-200" />
        ))}
      </div>
      <div className="mt-8 h-72 rounded-xl bg-slate-200" />
    </div>
  );
}
