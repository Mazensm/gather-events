import "server-only";
import { and, asc, desc, eq, gte, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { events, rsvps, users } from "@/db/schema";

const goingCount = sql<number>`(select count(*) from ${rsvps} where ${rsvps.eventId} = ${events.id} and ${rsvps.status} = 'going')`.mapWith(Number);

export async function listUpcomingEvents(category?: string) {
  const db = await getDb();
  return db
    .select({
      id: events.id,
      title: events.title,
      location: events.location,
      category: events.category,
      startsAt: events.startsAt,
      capacity: events.capacity,
      organizer: users.name,
      going: goingCount,
    })
    .from(events)
    .innerJoin(users, eq(users.id, events.organizerId))
    .where(and(gte(events.startsAt, new Date()), category ? eq(events.category, category) : undefined))
    .orderBy(asc(events.startsAt))
    .limit(60);
}

export async function getEvent(id: number) {
  if (!Number.isInteger(id)) return null;
  const db = await getDb();
  const [row] = await db
    .select({ event: events, organizer: users.name, going: goingCount })
    .from(events)
    .innerJoin(users, eq(users.id, events.organizerId))
    .where(eq(events.id, id));
  return row ?? null;
}

export async function getMyRsvp(eventId: number, userId: number) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId), ne(rsvps.status, "cancelled")));
  return row ?? null;
}

export async function getAttendees(eventId: number) {
  const db = await getDb();
  return db
    .select({
      name: users.name,
      email: users.email,
      status: rsvps.status,
      ticketCode: rsvps.ticketCode,
      checkedInAt: rsvps.checkedInAt,
      rsvpedAt: rsvps.createdAt,
    })
    .from(rsvps)
    .innerJoin(users, eq(users.id, rsvps.userId))
    .where(and(eq(rsvps.eventId, eventId), ne(rsvps.status, "cancelled")))
    .orderBy(asc(rsvps.status), asc(rsvps.updatedAt));
}

export async function getMyTickets(userId: number) {
  const db = await getDb();
  return db
    .select({
      eventId: events.id,
      title: events.title,
      location: events.location,
      startsAt: events.startsAt,
      status: rsvps.status,
      ticketCode: rsvps.ticketCode,
      checkedInAt: rsvps.checkedInAt,
    })
    .from(rsvps)
    .innerJoin(events, eq(events.id, rsvps.eventId))
    .where(and(eq(rsvps.userId, userId), ne(rsvps.status, "cancelled")))
    .orderBy(desc(gte(events.startsAt, new Date())), asc(events.startsAt));
}

export async function getMyOrganizedEvents(userId: number) {
  const db = await getDb();
  return db
    .select({ id: events.id, title: events.title, startsAt: events.startsAt, capacity: events.capacity, going: goingCount })
    .from(events)
    .where(eq(events.organizerId, userId))
    .orderBy(desc(events.startsAt));
}
