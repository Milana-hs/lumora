import { z } from "zod";

// Deliberately permissive regexes: this data is entered by students from many colleges/states,
// the goal is to catch garbage input, not to be a strict RFC validator.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;

export const emailSchema = z.string().trim().regex(EMAIL_RE, "Enter a valid email address");
export const phoneSchema = z.string().trim().regex(PHONE_RE, "Enter a valid phone number");

/** Email is optional everywhere a person registers — a mobile number alone is enough to register
 *  and to look up a ticket. Still validates the format when something is actually typed, and
 *  normalizes a blank/whitespace-only value to undefined so it isn't stored as an empty string. */
export const optionalEmailSchema = z
  .union([emailSchema, z.literal("")])
  .optional()
  .transform((v) => (v ? v : undefined));

/** Form checkboxes arrive as the strings "true"/"false"; coerce to boolean. */
export const boolFromFormString = z
  .union([z.literal("true"), z.literal("false"), z.boolean()])
  .transform((v) => v === true || v === "true");
