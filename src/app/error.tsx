"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-500">
          Please try again. If the issue continues, check your database
          connection.
        </p>
        <button className="btn btn-primary mt-5" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </main>
  );
}
