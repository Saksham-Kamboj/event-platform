import Link from "next/link";
import { LoginForm } from "@/components/forms/login-form";
export default function LoginPage() {
  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-indigo-700 via-violet-700 to-slate-900 p-12 text-white">
        <Link href="/" className="text-2xl font-bold">
          Gatherly.
        </Link>
        <div>
          <p className="text-sm font-semibold tracking-widest text-indigo-200">
            YOUR EVENTS, IN GOOD COMPANY
          </p>
          <h1 className="mt-5 max-w-lg text-5xl font-bold leading-tight">
            Make every gathering count.
          </h1>
          <p className="mt-5 max-w-md leading-7 text-indigo-100">
            One place to create experiences people look forward to attending.
          </p>
        </div>
        <p className="text-sm text-indigo-200">© 2026 Gatherly</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="text-xl font-bold lg:hidden">
            Gatherly.
          </Link>
          <p className="mt-8 text-sm font-semibold text-indigo-600">
            WELCOME BACK
          </p>
          <h2 className="mt-2 text-3xl font-bold">Sign in to your account</h2>
          <p className="mt-2 mb-8 text-slate-500">
            Manage your events and registrations.
          </p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
