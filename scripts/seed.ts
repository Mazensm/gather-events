/**
 * Seeds demo data: `npm run db:seed`
 * Log in as organizer@demo.dev / password123 to see the organizer dashboard.
 */
import bcrypt from "bcryptjs";
import { getDb } from "../src/db";
import { events, users } from "../src/db/schema";
import { rsvp } from "../src/lib/rsvp";

const day = 86_400_000;
const at = (days: number, hour: number) => {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function main() {
  const db = await getDb();
  const passwordHash = await bcrypt.hash("password123", 10);
  const people = await db
    .insert(users)
    .values([
      { name: "Demo Organizer", email: "organizer@demo.dev", passwordHash },
      ...["Amira Hassan", "Bilal Osman", "Chloe Park", "Diego Ruiz", "Esi Mensah", "Farah Ali"].map((name) => ({
        name,
        email: `${name.split(" ")[0].toLowerCase()}@demo.dev`,
        passwordHash,
      })),
    ])
    .onConflictDoNothing()
    .returning();
  if (people.length === 0) {
    console.log("Already seeded.");
    return;
  }
  const [organizer, ...students] = people;

  const created = await db
    .insert(events)
    .values(
      [
      { title: "Welcome Back Night", category: "social", location: "Student Commons Ballroom", startsAt: at(3, 19), capacity: 120, description: "Food, music and a chance to meet everyone before midterms hit." },
      { title: "Resume Review with Alumni", category: "career", location: "Engineering East 1232", startsAt: at(5, 17), capacity: 4, description: "Bring a printed resume. 15 minute one-on-one reviews with alumni engineers." },
      { title: "Culture Night Rehearsal", category: "cultural", location: "Grace St Theater", startsAt: at(8, 18), capacity: 40 },
      { title: "Intramural Soccer Tryouts", category: "sports", location: "Cary Street Gym, Court 3", startsAt: at(10, 20), capacity: 24 },
      { title: "Food Bank Volunteer Shift", category: "service", location: "Community Food Bank", startsAt: at(12, 9), capacity: 15 },
      { title: "Intro to Git Workshop", category: "academic", location: "Library Room 201", startsAt: at(6, 16), capacity: 30 },
      ].map((e) => ({ ...e, organizerId: organizer.id })),
    )
    .returning({ id: events.id });

  // Fill the resume review so the waitlist is visible.
  for (const s of students) await rsvp(db, created[1].id, s.id);
  for (const s of students.slice(0, 4)) await rsvp(db, created[0].id, s.id);
  console.log(`Seeded ${people.length} users and ${created.length} events (organizer: ${organizer.email}).`);
}

main().then(() => process.exit(0));
