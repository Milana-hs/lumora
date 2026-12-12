import { z } from "zod";

export const volunteerLoginSchema = z.object({
  name: z.string().trim().min(1).max(150),
  password: z.string().min(1).max(255),
});

export const volunteerCreateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  password: z.string().min(4).max(255),
});

export const volunteerUpdateSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  password: z.string().min(4).max(255).optional(),
  is_active: z.boolean().optional(),
});

export type VolunteerLoginInput = z.infer<typeof volunteerLoginSchema>;
export type VolunteerCreateInput = z.infer<typeof volunteerCreateSchema>;
export type VolunteerUpdateInput = z.infer<typeof volunteerUpdateSchema>;
