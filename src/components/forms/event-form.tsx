"use client";
import { useState } from "react";
import { createEvent } from "@/server/actions/events";
export function EventForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(form: FormData) {
    setPending(true);
    setError("");
    const data = Object.fromEntries(form);
    const result = await createEvent({
      ...data,
      maxRegistrations: data.maxRegistrations
        ? Number(data.maxRegistrations)
        : undefined,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.href = `/dashboard/events/${result.data.id}/overview`;
  }
  return (
    <form action={submit} className="surface p-6 space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label">Event name</label>
          <input
            className="field"
            name="name"
            required
            minLength={3}
            placeholder="TechFest 2027"
          />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="field" name="category">
            <option>Technology</option>
            <option>Education</option>
            <option>Business</option>
            <option>Arts & Culture</option>
            <option>Community</option>
          </select>
        </div>
        <div>
          <label className="label">Date</label>
          <input className="field" type="date" name="date" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Start time</label>
            <input className="field" type="time" name="startTime" required />
          </div>
          <div>
            <label className="label">End time</label>
            <input className="field" type="time" name="endTime" required />
          </div>
        </div>
        <div>
          <label className="label">Event mode</label>
          <select className="field" name="mode">
            <option value="OFFLINE">In person</option>
            <option value="ONLINE">Online</option>
          </select>
        </div>
        <div>
          <label className="label">Venue / meeting link</label>
          <input
            className="field"
            name="venue"
            placeholder="Venue or online meeting URL"
          />
        </div>
        <div>
          <label className="label">Organizer name</label>
          <input
            className="field"
            name="organizerName"
            required
            placeholder="Your name"
          />
        </div>
        <div>
          <label className="label">Contact email</label>
          <input
            className="field"
            name="contactEmail"
            type="email"
            required
            placeholder="events@company.com"
          />
        </div>
        <div>
          <label className="label">Contact phone</label>
          <input
            className="field"
            name="contactPhone"
            required
            placeholder="+91 98765 43210"
          />
        </div>
        <div>
          <label className="label">Maximum registrations</label>
          <input
            className="field"
            name="maxRegistrations"
            type="number"
            min="1"
            placeholder="Unlimited"
          />
        </div>
      </div>
      <div>
        <label className="label">Description</label>
        <textarea
          className="field"
          name="description"
          rows={4}
          required
          minLength={10}
          placeholder="What is this event about?"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-3">
        <a className="btn btn-secondary" href="/dashboard">
          Cancel
        </a>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Creating…" : "Create event"}
        </button>
      </div>
    </form>
  );
}
