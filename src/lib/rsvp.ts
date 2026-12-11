import { randomBytes } from "node:crypto";
import { and, asc, count, eq, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { events, rsvps, type RsvpStatus } from "@/db/schema";

export class RsvpError extends Error {}

/** Human-friendly, unguessable ticket code, e.g. "GTH-7K2M-Q9XD". */
export function newTicketCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I confusion
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `GTH-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export interface EventCounts {
  going: number;
  waitlist: number;
  checkedIn: number;
}

export async function getCounts(db: DB, eventId: number): Promise<EventCounts> {
  const rows = await db
    .select({
      status: rsvps.status,
      n: count(),
      checkedIn: sql<number>`count(${rsvps.checkedInAt})`.mapWith(Number),
    })
    .from(rsvps)
    .where(eq(rsvps.eventId, eventId))
    .groupBy(rsvps.status);

  const counts: EventCounts = { going: 0, waitlist: 0, checkedIn: 0 };
  for (const r of rows) {
    if (r.status === "going") {
      counts.going = r.n;
      counts.checkedIn = r.checkedIn;
    } else if (r.status === "waitlist") {
      counts.waitlist = r.n;
    }
  }
  return counts;
}

/**
 * RSVP a user to an event. Goes straight to "going" if there's room, otherwise joins the
 * waitlist. Idempotent: RSVPing twice returns the existing spot.
 *
 * Runs in a transaction that locks the event row, so two people can't grab the last seat
 * at the same time.
 */
export async function rsvp(db: DB, eventId: number, userId: number): Promise<RsvpStatus> {
  return db.transaction(async (tx) => {
    const [event] = await tx
      .select({ id: events.id, capacity: events.capacity, startsAt: events.startsAt })
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");
    if (!event) throw new RsvpError("Event not found");
    if (event.startsAt.getTime() < Date.now()) throw new RsvpError("This event already started");

    const [existing] = await tx
      .select()
      .from(rsvps)
      .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)));
    if (existing && existing.status !== "cancelled") return existing.status;

    const [{ going }] = await tx
      .select({ going: count() })
      .from(rsvps)
      .where(and(eq(rsvps.eventId, eventId), eq(rsvps.status, "going")));
    const status: RsvpStatus = going < event.capacity ? "going" : "waitlist";

    if (existing) {
      await tx
        .update(rsvps)
        .set({ status, updatedAt: new Date(), checkedInAt: null })
        .where(eq(rsvps.id, existing.id));
    } else {
      await tx.insert(rsvps).values({ eventId, userId, status, ticketCode: newTicketCode() });
    }
    return status;
  });
}

/**
 * Cancel a user's RSVP. If they had a seat, the longest-waiting person on the waitlist is
 * promoted. Returns the promoted user's id, if any.
 */
export async function cancelRsvp(db: DB, eventId: number, userId: number): Promise<number | null> {
  return db.transaction(async (tx) => {
    const [event] = await tx
      .select({ capacity: events.capacity })
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");
    if (!event) throw new RsvpError("Event not found");

    const [mine] = await tx
      .select()
      .from(rsvps)
      .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)));
    if (!mine || mine.status === "cancelled") return null;

    await tx
      .update(rsvps)
      .set({ status: "cancelled", updatedAt: new Date(), checkedInAt: null })
      .where(eq(rsvps.id, mine.id));

    if (mine.status !== "going") return null;
    return promoteFromWaitlist(tx as unknown as DB, eventId, event.capacity);
  });
}

async function promoteFromWaitlist(db: DB, eventId: number, capacity: number) {
  const [{ going }] = await db
    .select({ going: count() })
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.status, "going")));
  if (going >= capacity) return null;

  const [next] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.status, "waitlist")))
    .orderBy(asc(rsvps.updatedAt), asc(rsvps.id))
    .limit(1);
  if (!next) return null;

  await db
    .update(rsvps)
    .set({ status: "going", updatedAt: new Date() })
    .where(eq(rsvps.id, next.id));
  return next.userId;
}

export type CheckInResult =
  | { ok: true; name: string; alreadyCheckedIn: boolean }
  | { ok: false; reason: string };

/** Check an attendee in by the code on their QR ticket. */
export async function checkIn(db: DB, eventId: number, rawCode: string): Promise<CheckInResult> {
  const code = rawCode.trim().toUpperCase();
  const row = await db.query.rsvps.findFirst({
    where: and(eq(rsvps.eventId, eventId), eq(rsvps.ticketCode, code)),
    with: { user: { columns: { name: true } } },
  });
  if (!row) return { ok: false, reason: "No ticket with that code for this event" };
  if (row.status === "waitlist") return { ok: false, reason: `${row.user.name} is still on the waitlist` };
  if (row.status === "cancelled") return { ok: false, reason: `${row.user.name} cancelled their RSVP` };
  if (row.checkedInAt) return { ok: true, name: row.user.name, alreadyCheckedIn: true };

  await db.update(rsvps).set({ checkedInAt: new Date() }).where(eq(rsvps.id, row.id));
  return { ok: true, name: row.user.name, alreadyCheckedIn: false };
}

/** Lowering capacity is allowed, but never below the number of people already going. */
export async function updateCapacity(db: DB, eventId: number, capacity: number) {
  const { going } = await getCounts(db, eventId);
  if (capacity < going) {
    throw new RsvpError(`${going} people are already going, so capacity can't be lower than that`);
  }
  await db.update(events).set({ capacity }).where(eq(events.id, eventId));
  // Raising capacity opens seats: promote from the waitlist until full.
  while ((await promoteFromWaitlist(db, eventId, capacity)) !== null) {}
}
