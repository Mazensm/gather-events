"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/app/actions";
import { Button, Card, Input } from "./ui";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : signup, undefined);
  const fe = state?.fieldErrors;

  return (
    <Card className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-1 text-sm text-zinc-500">
        {mode === "login" ? "Log in to RSVP and manage your events." : "Takes ten seconds. No credit card, no spam."}
      </p>
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        {mode === "signup" && <Input label="Name" name="name" autoComplete="name" required error={fe?.name} />}
        <Input label="Email" name="email" type="email" autoComplete="email" required error={fe?.email} />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          error={fe?.password}
        />
        {state?.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
        <Button className="w-full" disabled={pending}>
          {pending ? "One sec…" : mode === "login" ? "Log in" : "Sign up"}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-zinc-500">
        {mode === "login" ? (
          <>New here? <Link className="font-semibold text-indigo-600" href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></>
        ) : (
          <>Already have an account? <Link className="font-semibold text-indigo-600" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link></>
        )}
      </p>
    </Card>
  );
}
