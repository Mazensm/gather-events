import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createPgliteDb, type DB } from "@/db";
import { events, rsvps, users } from "@/db/schema";
import { cancelRsvp, checkIn, getCounts, newTicketCode, rsvp, RsvpError, updateCapacity } from "./rsvp";

// Every test gets a fresh in-memory Postgres (PGlite) with real migrations applied.
let db: DB;
let eventId: number;
let userIds: number[];

beforeEach(async () => {
  db = await createPgliteDb();
  const created = await db
    .insert(users)
    .values(
      ["Organizer", "Amira", "Bilal", "Chidi", "Dana"].map((name, i) => ({
        name,
        email: `${name.toLowerCase()}${i}@example.com`,
        passwordHash: "x",
      })),
    )
    .returning({ id: users.id });
  userIds = created.map((u) => u.id);
  const [event] = await db
    .insert(events)
    .values({
      organizerId: userIds[0],
      title: "SSA Welcome Night",
      location: "Student Commons",
      startsAt: new Date(Date.now() + 86_400_000),
      capacity: 2,
    })
    .returning({ id: events.id });
  eventId = event.id;
});

const [, amira, bilal, chidi] = [0, 1, 2, 3];

describe("rsvp", () => {
  it("fills seats then puts people on the waitlist", async () => {
    expect(await rsvp(db, eventId, userIds[amira])).toBe("going");
    expect(await rsvp(db, eventId, userIds[bilal])).toBe("going");
    expect(await rsvp(db, eventId, userIds[chidi])).toBe("waitlist");
    expect(await getCounts(db, eventId)).toEqual({ going: 2, waitlist: 1, checkedIn: 0 });
  });

  it("is idempotent", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await rsvp(db, eventId, userIds[amira]);
    expect((await getCounts(db, eventId)).going).toBe(1);
  });

  it("never oversells under concurrent RSVPs", async () => {
    const results = await Promise.all(userIds.slice(1).map((id) => rsvp(db, eventId, id)));
    expect(results.filter((s) => s === "going")).toHaveLength(2);
    expect(results.filter((s) => s === "waitlist")).toHaveLength(2);
  });

  it("rejects RSVPs to events that already started", async () => {
    await db.update(events).set({ startsAt: new Date(Date.now() - 1000) }).where(eq(events.id, eventId));
    await expect(rsvp(db, eventId, userIds[amira])).rejects.toBeInstanceOf(RsvpError);
  });
});

describe("cancelRsvp", () => {
  it("promotes the first person on the waitlist", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await rsvp(db, eventId, userIds[bilal]);
    await rsvp(db, eventId, userIds[chidi]); // waitlist #1
    await rsvp(db, eventId, userIds[4]); // waitlist #2

    const promoted = await cancelRsvp(db, eventId, userIds[amira]);
    expect(promoted).toBe(userIds[chidi]);
    expect(await getCounts(db, eventId)).toEqual({ going: 2, waitlist: 1, checkedIn: 0 });
  });

  it("does not promote anyone when a waitlisted person cancels", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await rsvp(db, eventId, userIds[bilal]);
    await rsvp(db, eventId, userIds[chidi]);
    expect(await cancelRsvp(db, eventId, userIds[chidi])).toBeNull();
    expect(await getCounts(db, eventId)).toEqual({ going: 2, waitlist: 0, checkedIn: 0 });
  });

  it("lets people come back after cancelling", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await cancelRsvp(db, eventId, userIds[amira]);
    expect(await rsvp(db, eventId, userIds[amira])).toBe("going");
  });
});

describe("checkIn", () => {
  async function ticketFor(userId: number) {
    const [row] = await db.select().from(rsvps).where(eq(rsvps.userId, userId));
    return row.ticketCode;
  }

  it("checks in a going attendee once", async () => {
    await rsvp(db, eventId, userIds[amira]);
    const code = await ticketFor(userIds[amira]);

    expect(await checkIn(db, eventId, code.toLowerCase())).toEqual({ ok: true, name: "Amira", alreadyCheckedIn: false });
    expect(await checkIn(db, eventId, code)).toEqual({ ok: true, name: "Amira", alreadyCheckedIn: true });
    expect((await getCounts(db, eventId)).checkedIn).toBe(1);
  });

  it("refuses waitlisted, cancelled and unknown tickets", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await rsvp(db, eventId, userIds[bilal]);
    await rsvp(db, eventId, userIds[chidi]);
    expect(await checkIn(db, eventId, await ticketFor(userIds[chidi]))).toMatchObject({ ok: false });

    await cancelRsvp(db, eventId, userIds[amira]);
    expect(await checkIn(db, eventId, await ticketFor(userIds[amira]))).toMatchObject({ ok: false });

    expect(await checkIn(db, eventId, "GTH-NOPE-NOPE")).toMatchObject({ ok: false });
  });
});

describe("updateCapacity", () => {
  it("promotes from the waitlist when capacity grows", async () => {
    for (const id of userIds.slice(1)) await rsvp(db, eventId, id);
    await updateCapacity(db, eventId, 4);
    expect(await getCounts(db, eventId)).toEqual({ going: 4, waitlist: 0, checkedIn: 0 });
  });

  it("won't drop below the number already going", async () => {
    await rsvp(db, eventId, userIds[amira]);
    await rsvp(db, eventId, userIds[bilal]);
    await expect(updateCapacity(db, eventId, 1)).rejects.toThrow(/already going/);
  });
});

describe("newTicketCode", () => {
  it("has a readable, unambiguous format", () => {
    expect(newTicketCode()).toMatch(/^GTH-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
});
