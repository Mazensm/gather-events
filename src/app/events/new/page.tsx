import { EventForm } from "@/components/EventForm";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireUser("/events/new");
  return <EventForm />;
}
