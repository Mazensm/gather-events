"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { events, users } from "@/db/schema";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { cancelRsvp, checkIn, rsvp, RsvpError, updateCapacity, type CheckInResult } from "@/lib/rsvp";
import { createSession, destroySession } from "@/lib/session";
import { eventSchema, loginSchema, signupSchema, toFieldErrors, type FormState } from "@/lib/validation";

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  // Only allow same-site relative paths to prevent open redirects.
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const db = await getDb();
  const { name, email, password } = parsed.data;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) return { fieldErrors: { email: ["An account with this email already exists"] } };

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash: await bcrypt.hash(password, 10) })
    .returning({ id: users.id });
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
  // Same message either way so the form doesn't reveal which emails have accounts.
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { error: "Incorrect email or password" };
  }
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/events/new");
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const db = await getDb();
  const [event] = await db
    .insert(events)
    .values({ ...parsed.data, organizerId: user.id })
    .returning({ id: events.id });
  revalidatePath("/");
  redirect(`/events/${event.id}/manage`);
}

export async function toggleRsvp(eventId: number, going: boolean): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/events/${eventId}`);
  const db = await getDb();
  try {
    if (going) {
      await cancelRsvp(db, eventId, user.id);
    } else {
      const status = await rsvp(db, eventId, user.id);
      revalidatePath(`/events/${eventId}`);
      return {
        ok: true,
        message: status === "going" ? "You're going! Your ticket is in My tickets." : "Event is full, you're on the waitlist.",
      };
    }
  } catch (e) {
    if (e instanceof RsvpError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/events/${eventId}`);
  return { ok: true, message: "RSVP cancelled" };
}

async function requireOrganizer(eventId: number) {
  const user = await requireUser(`/events/${eventId}/manage`);
  const db = await getDb();
  const [event] = await db.select().from(events).where(eq(events.id, eventId));
  if (!event || event.organizerId !== user.id) throw new Error("Not allowed");
  return { db, event };
}

export async function checkInTicket(eventId: number, code: string): Promise<CheckInResult> {
  const { db } = await requireOrganizer(eventId);
  const result = await checkIn(db, eventId, code);
  revalidatePath(`/events/${eventId}/manage`);
  return result;
}

export async function changeCapacity(eventId: number, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireOrganizer(eventId);
  const capacity = Number(form.get("capacity"));
  if (!Number.isInteger(capacity) || capacity < 1) return { error: "Enter a whole number above 0" };
  try {
    await updateCapacity(db, eventId, capacity);
  } catch (e) {
    if (e instanceof RsvpError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/manage`);
  return { ok: true, message: "Capacity updated" };
}
