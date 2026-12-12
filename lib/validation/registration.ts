import { z } from "zod";
import { boolFromFormString, optionalEmailSchema, phoneSchema } from "./shared";

// Every team member is a real person we can generate a ticket for, so they get the same fields
// as the registering leader — not just a name. Email is optional: a team's members often share a
// single contact number/email or have none of their own, and a mobile number alone is enough to
// register and to look up a ticket later.
export const teamMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  college_name: z.string().trim().min(2).max(255),
  college_email: optionalEmailSchema,
  mobile_number: phoneSchema,
});

// Not strictly a UUID: at least one event (Anomalistic-Psychology) intentionally uses a
// human-readable id to match a pre-printed QR code's shortened URL, not a generated UUID.
export const eventSelectionSchema = z.object({
  event_id: z.string().trim().min(1).max(36),
  team_name: z.string().trim().min(1).max(150).optional(),
  team_members: z.array(teamMemberSchema).max(30).optional(),
  instrument_type: z.string().trim().min(1).max(100).optional(),
});

// Kept deliberately minimal: name, college, and mobile are the only details needed to identify a
// registrant, enforce team_limit_per_college, and generate their ticket — email is optional.
// Payment is handled entirely by the Easebuzz redirect, so there's no transaction ID, screenshot,
// or ID card to collect here.
//
// Team members are intentionally allowed to share an email/mobile with each other or with the
// leader (a band or team without individual contact details, or one shared department line) —
// identity for ticket purposes is resolved by name + contact in application logic, not enforced
// as globally unique here. Registering the same person again under the same mobile number, any
// number of times, is expected and should always resolve back to their existing record rather
// than being rejected.
export const registrationSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  college_name: z.string().trim().min(2).max(255),
  college_email: optionalEmailSchema,
  mobile_number: phoneSchema,
  agree_terms: boolFromFormString.refine((v) => v === true, "You must agree to the terms"),
  events: z.array(eventSelectionSchema).min(1, "Select at least one event"),
});

export type TeamMemberInput = z.infer<typeof teamMemberSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;

// General Registration: one flat fee, any number of academic talks/panels, no team structure.
export const generalRegistrationSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  college_name: z.string().trim().min(2).max(255),
  college_email: optionalEmailSchema,
  mobile_number: phoneSchema,
  attendee_type: z.enum(["student", "professional"]),
  profession: z.string().trim().max(150).optional(),
  organisation: z.string().trim().max(150).optional(),
  agree_terms: boolFromFormString.refine((v) => v === true, "You must agree to the terms"),
  event_ids: z.array(z.string().trim().min(1).max(36)).min(1, "Select at least one talk or panel"),
});

export type GeneralRegistrationInput = z.infer<typeof generalRegistrationSchema>;
