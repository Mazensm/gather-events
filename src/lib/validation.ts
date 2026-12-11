import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Use at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase()),
  password: z.string().min(1, "Enter your password"),
});

export const CATEGORIES = ["social", "cultural", "academic", "sports", "career", "service"] as const;

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, "Title is too short").max(120),
    description: z.string().trim().max(4000).default(""),
    location: z.string().trim().min(2, "Add a location").max(200),
    category: z.enum(CATEGORIES),
    startsAt: z.coerce.date({ message: "Pick a start time" }),
    endsAt: z
      .union([z.literal(""), z.coerce.date()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    capacity: z.coerce.number().int().min(1, "At least 1 seat").max(10_000),
  })
  .refine((e) => e.startsAt.getTime() > Date.now(), {
    path: ["startsAt"],
    message: "Start time must be in the future",
  })
  .refine((e) => !e.endsAt || e.endsAt > e.startsAt, {
    path: ["endsAt"],
    message: "End time must be after the start",
  });

export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  message?: string;
  ok?: boolean;
} | undefined;

export function toFieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}
