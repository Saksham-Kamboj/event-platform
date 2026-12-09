"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerParticipant } from "@/server/actions/registrations";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
type Ticket = { id: string; name: string; remaining: number };
type Props = { slug: string; tickets: Ticket[] };
export function RegistrationForm({ slug, tickets }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    try {
      const result = await registerParticipant(slug, Object.fromEntries(form));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/event/${slug}/success/${result.data.code}`);
    } finally {
      setPending(false);
    }
  }
  return (
    <form action={submit} className="space-y-4">
      <div>
        <Label htmlFor="registration-name">Full name</Label>
        <Input id="registration-name" name="name" required minLength={2} />
      </div>
      <div>
        <Label htmlFor="registration-email">Email address</Label>
        <Input id="registration-email" name="email" type="email" required />
      </div>
      <div>
        <Label htmlFor="registration-phone">Phone number</Label>
        <Input id="registration-phone" name="phone" required minLength={7} />
      </div>
      <div>
        <Label htmlFor="ticket-category">Ticket category</Label>
        <select className="field" name="ticketCategoryId" required>
          {tickets.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>
              {ticket.name} · {ticket.remaining} left
            </option>
          ))}
        </select>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button
        type="submit"
        className="w-full"
        disabled={tickets.length === 0}
        loading={pending}
      >
        {pending ? "Registering…" : "Complete registration"}
      </Button>
      <p className="text-center text-xs text-slate-400">
        Free registration · No payment required
      </p>
    </form>
  );
}
