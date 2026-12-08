import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Globe2,
  Ticket,
} from "lucide-react";
export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-2xl font-bold">
          Gatherly<span className="text-indigo-600">.</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link href="/login" className="btn btn-secondary">
            Log in
          </Link>
          <Link href="/register" className="btn btn-primary">
            Get started <ArrowRight size={16} />
          </Link>
        </nav>
      </header>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            <span className="h-2 w-2 rounded-full bg-indigo-600" /> THE EVENT
            PLATFORM FOR TEAMS
          </div>
          <h1 className="mt-6 text-5xl font-bold leading-tight tracking-tight text-slate-950 md:text-6xl">
            Bring your next big event{" "}
            <span className="text-indigo-600">to life.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Create beautiful event pages, collect registrations and manage every
            attendee — all from one simple workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn btn-primary px-5 py-3">
              Create your first event <ArrowRight size={17} />
            </Link>
            <Link href="/login" className="btn btn-secondary px-5 py-3">
              Explore dashboard
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-5 text-sm text-slate-500">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" /> Free
              registrations
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" /> No code
              required
            </span>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-5 rounded-[2rem] bg-indigo-100/70 blur-2xl" />
          <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-indigo-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-slate-500">EVENT OVERVIEW</p>
                <p className="mt-1 font-semibold">Your workspace</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Live preview
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 py-5">
              {[
                ["Events", "12"],
                ["Registrations", "1,284"],
                ["Published", "08"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold">{value}</p>
                </div>
              ))}
            </div>
            <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-6 text-white">
              <p className="text-xs font-semibold tracking-widest text-indigo-100">
                FEATURED EVENT
              </p>
              <h3 className="mt-5 text-3xl font-bold">
                Future of Work
                <br />
                Summit 2027
              </h3>
              <p className="mt-3 text-sm text-indigo-100">
                Ideas, people and possibilities — together.
              </p>
              <div className="mt-8 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm">
                  <CalendarDays size={16} /> 18 Feb 2027
                </span>
                <span className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-indigo-700">
                  Register now
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <Ticket size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Registration activity</p>
                  <p className="text-xs text-slate-500">
                    Live attendee management
                  </p>
                </div>
              </div>
              <Globe2 className="text-slate-400" />
            </div>
          </div>
        </div>
      </section>
      <section className="border-t border-slate-100 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Everything in one place
          </p>
          <h2 className="mt-3 text-3xl font-bold">
            From first idea to final attendee
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            A clear workflow for creating, publishing and managing events
            without juggling multiple tools.
          </p>
        </div>
      </section>
    </main>
  );
}
