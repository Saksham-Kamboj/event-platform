"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createEvent } from "@/server/actions/events";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
export function EventForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const data = Object.fromEntries(form);
    try {
      const result = await createEvent({
        ...data,
        maxRegistrations: data.maxRegistrations
          ? Number(data.maxRegistrations)
          : undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/dashboard/events/${result.data.id}/overview`);
    } finally {
      setPending(false);
    }
  }
  return (
    <Card className="p-6">
      <form action={submit} className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="event-name">Event name</Label>
            <Input
              id="event-name"
              name="name"
              required
              minLength={3}
              placeholder="TechFest 2027"
            />
          </div>
          <div>
            <Label htmlFor="event-category">Category</Label>
            <select className="field" name="category">
              <option>Technology</option>
              <option>Education</option>
              <option>Business</option>
              <option>Arts & Culture</option>
              <option>Community</option>
            </select>
          </div>
          <div>
            <Label htmlFor="event-date">Date</Label>
            <Input id="event-date" type="date" name="date" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="event-start">Start time</Label>
              <Input id="event-start" type="time" name="startTime" required />
            </div>
            <div>
              <Label htmlFor="event-end">End time</Label>
              <Input id="event-end" type="time" name="endTime" required />
            </div>
          </div>
          <div>
            <Label htmlFor="event-mode">Event mode</Label>
            <select className="field" name="mode">
              <option value="OFFLINE">In person</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>
          <div>
            <Label htmlFor="event-venue">Venue / meeting link</Label>
            <Input
              id="event-venue"
              name="venue"
              placeholder="Venue or online meeting URL"
            />
          </div>
          <div>
            <Label htmlFor="event-organizer">Organizer name</Label>
            <Input
              id="event-organizer"
              name="organizerName"
              required
              placeholder="Your name"
            />
          </div>
          <div>
            <Label htmlFor="event-email">Contact email</Label>
            <Input
              id="event-email"
              name="contactEmail"
              type="email"
              required
              placeholder="events@company.com"
            />
          </div>
          <div>
            <Label htmlFor="event-phone">Contact phone</Label>
            <Input
              id="event-phone"
              name="contactPhone"
              required
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <Label htmlFor="event-max">Maximum registrations</Label>
            <Input
              id="event-max"
              name="maxRegistrations"
              type="number"
              min="1"
              placeholder="Unlimited"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="event-description">Description</Label>
          <Textarea
            id="event-description"
            name="description"
            rows={4}
            required
            minLength={10}
            placeholder="What is this event about?"
          />
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href="/dashboard">Cancel</Link>
          </Button>
          <Button type="submit" loading={pending}>
            {pending ? "Creating…" : "Create event"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
