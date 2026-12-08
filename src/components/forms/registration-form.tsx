"use client";
import { useState } from "react";
import { registerParticipant } from "@/server/actions/registrations";
type Ticket = { id: string; name: string; remaining: number };
type Props = { slug: string; tickets: Ticket[] };
export function RegistrationForm({ slug, tickets }: Props) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const result = await registerParticipant(slug, Object.fromEntries(form));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.href = `/event/${slug}/success/${result.data.code}`;
  }
  return (
    <form action={submit} className="space-y-4">
      <div>
        <label className="label">Full name</label>
        <input className="field" name="name" required minLength={2} />
      </div>
      <div>
        <label className="label">Email address</label>
        <input className="field" name="email" type="email" required />
      </div>
      <div>
        <label className="label">Phone number</label>
        <input className="field" name="phone" required minLength={7} />
      </div>
      <div>
        <label className="label">Ticket category</label>
        <select className="field" name="ticketCategoryId" required>
          {tickets.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>
              {ticket.name} · {ticket.remaining} left
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        className="btn btn-primary w-full"
        disabled={pending || tickets.length === 0}
      >
        {pending ? "Registering…" : "Complete registration"}
      </button>
      <p className="text-center text-xs text-slate-400">
        Free registration · No payment required
      </p>
    </form>
  );
}
