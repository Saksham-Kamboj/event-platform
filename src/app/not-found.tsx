import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="surface max-w-md p-10 text-center">
        <p className="text-sm font-semibold text-indigo-600">404 · NOT FOUND</p>
        <h1 className="mt-3 text-3xl font-bold">We couldn’t find that page</h1>
        <p className="mt-2 text-sm text-slate-500">
          The page may have moved or the event may no longer be published.
        </p>
        <Link href="/" className="btn btn-primary mt-6">
          Go home
        </Link>
      </div>
    </main>
  );
}
