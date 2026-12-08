"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
export function LoginForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });
    setPending(false);
    if (result?.error) {
      setError("Email or password is incorrect");
      return;
    }
    window.location.href = "/dashboard";
  }
  return (
    <form action={submit} className="space-y-4">
      <div>
        <label className="label">Work email</label>
        <input
          className="field"
          name="email"
          type="email"
          required
          placeholder="you@company.com"
        />
      </div>
      <div>
        <label className="label">Password</label>
        <input
          className="field"
          name="password"
          type="password"
          required
          placeholder="Enter your password"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm muted">
        New to Gatherly?{" "}
        <Link className="text-indigo-600 font-semibold" href="/register">
          Create an account
        </Link>
      </p>
    </form>
  );
}
