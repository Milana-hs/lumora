import { query } from "./db";
import type {
  AttendanceRow,
  EventRow,
  ParticipantRow,
  PassRegistrationRow,
  RegistrationEventRow,
  RegistrationRow,
  RegistrationTrack,
  VolunteerRow,
} from "../types/db";

function groupBy<T, K extends string>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const bucket = map.get(key);
    if (bucket) bucket.push(item);
    else map.set(key, [item]);
  }
  return map;
}

// Shared SELECT fragments + row mappers for the event/participant/registration_event
// triple, which gets joined in from several different queries below.

const EVENT_SELECT_COLUMNS = `
  e.id AS e_id, e.department AS e_department, e.name AS e_name,
  e.description AS e_description, e.rules AS e_rules,
  e.event_date AS e_event_date, e.event_day AS e_event_day,
  e.duration AS e_duration, e.venue AS e_venue, e.image_path AS e_image_path,
  e.budget_estimate AS e_budget_estimate, e.prizes AS e_prizes,
  e.event_type AS e_event_type, e.registration_track AS e_registration_track, e.is_team_event AS e_is_team_event,
  e.min_team_size AS e_min_team_size, e.max_team_size AS e_max_team_size,
  e.team_limit_per_college AS e_team_limit_per_college, e.capacity AS e_capacity,
  e.is_registrable AS e_is_registrable, e.is_featured AS e_is_featured,
  e.registration_fee AS e_registration_fee, e.fee_type AS e_fee_type,
  e.contact_name AS e_contact_name, e.contact_phone AS e_contact_phone,
  e.contact_email AS e_contact_email,
  e.created_at AS e_created_at, e.updated_at AS e_updated_at
`;

const PARTICIPANT_SELECT_COLUMNS = `
  p.id AS p_id, p.full_name AS p_full_name, p.college_name AS p_college_name,
  p.college_email AS p_college_email, p.mobile_number AS p_mobile_number,
  p.attendee_type AS p_attendee_type, p.profession AS p_profession, p.organisation AS p_organisation,
  p.created_at AS p_created_at
`;

const REGISTRATION_EVENT_SELECT_COLUMNS = `
  re.id AS re_id, re.registration_id AS re_registration_id, re.event_id AS re_event_id,
  re.team_name AS re_team_name,
  re.instrument_type AS re_instrument_type, re.created_at AS re_created_at
`;

function mapEventRow(r: Record<string, unknown>): EventRow {
  return {
    id: r.e_id as string,
    department: r.e_department as string,
    name: r.e_name as string,
    description: r.e_description as string | null,
    rules: r.e_rules as string | null,
    event_date: r.e_event_date as string | null,
    event_day: r.e_event_day as string | null,
    duration: r.e_duration as string | null,
    venue: r.e_venue as string | null,
    image_path: r.e_image_path as string | null,
    budget_estimate: r.e_budget_estimate as string | null,
    prizes: r.e_prizes as string | null,
    event_type: r.e_event_type as EventRow["event_type"],
    registration_track: r.e_registration_track as EventRow["registration_track"],
    is_team_event: r.e_is_team_event as 0 | 1,
    min_team_size: r.e_min_team_size as number | null,
    max_team_size: r.e_max_team_size as number | null,
    team_limit_per_college: r.e_team_limit_per_college as number | null,
    capacity: r.e_capacity as number | null,
    is_registrable: r.e_is_registrable as 0 | 1,
    is_featured: r.e_is_featured as 0 | 1,
    registration_fee: r.e_registration_fee as number | null,
    fee_type: r.e_fee_type as EventRow["fee_type"],
    contact_name: r.e_contact_name as string | null,
    contact_phone: r.e_contact_phone as string | null,
    contact_email: r.e_contact_email as string | null,
    created_at: r.e_created_at as string,
    updated_at: r.e_updated_at as string,
  };
}

