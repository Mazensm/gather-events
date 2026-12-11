import Link from "next/link";
import { notFound } from "next/navigation";
import { CapacityForm } from "@/components/CapacityForm";
import { CheckInPanel } from "@/components/CheckInPanel";
import { Card, cn, formatDate } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAttendees, getEvent } from "@/lib/queries";
import { getCounts } from "@/lib/rsvp";

export const metadata = { title: "Manage event" };

export default async function ManagePage({ params }: PageProps<"/events/[id]/manage">) {
  const id = Number((await params).id);
  const user = await requireUser(`/events/${id}/manage`);
  const row = await getEvent(id);
  // 404 for non-organizers too, so event management pages can't be discovered.
  if (!row || row.event.organizerId !== user.id) notFound();

  const { event } = row;
  const [counts, attendees] = await Promise.all([getCounts(await getDb(), id), getAttendees(id)]);
  const stats = [
    { label: "Going", value: counts.going, sub: `of ${event.capacity}` },
    { label: "Waitlist", value: counts.waitlist },
    { label: "Checked in", value: counts.checkedIn, sub: counts.going ? `${Math.round((counts.checkedIn / counts.going) * 100)}% turnout` : undefined },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/events/${id}`} className="text-sm text-indigo-600">← Event page</Link>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{event.title}</h1>
          <p className="text-zinc-500">{formatDate(event.startsAt)} · {event.location}</p>
        </div>
        <a
          href={`/events/${id}/attendees.csv`}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-zinc-50"
        >
          Export CSV
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-sm text-zinc-500">{s.label}</p>
            <p className="mt-1 text-3xl font-extrabold">{s.value}</p>
            {s.sub && <p className="text-xs text-zinc-400">{s.sub}</p>}
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Ticket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {attendees.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-zinc-400">No RSVPs yet. Share the event link!</td>
                </tr>
              )}
              {attendees.map((a) => (
                <tr key={a.ticketCode}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-zinc-400">{a.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        a.checkedInAt ? "bg-emerald-50 text-emerald-700" : a.status === "going" ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700",
                      )}
                    >
                      {a.checkedInAt ? "checked in" : a.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-zinc-500">{a.ticketCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-bold">Door check-in</h2>
            <CheckInPanel eventId={id} />
          </Card>
          <Card>
            <h2 className="mb-3 font-bold">Capacity</h2>
            <CapacityForm eventId={id} capacity={event.capacity} />
          </Card>
        </div>
      </div>
    </div>
  );
}
