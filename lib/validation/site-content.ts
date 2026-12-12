import { z } from "zod";
import { emailSchema, phoneSchema } from "./shared";

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  display_order: z.coerce.number().int().default(0),
});
export type DepartmentInput = z.infer<typeof departmentSchema>;

export const venueSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional(),
  display_order: z.coerce.number().int().default(0),
});
export type VenueInput = z.infer<typeof venueSchema>;

export const coordinatorSchema = z.object({
  name: z.string().trim().min(2).max(150),
  role: z.string().trim().min(2).max(150),
  department: z.string().trim().max(150).optional(),
  phone: z.union([phoneSchema, z.literal("")]).optional(),
  email: z.union([emailSchema, z.literal("")]).optional(),
  display_order: z.coerce.number().int().default(0),
});
export type CoordinatorInput = z.infer<typeof coordinatorSchema>;

export const faqSchema = z.object({
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(1).max(4000),
  display_order: z.coerce.number().int().default(0),
});
export type FaqInput = z.infer<typeof faqSchema>;

export const announcementSchema = z.object({
  title: z.string().trim().min(1).max(255),
  body: z.string().trim().min(1).max(2000),
  is_active: z.boolean().default(true),
});
export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const sponsorShowcaseSchema = z.object({
  name: z.string().trim().min(2).max(255),
  tier: z.enum(["title", "gold", "silver", "partner"]).default("partner"),
  website_url: z.string().trim().max(500).optional(),
  display_order: z.coerce.number().int().default(0),
});
export type SponsorShowcaseInput = z.infer<typeof sponsorShowcaseSchema>;

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: emailSchema,
  message: z.string().trim().min(5).max(4000),
});
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
