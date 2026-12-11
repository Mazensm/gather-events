import QRCode from "qrcode";
import { cn, formatDate } from "./ui";

export async function Ticket({
  title,
  startsAt,
  location,
  ticketCode,
  status,
  checkedInAt,
}: {
  title: string;
  startsAt: Date;
  location: string;
  ticketCode: string;
  status: "going" | "waitlist";
  checkedInAt: Date | null;
}) {
  // Rendered on the server as inline SVG: no client JS, prints and screenshots crisply.
  const svg = status === "going" ? await QRCode.toString(ticketCode, { type: "svg", margin: 1, width: 160 }) : null;
  return (
    <div className="flex overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex-1 p-5">
        <p className={cn("text-xs font-semibold uppercase tracking-wider", status === "going" ? "text-indigo-600" : "text-amber-600")}>
          {checkedInAt ? "Checked in" : status === "going" ? "Ticket" : "Waitlist"}
        </p>
        <h3 className="mt-1 text-lg font-bold">{title}</h3>
        <p className="text-sm text-zinc-500">{formatDate(startsAt)}</p>
        <p className="text-sm text-zinc-500">{location}</p>
        {status === "going" && <p className="mt-3 font-mono text-sm tracking-wider text-zinc-700">{ticketCode}</p>}
        {status === "waitlist" && (
          <p className="mt-3 text-sm text-zinc-500">You&apos;ll get a ticket automatically if a spot opens up.</p>
        )}
      </div>
      {svg && (
        <div className="grid w-44 place-items-center border-l border-dashed border-zinc-200 bg-zinc-50 p-3">
          <div aria-label={`QR code for ticket ${ticketCode}`} role="img" className="size-36 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
      )}
    </div>
  );
}
