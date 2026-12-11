"use client";

import { useActionState } from "react";
import { createEvent } from "@/app/actions";
import { CATEGORIES } from "@/lib/validation";
import { Button, Card, Input } from "./ui";

export function EventForm() {
  const [state, action, pending] = useActionState(createEvent, undefined);
  const fe = state?.fieldErrors;

  // datetime-local has no timezone; convert to ISO in the browser so the server stores the
  // moment the organizer actually meant, wherever the server runs.
  function submit(form: FormData) {
    for (const key of ["startsAt", "endsAt"]) {
      const value = form.get(key);
      if (typeof value === "string" && value) form.set(key, new Date(value).toISOString());
    }
    return action(form);
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">New event</h1>
      <p className="mt-1 text-sm text-zinc-500">You&apos;ll get a shareable page, automatic waitlist and a check-in dashboard.</p>
      <form action={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <Input className="sm:col-span-2" label="Title" name="title" placeholder="SSA Welcome Night" required error={fe?.title} />
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-zinc-700">Description</span>
          <textarea
            name="description"
            rows={4}
            placeholder="What should people expect? Food, dress code, who it's for…"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm outline-none ring-indigo-500/20 focus:border-indigo-500 focus:ring-4"
          />
        </label>
        <Input label="Location" name="location" placeholder="Student Commons, Room 2" required error={fe?.location} />
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">Category</span>
          <select name="category" defaultValue="social" className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm capitalize">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <Input label="Starts" name="startsAt" type="datetime-local" required error={fe?.startsAt} />
        <Input label="Ends (optional)" name="endsAt" type="datetime-local" error={fe?.endsAt} />
        <Input label="Capacity" name="capacity" type="number" min={1} defaultValue={50} required error={fe?.capacity} />
        {state?.error && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{state.error}</p>}
        <div className="sm:col-span-2">
          <Button disabled={pending}>{pending ? "Creating…" : "Create event"}</Button>
        </div>
      </form>
    </Card>
  );
}
