import { getCurrentUser } from "@/lib/auth";
import { getAttendees, getEvent } from "@/lib/queries";

function csvCell(value: unknown) {
  const s = value instanceof Date ? value.toISOString() : String(value ?? "");
  // Quote everything and neutralize spreadsheet formula injection (=, +, -, @).
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(_req: Request, ctx: RouteContext<"/events/[id]/attendees.csv">) {
  const id = Number((await ctx.params).id);
  const user = await getCurrentUser();
  const row = await getEvent(id);
  if (!user || !row || row.event.organizerId !== user.id) {
    return new Response("Not found", { status: 404 });
  }

  const attendees = await getAttendees(id);
  const header = ["name", "email", "status", "ticket_code", "checked_in_at", "rsvped_at"];
  const lines = [
    header.join(","),
    ...attendees.map((a) =>
      [a.name, a.email, a.status, a.ticketCode, a.checkedInAt ?? "", a.rsvpedAt].map(csvCell).join(","),
    ),
  ];

  const filename = `${row.event.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-attendees.csv`;
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
