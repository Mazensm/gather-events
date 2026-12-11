import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="text-6xl font-extrabold text-indigo-600">404</p>
      <h1 className="mt-3 text-2xl font-bold">We couldn&apos;t find that</h1>
      <Link href="/" className="mt-6 inline-block font-semibold text-indigo-600">Back to events</Link>
    </div>
  );
}
