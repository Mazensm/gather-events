import Link from "next/link";
import { CapacityBar, Card, formatDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getMyOrganizedEvents } from "@/lib/queries";

export const metadata = { title: "Organizing" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const mine = await getMyOrganizedEvents(user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Events you&apos;re organizing</h1>
          <p className="text-zinc-500">Hi {user.name.split(" ")[0]}, here&apos;s how things are filling up.</p>
        </div>
        <Link href="/events/new" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
          New event
        </Link>
      </div>
      {mine.length === 0 ? (
        <Card className="text-center text-zinc-500">You haven&apos;t created any events yet.</Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {mine.map((e) => (
            <Link key={e.id} href={`/events/${e.id}/manage`}>
              <Card className="transition hover:shadow-md">
                <h2 className="font-bold">{e.title}</h2>
                <p className="mb-4 text-sm text-zinc-500">{formatDate(e.startsAt)}</p>
                <CapacityBar going={e.going} capacity={e.capacity} />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
