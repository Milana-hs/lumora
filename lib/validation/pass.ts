import { z } from "zod";
import { boolFromFormString, emailSchema, phoneSchema } from "./shared";

export const passTierSchema = z.enum(["loyola_student", "other_student", "open", "group_leader"]);
export const idProofTypeSchema = z.enum(["aadhar", "pan", "driving_license"]);

export const familyMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  mobile_number: phoneSchema,
  relation: z.string().trim().min(1).max(50),
});

export const groupMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  mobile_number: phoneSchema,
});

// One schema for all four submittable tiers (family_member/group_member rows are created
// server-side alongside a loyola_student/group_leader submission, never submitted directly) —
// required-field differences between tiers are enforced in the route handler where the tier is known.
export const passRegistrationSchema = z.object({
  tier: passTierSchema,
  full_name: z.string().trim().min(2).max(150),
  mobile_number: phoneSchema,
  email: z.union([emailSchema, z.literal("")]).optional(),
  college_name: z.string().trim().max(255).optional(),
  register_number: z.string().trim().max(50).optional(),
  id_proof_type: idProofTypeSchema.optional(),
  id_proof_number: z.string().trim().max(50).optional(),
  family_members: z.array(familyMemberSchema).max(3).optional(),
  // Leader counts as one of the group, so this caps a group at 150 people total.
  group_members: z.array(groupMemberSchema).max(149).optional(),
  agree_terms: boolFromFormString.refine((v) => v === true, "You must agree to the terms"),
});

export type PassRegistrationInput = z.infer<typeof passRegistrationSchema>;
export type FamilyMemberInput = z.infer<typeof familyMemberSchema>;
export type GroupMemberInput = z.infer<typeof groupMemberSchema>;
