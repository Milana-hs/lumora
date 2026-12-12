export type EventType =
  | "competition"
  | "workshop"
  | "stall"
  | "exhibition"
  | "panel"
  | "online"
  | "pass"
  | "talk";

/** Whether an event's registration_fee is charged once per team, or multiplied by team size. */
export type FeeType = "per_person" | "per_team";

/** competition: priced per-event, summed across selections. general: bundled into the flat General Registration fee. */
export type RegistrationTrack = "competition" | "general";

export interface EventRow {
  id: string;
  department: string;
  name: string;
  description: string | null;
  rules: string | null;
  event_date: string | null;
  event_day: string | null;
  duration: string | null;
  venue: string | null;
  image_path: string | null;
  budget_estimate: string | null;
  prizes: string | null;
  event_type: EventType;
  registration_track: RegistrationTrack;
  is_team_event: 0 | 1;
  min_team_size: number | null;
  max_team_size: number | null;
  team_limit_per_college: number | null;
  capacity: number | null;
  is_registrable: 0 | 1;
  is_featured: 0 | 1;
  registration_fee: number | null;
  fee_type: FeeType;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventSpeakerRow {
  id: string;
  event_id: string;
  name: string;
  bio: string | null;
  photo_path: string | null;
  display_order: number;
  created_at: string;
}

/** Only what's needed to identify a person and generate their ticket — see AGENTS.md registration notes. */
export type AttendeeType = "student" | "professional";

export interface ParticipantRow {
  id: string;
  full_name: string;
  college_name: string;
  college_email: string | null;
  mobile_number: string;
  attendee_type: AttendeeType | null;
  profession: string | null;
  organisation: string | null;
  created_at: string;
}

export type RegistrationStatus = "pending" | "confirmed" | "rejected";

export interface RegistrationRow {
  id: string;
  participant_id: string;
  transaction_id: string;
  amount: number | null;
  gateway: string;
  gateway_payment_id: string | null;
  payment_mode: string | null;
  agree_terms: 0 | 1;
  status: RegistrationStatus;
  verified_at: string | null;
  created_at: string;
}

export type PassTier =
  | "loyola_student"
  | "other_student"
  | "family_member"
  | "open"
  | "group_leader"
  | "group_member";
export type IdProofType = "aadhar" | "pan" | "driving_license";

export interface PassRegistrationRow {
  id: string;
  tier: PassTier;
  full_name: string;
  mobile_number: string;
  email: string | null;
  college_name: string | null;
  register_number: string | null;
  relation: string | null;
  student_pass_id: string | null;
  id_proof_type: IdProofType | null;
  id_proof_number: string | null;
  id_proof_image_path: string | null;
  amount: number;
  transaction_id: string | null;
  gateway: string;
  gateway_payment_id: string | null;
  payment_mode: string | null;
  status: RegistrationStatus;
  verified_at: string | null;
  created_at: string;
}

export interface RegistrationEventRow {
  id: string;
  registration_id: string;
  event_id: string;
  team_name: string | null;
  instrument_type: string | null;
  created_at: string;
}

/** Links one person (leader or team member — every one of them a real participant) to a
 *  specific event registration, so each can individually pull up their own ticket. */
export interface RegistrationEventMemberRow {
  id: string;
  registration_event_id: string;
  participant_id: string;
  is_leader: 0 | 1;
  created_at: string;
}

export type AttendanceMethod = "search" | "qr_scan";

export interface AttendanceRow {
  id: string;
  registration_event_id: string;
  volunteer_id: string;
  marked_via: AttendanceMethod;
  marked_at: string;
}

export interface SponsorRow {
  id: string;
  company_name: string;
  contact_person: string;
  email: string;
  phone: string;
  sponsorship_type: string;
  message: string | null;
  created_at: string;
}

export type GallerySubmissionStatus = "pending" | "approved" | "rejected";

export interface GallerySubmissionRow {
  id: string;
  submitter_name: string | null;
  image_path: string;
  alt_text: string;
  status: GallerySubmissionStatus;
  created_at: string;
  updated_at: string;
}

export interface VolunteerRow {
  id: string;
  name: string;
  password_hash: string;
  is_active: 0 | 1;
  created_at: string;
}

export interface AdminUserRow {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface DepartmentRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  display_order: number;
  created_at: string;
}

export interface VenueRow {
  id: string;
  name: string;
  description: string | null;
  image_path: string | null;
  display_order: number;
  created_at: string;
}

export interface CoordinatorRow {
  id: string;
  name: string;
  role: string;
  department: string | null;
  phone: string | null;
  email: string | null;
  photo_path: string | null;
  display_order: number;
  created_at: string;
}

export interface FaqRow {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  created_at: string;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  is_active: 0 | 1;
  created_at: string;
}

export type SponsorTier = "title" | "gold" | "silver" | "partner";

export interface SponsorShowcaseRow {
  id: string;
  name: string;
  tier: SponsorTier;
  logo_path: string | null;
  website_url: string | null;
  display_order: number;
  created_at: string;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}
