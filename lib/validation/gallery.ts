import { z } from "zod";

export const gallerySubmitSchema = z.object({
  submitter_name: z.string().trim().max(150).optional(),
  alt_text: z.string().trim().min(1).max(255),
});

export const galleryStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

export type GallerySubmitInput = z.infer<typeof gallerySubmitSchema>;
