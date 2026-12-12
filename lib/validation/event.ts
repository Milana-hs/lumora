import { z } from "zod";
import { emailSchema, phoneSchema } from "./shared";

export const eventTypeSchema = z.enum([
  "competition",
  "workshop",
  "stall",
  "exhibition",
  "panel",
  "online",
  "pass",
  "talk",
]);

export const feeTypeSchema = z.enum(["per_person", "per_team"]);

export const registrationTrackSchema = z.enum(["competition", "general"]);

export const eventCreateSchema = z.object({
  department: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(255),
  description: z.string().trim().max(4000).optional(),
  rules: z.string().trim().max(4000).optional(),
  event_date: z.string().trim().max(150).optional(),
  event_day: z.string().trim().max(20).optional(),
  duration: z.string().trim().max(100).optional(),
  venue: z.string().trim().max(255).optional(),
  image_path: z.string().trim().max(500).optional(),
  budget_estimate: z.string().trim().max(100).optional(),
  prizes: z.string().trim().max(2000).optional(),
  event_type: eventTypeSchema.default("competition"),
  registration_track: registrationTrackSchema.default("competition"),
  is_team_event: z.boolean().default(false),
  min_team_size: z.coerce.number().int().positive().optional(),
  max_team_size: z.coerce.number().int().positive().optional(),
  team_limit_per_college: z.coerce.number().int().positive().optional(),
  capacity: z.coerce.number().int().positive().optional(),
  is_registrable: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  registration_fee: z.coerce.number().int().nonnegative().optional(),
  fee_type: feeTypeSchema.default("per_team"),
  contact_name: z.string().trim().max(150).optional(),
  contact_phone: z.union([phoneSchema, z.literal("")]).optional(),
  contact_email: z.union([emailSchema, z.literal("")]).optional(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export type EventCreateInput = z.infer<typeof eventCreateSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;

export const speakerSchema = z.object({
  name: z.string().trim().min(1).max(150),
  bio: z.string().trim().max(2000).optional(),
  display_order: z.coerce.number().int().default(0),
});
export type SpeakerInput = z.infer<typeof speakerSchema>;
