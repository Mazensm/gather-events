import type { ComponentProps, ReactNode } from "react";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const TZ = process.env.NEXT_PUBLIC_TIMEZONE ?? "America/New_York";

export function formatDate(d: Date, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
    ...opts,
  }).format(d);
}

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "danger" }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500",
        variant === "secondary" && "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50",
        variant === "danger" && "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
        className,
      )}
      {...props}
    />
  );
}

export function Input({ label, name, error, className, ...props }: ComponentProps<"input"> & { label: string; error?: string[] }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-sm font-medium text-zinc-700">{label}</span>
      <input
        name={name}
        aria-invalid={error ? true : undefined}
        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none ring-indigo-500/20 focus:border-indigo-500 focus:ring-4 aria-invalid:border-rose-400"
        {...props}
      />
      {error?.[0] && <span className="mt-1 block text-xs text-rose-600">{error[0]}</span>}
    </label>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm", className)}>{children}</div>;
}

const CATEGORY_STYLES: Record<string, string> = {
  social: "bg-pink-50 text-pink-700 ring-pink-200",
  cultural: "bg-amber-50 text-amber-800 ring-amber-200",
  academic: "bg-sky-50 text-sky-700 ring-sky-200",
  sports: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  career: "bg-violet-50 text-violet-700 ring-violet-200",
  service: "bg-teal-50 text-teal-700 ring-teal-200",
};

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1", CATEGORY_STYLES[category] ?? "bg-zinc-100 text-zinc-700 ring-zinc-200")}>
      {category}
    </span>
  );
}

export function CapacityBar({ going, capacity }: { going: number; capacity: number }) {
  const pct = Math.min(100, Math.round((going / capacity) * 100));
  const full = going >= capacity;
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={going} aria-valuemax={capacity} aria-label="Seats taken">
        <div className={cn("h-full rounded-full transition-all", full ? "bg-rose-500" : "bg-indigo-500")} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">
        {full ? "Full, waitlist open" : `${capacity - going} of ${capacity} spots left`}
      </p>
    </div>
  );
}
