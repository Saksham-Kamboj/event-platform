import Link from "next/link";
import {
  CalendarDays,
  LayoutDashboard,
  Settings,
  Users,
  Ticket,
} from "lucide-react";
import { routes } from "@/lib/routes";
export function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 border-r border-slate-200 bg-white min-h-screen p-5 flex-col">
      <Link
        href={routes.dashboard.home}
        className="text-xl font-bold tracking-tight mb-10"
      >
        Gatherly<span className="text-indigo-600">.</span>
      </Link>
      <nav className="space-y-1 text-sm">
        <Link
          className="flex items-center gap-3 rounded-md bg-indigo-50 text-indigo-700 px-3 py-2.5 font-semibold"
          href={routes.dashboard.home}
        >
          <LayoutDashboard size={18} /> Overview
        </Link>
        <Link
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-slate-600 hover:bg-slate-50"
          href={routes.dashboard.events.list}
        >
          <CalendarDays size={18} /> Events
        </Link>
        <Link
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-slate-600 hover:bg-slate-50"
          href={routes.dashboard.home}
        >
          <Users size={18} /> Participants
        </Link>
        <Link
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-slate-600 hover:bg-slate-50"
          href={routes.dashboard.home}
        >
          <Ticket size={18} /> Tickets
        </Link>
      </nav>
      <div className="mt-auto">
        <Link
          className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-600"
          href={routes.dashboard.home}
        >
          <Settings size={18} /> Settings
        </Link>
      </div>
    </aside>
  );
}
