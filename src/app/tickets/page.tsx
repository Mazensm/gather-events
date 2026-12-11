import Link from "next/link";
import { Ticket } from "@/components/Ticket";
import { requireUser } from "@/lib/auth";
import { getMyTickets } from "@/lib/queries";

export const metadata = { title: "My tickets" };

export default async function TicketsPage() {
  const user = await requireUser("/tickets");
  const tickets = await getMyTickets(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">My tickets</h1>
        <p className="text-zinc-500">Show the QR code at the door to check in.</p>
      </div>
      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-zinc-500">
          No tickets yet. <Link href="/" className="font-semibold text-indigo-600">Find an event</Link>
        </div>
      ) : (
        tickets.map((t) => (
          <Link key={t.ticketCode} href={`/events/${t.eventId}`} className="block transition hover:-translate-y-0.5">
            <Ticket {...t} status={t.status as "going" | "waitlist"} />
          </Link>
        ))
      )}
    </div>
  );
}
