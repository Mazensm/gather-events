import Link from "next/link";
import { notFound } from "next/navigation";
import { RsvpButton } from "@/components/RsvpButton";
import { Ticket } from "@/components/Ticket";
import { CapacityBar, Card, CategoryBadge, formatDate } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getEvent, getMyRsvp } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/events/[id]">) {
  const row = await getEvent(Number((await params).id));
  return { title: row?.event.title ?? "Event not found" };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const id = Number((await params).id);
  const row = await getEvent(id);
  if (!row) notFound();

  const { event, organizer, going } = row;
  const user = await getCurrentUser();
  const mine = user ? await getMyRsvp(id, user.id) : null;
  const isOrganizer = user?.id === event.organizerId;
  const past = event.startsAt < new Date();
  const status = mine?.status === "going" || mine?.status === "waitlist" ? mine.status : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <article>
        <CategoryBadge category={event.category} />
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">{event.title}</h1>
        <p className="mt-2 text-zinc-500">Hosted by {organizer}</p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">When</dt>
            <dd className="mt-1 font-medium">
              {formatDate(event.startsAt)}
              {event.endsAt && <> to {formatDate(event.endsAt, { weekday: undefined, month: undefined, day: undefined })}</>}
            </dd>
          </div>
          <div className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Where</dt>
            <dd className="mt-1 font-medium">{event.location}</dd>
          </div>
        </dl>

        {event.description && (
          <div className="mt-8 whitespace-pre-line leading-relaxed text-zinc-700">{event.description}</div>
        )}

        {status && (
          <div className="mt-8">
            <Ticket
              title={event.title}
              startsAt={event.startsAt}
              location={event.location}
              ticketCode={mine!.ticketCode}
              status={status}
              checkedInAt={mine!.checkedInAt}
            />
          </div>
        )}
      </article>

      <aside className="space-y-4">
        <Card className="space-y-4 lg:sticky lg:top-24">
          <p className="text-3xl font-extrabold">
            {going}
            <span className="text-base font-medium text-zinc-400"> / {event.capacity} going</span>
          </p>
          <CapacityBar going={going} capacity={event.capacity} />
          {past ? (
            <p className="rounded-lg bg-zinc-100 px-3 py-2 text-center text-sm text-zinc-500">This event has started</p>
          ) : user ? (
            <RsvpButton eventId={event.id} status={status} full={going >= event.capacity} />
          ) : (
            <Link
              href={`/login?next=/events/${event.id}`}
              className="block rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Log in to RSVP
            </Link>
          )}
          {isOrganizer && (
            <Link href={`/events/${event.id}/manage`} className="block text-center text-sm font-semibold text-indigo-600">
              Manage &amp; check in →
            </Link>
          )}
        </Card>
      </aside>
    </div>
  );
}
