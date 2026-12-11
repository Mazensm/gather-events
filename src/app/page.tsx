import Link from "next/link";
import { CapacityBar, CategoryBadge, cn, formatDate } from "@/components/ui";
import { listUpcomingEvents } from "@/lib/queries";
import { CATEGORIES } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { category } = await searchParams;
  const active = typeof category === "string" && (CATEGORIES as readonly string[]).includes(category) ? category : undefined;
  const upcoming = await listUpcomingEvents(active);

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-500 px-8 py-14 text-white">
        <div className="absolute -right-16 -top-16 size-72 rounded-full bg-white/10 blur-2xl" />
        <p className="text-sm font-medium text-indigo-100">For student organizations</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
          Plan the event. We&apos;ll handle the RSVPs, waitlist and door.
        </h1>
        <p className="mt-4 max-w-xl text-indigo-100">
          Post an event, share the link, and check people in with a QR scan. Seats fill automatically and the waitlist moves up when someone cancels.
        </p>
        <Link href="/events/new" className="mt-7 inline-block rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50">
          Create an event
        </Link>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <h2 className="mr-3 text-xl font-bold">Upcoming</h2>
          {[undefined, ...CATEGORIES].map((c) => (
            <Link
              key={c ?? "all"}
              href={c ? `/?category=${c}` : "/"}
              className={cn(
                "rounded-full px-3 py-1 text-sm capitalize transition",
                active === c ? "bg-zinc-900 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:ring-zinc-300",
              )}
            >
              {c ?? "All"}
            </Link>
          ))}
        </div>

        {upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-zinc-500">
            No upcoming events yet.{" "}
            <Link href="/events/new" className="font-semibold text-indigo-600">Create the first one</Link>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/events/${e.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <CategoryBadge category={e.category} />
                    <span className="text-xs text-zinc-400">by {e.organizer}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold leading-snug group-hover:text-indigo-600">{e.title}</h3>
                  <p className="mt-1 text-sm text-zinc-500">{formatDate(e.startsAt)}</p>
                  <p className="text-sm text-zinc-500">{e.location}</p>
                  <div className="mt-auto pt-5">
                    <CapacityBar going={e.going} capacity={e.capacity} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
