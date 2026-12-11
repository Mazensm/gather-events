"use client";

import { useActionState } from "react";
import { toggleRsvp } from "@/app/actions";
import { Button } from "./ui";

export function RsvpButton({
  eventId,
  status,
  full,
}: {
  eventId: number;
  status: "going" | "waitlist" | null;
  full: boolean;
}) {
  const active = status !== null;
  const [state, action, pending] = useActionState(() => toggleRsvp(eventId, active), undefined);

  const label = pending
    ? "Saving…"
    : status === "going"
      ? "Cancel RSVP"
      : status === "waitlist"
        ? "Leave waitlist"
        : full
          ? "Join waitlist"
          : "RSVP";

  return (
    <form action={action} className="space-y-2">
      <Button className="w-full" variant={active ? "danger" : "primary"} disabled={pending}>
        {label}
      </Button>
      {state?.message && <p className="text-center text-sm text-emerald-700" role="status">{state.message}</p>}
      {state?.error && <p className="text-center text-sm text-rose-600" role="alert">{state.error}</p>}
    </form>
  );
}