function mapParticipantRow(r: Record<string, unknown>): ParticipantRow {
  return {
    id: r.p_id as string,
    full_name: r.p_full_name as string,
    college_name: r.p_college_name as string,
    college_email: r.p_college_email as string | null,
    mobile_number: r.p_mobile_number as string,
    attendee_type: r.p_attendee_type as ParticipantRow["attendee_type"],
    profession: r.p_profession as string | null,
    organisation: r.p_organisation as string | null,
    created_at: r.p_created_at as string,
  };
}

function mapRegistrationEventRow(r: Record<string, unknown>): RegistrationEventRow {
  return {
    id: r.re_id as string,
    registration_id: r.re_registration_id as string,
    event_id: r.re_event_id as string,
    team_name: r.re_team_name as string | null,
    instrument_type: r.re_instrument_type as string | null,
    created_at: r.re_created_at as string,
  };
}

export interface RegistrationEventMember {
  participant: ParticipantRow;
  is_leader: boolean;
}

export interface RegistrationEventWithEvent {
  registration_event: RegistrationEventRow;
  event: EventRow;
  /** Every person on this event's team (leader included), each a real participant of their own. */
  members: RegistrationEventMember[];
}

export interface RegistrationWithDetails {
  registration: RegistrationRow;
  participant: ParticipantRow;
  events: RegistrationEventWithEvent[];
}

/** Leader + team members for a batch of registration_events, grouped by registration_event_id. */
async function fetchMembers(
  registrationEventIds: string[]
): Promise<Map<string, RegistrationEventMember[]>> {
  if (registrationEventIds.length === 0) return new Map();

  const placeholders = registrationEventIds.map(() => "?").join(",");
  const rows = await query<Record<string, unknown>>(
    `SELECT rem.registration_event_id AS rem_registration_event_id, rem.is_leader AS rem_is_leader,
            ${PARTICIPANT_SELECT_COLUMNS}
     FROM registration_event_members rem
     JOIN participants p ON p.id = rem.participant_id
     WHERE rem.registration_event_id IN (${placeholders})
     ORDER BY rem.is_leader DESC, p.full_name ASC`,
    registrationEventIds
  );

  const combined = rows.map((r) => ({
    registrationEventId: r.rem_registration_event_id as string,
    member: { participant: mapParticipantRow(r), is_leader: Boolean(r.rem_is_leader) },
  }));

  const grouped = groupBy(combined, (item) => item.registrationEventId);
  const result = new Map<string, RegistrationEventMember[]>();
  for (const [id, items] of grouped) result.set(id, items.map((i) => i.member));
  return result;
}

async function attachEvents(
  registrations: RegistrationRow[]
): Promise<Map<string, RegistrationEventWithEvent[]>> {
  if (registrations.length === 0) return new Map();

  const ids = registrations.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(",");
  const rows = await query<Record<string, unknown>>(
    `SELECT ${REGISTRATION_EVENT_SELECT_COLUMNS}, ${EVENT_SELECT_COLUMNS}
     FROM registration_events re
     JOIN events e ON e.id = re.event_id
     WHERE re.registration_id IN (${placeholders})`,
    ids
  );

  const registrationEvents = rows.map((r) => ({
    registration_event: mapRegistrationEventRow(r),
    event: mapEventRow(r),
  }));

  const membersByEventId = await fetchMembers(registrationEvents.map((re) => re.registration_event.id));

  const combined = registrationEvents.map((re) => ({
    ...re,
    members: membersByEventId.get(re.registration_event.id) ?? [],
  }));

  return groupBy(combined, (item) => item.registration_event.registration_id);
}

/**
 * Every non-rejected registration for the admin Participants list and its CSV export. Rejected
 * registrations are excluded — they're abandoned/failed payment attempts (a timeout, a back-button,
 * a reopened stale tab), not real registrations, and showing every one of them made the same
 * person's name and details appear repeatedly for what was really one successful signup.
 */
