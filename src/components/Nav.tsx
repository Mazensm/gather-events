import Link from "next/link";
import { logout } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";

export async function Nav() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/70 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-zinc-900">
          <span className="grid size-8 place-items-center rounded-xl bg-indigo-600 text-white">G</span>
          Gather
        </Link>
        <div className="flex flex-1 items-center gap-5 text-sm text-zinc-600">
          <Link href="/" className="hover:text-zinc-900">Events</Link>
          {user && <Link href="/tickets" className="hover:text-zinc-900">My tickets</Link>}
          {user && <Link href="/dashboard" className="hover:text-zinc-900">Organizing</Link>}
        </div>
        {user ? (
          <div className="flex items-center gap-3">
            <Link href="/events/new" className="rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
              New event
            </Link>
            <form action={logout}>
              <button className="text-sm text-zinc-500 hover:text-zinc-900" title={user.email}>
                Log out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm">
            <Link href="/login" className="text-zinc-600 hover:text-zinc-900">Log in</Link>
            <Link href="/signup" className="rounded-xl bg-zinc-900 px-3.5 py-2 font-semibold text-white hover:bg-zinc-700">
              Sign up
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
