import { z } from "zod";
import { emailSchema, phoneSchema } from "./shared";

export const sponsorSchema = z.object({
  company_name: z.string().trim().min(2).max(255),
  contact_person: z.string().trim().min(2).max(150),
  email: emailSchema,
  phone: phoneSchema,
  sponsorship_type: z.string().trim().min(1).max(100),
  message: z.string().trim().max(2000).optional(),
});

export type SponsorInput = z.infer<typeof sponsorSchema>;