export async function listAllRegistrations(): Promise<RegistrationWithDetails[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT r.id, r.participant_id, r.transaction_id, r.amount, r.gateway,
            r.gateway_payment_id, r.payment_mode, r.agree_terms,
            r.status, r.verified_at, r.created_at,
            ${PARTICIPANT_SELECT_COLUMNS}
     FROM registrations r
     JOIN participants p ON p.id = r.participant_id
     WHERE r.status != 'rejected'
     ORDER BY r.created_at DESC`
  );

  const registrations: RegistrationRow[] = rows.map((r) => ({
    id: r.id as string,
    participant_id: r.participant_id as string,
    transaction_id: r.transaction_id as string,
    amount: r.amount as number | null,
    gateway: r.gateway as string,
    gateway_payment_id: r.gateway_payment_id as string | null,
    payment_mode: r.payment_mode as string | null,
    agree_terms: r.agree_terms as 0 | 1,
    status: r.status as RegistrationRow["status"],
    verified_at: r.verified_at as string | null,
    created_at: r.created_at as string,
  }));

  const eventsByRegistration = await attachEvents(registrations);

  return rows.map((r) => {
    const registration = registrations.find((reg) => reg.id === r.id)!;
    return {
      registration,
      participant: mapParticipantRow(r),
      events: eventsByRegistration.get(registration.id) ?? [],
    };
  });
}

/**
 * Mobile numbers get typed with inconsistent formatting across different forms and sessions —
 * "+91 85906 27928" vs "8590627928" vs "08137093190" are all the same real number. Comparing the
 * last 10 digits (stripped of +, spaces, dashes, and any leading 0/91) is what makes two
 * differently-formatted numbers match as the same person instead of silently creating a second
 * participant row for them.
 */
const NORMALIZED_MOBILE_SQL = (column: string) =>
  `RIGHT(REPLACE(REPLACE(REPLACE(${column}, '+', ''), ' ', ''), '-', ''), 10)`;

/**
 * Finds an EXISTING participant to reuse when the same person registers again — deliberately
 * matched by name + contact, not contact alone. Two different real people are explicitly allowed
 * to share a mobile number or email (a team without individual phones, a shared department line),
 * so contact info alone can no longer be treated as a unique identity: matching also requires the
 * name to agree, so registering the same person again (any number of times) correctly reuses their
 * one record, while a different person sharing their contact info still gets their own.
 */
export async function findParticipantByNameAndContact(
  fullName: string,
  email: string | undefined,
  mobile: string
): Promise<ParticipantRow | null> {
  const emailParam = email?.trim() || null;
  const rows = await query<ParticipantRow>(
    `SELECT * FROM participants
     WHERE LOWER(TRIM(full_name)) = LOWER(TRIM(?))
       AND (
         ${NORMALIZED_MOBILE_SQL("mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
         OR (? IS NOT NULL AND LOWER(TRIM(college_email)) = LOWER(TRIM(?)))
       )
     LIMIT 1`,
    [fullName, mobile, emailParam, emailParam]
  );
  return rows[0] ?? null;
}

/**
 * Ticket lookup by mobile/email. Since contact info is no longer unique to one person, this can
 * legitimately return more than one distinct participant (e.g. two teammates sharing a phone) —
 * the caller must never show these names/details to the searcher (that would leak another
 * participant's identity to whoever knows the shared number); instead ask for their email and
 * disambiguate with getParticipantByMobileAndEmail below. Results are ordered so a participant who
 * actually has a confirmed registration surfaces first, relevant only for counting matches.
 */
export async function getParticipantsByQuery(searchTerm: string): Promise<ParticipantRow[]> {
  return query<ParticipantRow & { has_confirmed: number }>(
    `SELECT p.*,
       EXISTS(
         SELECT 1 FROM registration_event_members rem
         JOIN registration_events re ON re.id = rem.registration_event_id
         JOIN registrations r ON r.id = re.registration_id
         WHERE rem.participant_id = p.id AND r.status = 'confirmed'
       ) AS has_confirmed
     FROM participants p
     WHERE LOWER(TRIM(p.college_email)) = LOWER(TRIM(?))
        OR ${NORMALIZED_MOBILE_SQL("p.mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
     ORDER BY has_confirmed DESC, p.full_name ASC`,
    [searchTerm, searchTerm]
  );
}

/**
 * Disambiguates between multiple participants sharing a mobile number: requires the mobile AND
 * the email to both match one specific participant. Used only after getParticipantsByQuery finds
 * more than one candidate — the searcher proves which of them they are by also knowing that
 * person's email, without ever being shown who the other matches were.
 */
export async function getParticipantByMobileAndEmail(mobile: string, email: string): Promise<ParticipantRow | null> {
  // A name typo across two submissions (e.g. "Priya Ajith" vs "Priya Ajit") can still leave two
  // rows sharing the exact same mobile AND email — matching neither disambiguates them alone, so
  // prefer whichever one actually has a confirmed registration rather than an arbitrary pick.
  const rows = await query<ParticipantRow & { has_confirmed: number }>(
    `SELECT p.*,
       EXISTS(
         SELECT 1 FROM registration_event_members rem
         JOIN registration_events re ON re.id = rem.registration_event_id
         JOIN registrations r ON r.id = re.registration_id
         WHERE rem.participant_id = p.id AND r.status = 'confirmed'
       ) AS has_confirmed
     FROM participants p
     WHERE ${NORMALIZED_MOBILE_SQL("p.mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
       AND LOWER(TRIM(p.college_email)) = LOWER(TRIM(?))
     ORDER BY has_confirmed DESC
     LIMIT 1`,
    [mobile, email]
  );
  return rows[0] ?? null;
}

/**
 * Live Show Pass tickets are a completely separate flow from event registration (a different
 * table, no team structure), but a pass holder deserves the same "search your own mobile, get
 * your ticket" experience — this is what the ticket page falls back to when a search doesn't
 * match anyone in participants. Same normalized-mobile matching and same multi-match handling.
 */
export async function getPassRegistrationsByQuery(searchTerm: string): Promise<PassRegistrationRow[]> {
  return query<PassRegistrationRow>(
    `SELECT * FROM pass_registrations
     WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
        OR ${NORMALIZED_MOBILE_SQL("mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
     ORDER BY (status = 'confirmed') DESC, full_name ASC`,
    [searchTerm, searchTerm]
  );
}

export async function getPassRegistrationByMobileAndEmail(mobile: string, email: string): Promise<PassRegistrationRow | null> {
  const rows = await query<PassRegistrationRow>(
    `SELECT * FROM pass_registrations
     WHERE ${NORMALIZED_MOBILE_SQL("mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
       AND LOWER(TRIM(email)) = LOWER(TRIM(?))
     ORDER BY (status = 'confirmed') DESC
     LIMIT 1`,
    [mobile, email]
  );
  return rows[0] ?? null;
}

/**
 * Disambiguates pass holders sharing a mobile number by full name instead of email — unlike event
 * registration, the pass form never requires an email (most family/group members skip it, so it's
 * usually NULL), while full_name is always collected. This is the only reliable identity check left
 * for a pass holder in that situation.
 */
export async function getPassRegistrationByMobileAndName(mobile: string, fullName: string): Promise<PassRegistrationRow | null> {
  const rows = await query<PassRegistrationRow>(
    `SELECT * FROM pass_registrations
     WHERE ${NORMALIZED_MOBILE_SQL("mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
       AND LOWER(TRIM(full_name)) = LOWER(TRIM(?))
     ORDER BY (status = 'confirmed') DESC
     LIMIT 1`,
    [mobile, fullName]
  );
  return rows[0] ?? null;
}

/**
 * Every confirmed event a participant is part of — as the leader who paid, or as any team member —
 * for showing the full list on their one generated ticket. Matched via registration_event_members
 * rather than registrations.participant_id alone, since a team member's own registration_events
 * live under the leader's registration, not their own.
 *
 * DISTINCT on the event id: someone who resubmitted the same event's registration form multiple
 * times (a failed payment retried, a double-click) can have several confirmed registration_events
 * for the same event — the ticket should still list that event once, not once per attempt.
 */
export async function getAllConfirmedEventsForParticipant(participantId: string): Promise<EventRow[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT DISTINCT ${EVENT_SELECT_COLUMNS}
     FROM registration_event_members rem
     JOIN registration_events re ON re.id = rem.registration_event_id
     JOIN registrations r ON r.id = re.registration_id
     JOIN events e ON e.id = re.event_id
     WHERE rem.participant_id = ? AND r.status = 'confirmed'
     ORDER BY e.name ASC`,
    [participantId]
  );
  return rows.map(mapEventRow);
}

/**
 * Whether this exact person (matched by name + contact, same rule as resolveParticipant) already
 * has a CONFIRMED registration for this event, as leader or team member. Checked before accepting
 * a new submission for the same event — without this, a payment that appeared to fail (a timeout,
 * a back-button retry, an abandoned tab reopened) would create a whole new registration and could
 * charge the same person again for something they're already confirmed on, rather than telling
 * them they're already registered.
 */
export async function hasConfirmedRegistrationForEvent(
  fullName: string,
  email: string | undefined,
  mobile: string,
  eventId: string
): Promise<boolean> {
  const emailParam = email?.trim() || null;
  const rows = await query<{ id: string }>(
    `SELECT rem.id
     FROM registration_event_members rem
     JOIN participants p ON p.id = rem.participant_id
     JOIN registration_events re ON re.id = rem.registration_event_id
     JOIN registrations r ON r.id = re.registration_id
     WHERE re.event_id = ?
       AND r.status = 'confirmed'
       AND LOWER(TRIM(p.full_name)) = LOWER(TRIM(?))
       AND (
         ${NORMALIZED_MOBILE_SQL("p.mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
         OR (? IS NOT NULL AND LOWER(TRIM(p.college_email)) = LOWER(TRIM(?)))
       )
     LIMIT 1`,
    [eventId, fullName, mobile, emailParam, emailParam]
  );
  return rows.length > 0;
}

/**
 * Whether this person already has a CONFIRMED registration on a given track (e.g. 'general').
 * General Registration is a single flat fee covering any number of talks/panels — unlike the
 * per-event check above, this is track-wide, since a repeat submission after a payment that
 * appeared to fail would otherwise charge the flat fee a second time for someone already covered.
 */
export async function hasConfirmedRegistrationOnTrack(
  fullName: string,
  email: string | undefined,
  mobile: string,
  track: RegistrationTrack
): Promise<boolean> {
  const emailParam = email?.trim() || null;
  const rows = await query<{ id: string }>(
    `SELECT r.id
     FROM registrations r
     JOIN participants p ON p.id = r.participant_id
     JOIN registration_events re ON re.registration_id = r.id
     JOIN events e ON e.id = re.event_id
     WHERE e.registration_track = ?
       AND r.status = 'confirmed'
       AND LOWER(TRIM(p.full_name)) = LOWER(TRIM(?))
       AND (
         ${NORMALIZED_MOBILE_SQL("p.mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
         OR (? IS NOT NULL AND LOWER(TRIM(p.college_email)) = LOWER(TRIM(?)))
       )
     LIMIT 1`,
    [track, fullName, mobile, emailParam, emailParam]
  );
  return rows.length > 0;
}

/** Count of event registrations a participant is confirmed on — as leader (who paid) or as a team
 *  member — used to gate ticket generation. Checking membership rather than just
 *  registrations.participant_id is what lets a team member generate their own ticket, not just
 *  the leader who paid. */
export async function countConfirmedRegistrationsForParticipant(participantId: string): Promise<number> {
  const rows = await query<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM registration_event_members rem
     JOIN registration_events re ON re.id = rem.registration_event_id
     JOIN registrations r ON r.id = re.registration_id
     WHERE rem.participant_id = ? AND r.status = 'confirmed'`,
    [participantId]
  );
  return rows[0]?.count ?? 0;
}

/** Active (confirmed, or recently-created pending) registrations against a capacity-limited event,
 *  used to enforce per-event registration caps (e.g. Colours of Emotion's 20-participant limit).
 *  Pending registrations older than 20 minutes are treated as abandoned checkouts and excluded,
 *  so a stalled payment doesn't permanently burn a seat. */
/**
 * Competition/Workshop registration and General Registration are mutually exclusive per person —
 * someone who already paid for one shouldn't be able to submit the other. Checked against whoever
 * is doing the registering (the payer), not every team member they might have listed.
 *
 * Matched by name + contact, not contact alone: two different real people are explicitly allowed
 * to share a mobile number or email elsewhere in this app, so matching on contact info by itself
 * would wrongly attribute a stranger's competition registration to someone who merely shares their
 * phone number, blocking them from General Registration for a registration that isn't theirs.
 */
export async function hasActiveRegistrationOnTrack(
  fullName: string,
  email: string | undefined,
  mobile: string,
  track: RegistrationTrack
): Promise<boolean> {
  const emailParam = email?.trim() || null;
  const rows = await query<{ id: string }>(
    `SELECT r.id
     FROM registrations r
     JOIN participants p ON p.id = r.participant_id
     JOIN registration_events re ON re.registration_id = r.id
     JOIN events e ON e.id = re.event_id
     WHERE LOWER(TRIM(p.full_name)) = LOWER(TRIM(?))
       AND (
         ${NORMALIZED_MOBILE_SQL("p.mobile_number")} = ${NORMALIZED_MOBILE_SQL("?")}
         OR (? IS NOT NULL AND LOWER(TRIM(p.college_email)) = LOWER(TRIM(?)))
       )
       AND e.registration_track = ?
       AND (r.status = 'confirmed' OR (r.status = 'pending' AND r.created_at > (NOW() - INTERVAL 20 MINUTE)))
     LIMIT 1`,
    [fullName, mobile, emailParam, emailParam, track]
  );
  return rows.length > 0;
}

export async function countActiveRegistrationsForEvent(eventId: string): Promise<number> {
  const rows = await query<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM registration_events re
     JOIN registrations r ON r.id = re.registration_id
     WHERE re.event_id = ?
       AND (r.status = 'confirmed' OR (r.status = 'pending' AND r.created_at > (NOW() - INTERVAL 20 MINUTE)))`,
    [eventId]
  );
  return rows[0]?.count ?? 0;
}

export interface VolunteerParticipantRow {
  registration_event: RegistrationEventRow;
  event: EventRow;
  participant: ParticipantRow;
}

// Manual search still matches only the registering leader (registrations.participant_id) — a
// teammate's own mobile/email won't surface a match there even though they now have their own
// participant + ticket. But a QR *scan* (participantId lookup) must match through
// registration_event_members instead: since a team member's ticket QR carries their own
// participant id, not the leader's, matching only registrations.participant_id made scanning any
// non-leader teammate's ticket wrongly report "no pending events" even though they were legitimately
// confirmed. registration_event_members includes the leader too (inserted alongside teammates at
// registration time), so this one query path correctly covers both cases.
export async function listVerifiedUnattendedRegistrationEvents(
  options: { searchTerm?: string; participantId?: string } = {}
): Promise<VolunteerParticipantRow[]> {
  if (options.participantId) {
    const rows = await query<Record<string, unknown>>(
      `SELECT DISTINCT ${REGISTRATION_EVENT_SELECT_COLUMNS}, ${EVENT_SELECT_COLUMNS}, ${PARTICIPANT_SELECT_COLUMNS}
       FROM registration_event_members rem
       JOIN registration_events re ON re.id = rem.registration_event_id
       JOIN registrations r ON r.id = re.registration_id
       JOIN participants p ON p.id = rem.participant_id
       JOIN events e ON e.id = re.event_id
       WHERE rem.participant_id = ?
         AND r.status = 'confirmed'
         AND NOT EXISTS (SELECT 1 FROM attendance att WHERE att.registration_event_id = re.id)
       ORDER BY p.full_name ASC
       LIMIT 200`,
      [options.participantId]
    );
    return rows.map((r) => ({
      registration_event: mapRegistrationEventRow(r),
      event: mapEventRow(r),
      participant: mapParticipantRow(r),
    }));
  }

  const whereClauses = [
    "r.status = 'confirmed'",
    "NOT EXISTS (SELECT 1 FROM attendance att WHERE att.registration_event_id = re.id)",
  ];
  const params: unknown[] = [];

  if (options.searchTerm) {
    whereClauses.push(
      "(p.full_name LIKE ? OR p.college_email LIKE ? OR p.mobile_number LIKE ? OR e.name LIKE ?)"
    );
    const like = `%${options.searchTerm}%`;
    params.push(like, like, like, like);
  }

  const rows = await query<Record<string, unknown>>(
    `SELECT ${REGISTRATION_EVENT_SELECT_COLUMNS}, ${EVENT_SELECT_COLUMNS}, ${PARTICIPANT_SELECT_COLUMNS}
     FROM registration_events re
     JOIN registrations r ON r.id = re.registration_id
     JOIN participants p ON p.id = r.participant_id
     JOIN events e ON e.id = re.event_id
     WHERE ${whereClauses.join(" AND ")}
     ORDER BY p.full_name ASC
     LIMIT 200`,
    params
  );

  return rows.map((r) => ({
    registration_event: mapRegistrationEventRow(r),
    event: mapEventRow(r),
    participant: mapParticipantRow(r),
  }));
}

export interface AttendanceWithDetails {
  attendance: AttendanceRow;
  volunteer: VolunteerRow;
  registration_event: RegistrationEventRow;
  event: EventRow;
  participant: ParticipantRow;
}

export async function listAllAttendance(): Promise<AttendanceWithDetails[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT a.id AS a_id, a.registration_event_id, a.volunteer_id, a.marked_via, a.marked_at,
            v.id AS v_id, v.name AS v_name, v.password_hash AS v_password_hash,
            v.is_active AS v_is_active, v.created_at AS v_created_at,
            ${REGISTRATION_EVENT_SELECT_COLUMNS}, ${EVENT_SELECT_COLUMNS}, ${PARTICIPANT_SELECT_COLUMNS}
     FROM attendance a
     JOIN volunteers v ON v.id = a.volunteer_id
     JOIN registration_events re ON re.id = a.registration_event_id
     JOIN events e ON e.id = re.event_id
     JOIN registrations r ON r.id = re.registration_id
     JOIN participants p ON p.id = r.participant_id
     ORDER BY a.marked_at DESC`
  );

  return rows.map((r) => ({
    attendance: {
      id: r.a_id as string,
      registration_event_id: r.registration_event_id as string,
      volunteer_id: r.volunteer_id as string,
      marked_via: r.marked_via as AttendanceRow["marked_via"],
      marked_at: r.marked_at as string,
    },
    volunteer: {
      id: r.v_id as string,
      name: r.v_name as string,
      password_hash: r.v_password_hash as string,
      is_active: r.v_is_active as 0 | 1,
      created_at: r.v_created_at as string,
    },
    registration_event: mapRegistrationEventRow(r),
    event: mapEventRow(r),
    participant: mapParticipantRow(r),
  }));
}
