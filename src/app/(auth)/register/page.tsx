import Link from "next/link";
import { RegisterForm } from "@/components/forms/register-form";
export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-2xl font-bold">
          Gatherly<span className="text-indigo-600">.</span>
        </Link>
        <div className="surface mt-8 p-7 sm:p-9">
          <p className="text-sm font-semibold text-indigo-600">GET STARTED</p>
          <h1 className="mt-2 text-3xl font-bold">Create your organization</h1>
          <p className="mb-7 mt-2 text-sm text-slate-500">
            Set up your workspace and start creating events.
          </p>
          <RegisterForm />
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          By continuing, you agree to use Gatherly responsibly.
        </p>
      </div>
    </main>
  );
}
