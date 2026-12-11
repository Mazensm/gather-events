"use client";

import { useActionState } from "react";
import { changeCapacity } from "@/app/actions";
import { Button } from "./ui";

export function CapacityForm({ eventId, capacity }: { eventId: number; capacity: number }) {
  const [state, action, pending] = useActionState(changeCapacity.bind(null, eventId), undefined);
  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <input
          name="capacity"
          type="number"
          min={1}
          defaultValue={capacity}
          aria-label="Capacity"
          className="w-28 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <Button variant="secondary" disabled={pending}>Update</Button>
      </div>
      <p className="text-xs text-zinc-400">Raising capacity moves people up from the waitlist automatically.</p>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state?.message && <p className="text-sm text-emerald-700">{state.message}</p>}
    </form>
  );
}
