"use client";
import { useState } from "react";
import Link from "next/link";
import { registerOrganization } from "@/server/actions/auth";
export function RegisterForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const result = await registerOrganization(Object.fromEntries(form));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.href = "/login?created=1";
  }
  return (
    <form action={submit} className="space-y-3">
      <div>
        <label className="label">Organization name</label>
        <input
          className="field"
          name="organizationName"
          required
          minLength={2}
          placeholder="Acme Events"
        />
      </div>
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
        <label className="label">Phone</label>
        <input
          className="field"
          name="phone"
          required
          placeholder="+91 98765 43210"
        />
      </div>
      <div>
        <label className="label">Password</label>
        <input
          className="field"
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label className="label">
          Description <span className="muted font-normal">(optional)</span>
        </label>
        <textarea
          className="field"
          name="description"
          rows={2}
          placeholder="Tell attendees about your organization"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? "Creating account…" : "Create organization"}
      </button>
      <p className="text-center text-sm muted">
        Already registered?{" "}
        <Link className="text-indigo-600 font-semibold" href="/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}
