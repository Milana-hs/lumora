import { query } from "./db";

export interface AnalyticsSummary {
  totalParticipants: number;
  totalRegistrations: number;
  paymentVerified: number;
  paymentPending: number;
  totalAttendanceMarked: number;
  registrationsByEvent: { event_name: string; department: string; count: number }[];
  registrationsByDepartment: { department: string; count: number }[];
  registrationsByDay: { day: string; count: number }[];
  attendanceRateByEvent: { event_name: string; registered: number; attended: number }[];
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const [participantsCount] = await query<{ count: number }>(
    "SELECT COUNT(*) AS count FROM participants"
  );
  const [registrationsCount] = await query<{ count: number }>(
    "SELECT COUNT(*) AS count FROM registrations"
  );
  const [verifiedCount] = await query<{ count: number }>(
    "SELECT COUNT(*) AS count FROM registrations WHERE status = 'confirmed'"
  );
  const [pendingCount] = await query<{ count: number }>(
    "SELECT COUNT(*) AS count FROM registrations WHERE status = 'pending'"
  );
  const [attendanceCount] = await query<{ count: number }>(
    "SELECT COUNT(*) AS count FROM attendance"
  );

  // Confirmed only — these previously counted every registration_events row regardless of
  // status, so a rejected/abandoned payment attempt inflated an event's count here even though
  // it's excluded everywhere else (the Participants list, capacity enforcement). That mismatch
  // is exactly what showed up as "different numbers" between this page and the real headcount.
  const registrationsByEvent = await query<{ event_name: string; department: string; count: number }>(
    `SELECT e.name AS event_name, e.department AS department, COUNT(*) AS count
     FROM registration_events re
     JOIN events e ON e.id = re.event_id
     JOIN registrations r ON r.id = re.registration_id
     WHERE r.status = 'confirmed'
     GROUP BY e.id, e.name, e.department
     ORDER BY count DESC
     LIMIT 15`
  );

  const registrationsByDepartment = await query<{ department: string; count: number }>(
    `SELECT e.department AS department, COUNT(*) AS count
     FROM registration_events re
     JOIN events e ON e.id = re.event_id
     JOIN registrations r ON r.id = re.registration_id
     WHERE r.status = 'confirmed'
     GROUP BY e.department
     ORDER BY count DESC`
  );

  const registrationsByDay = await query<{ day: string; count: number }>(
    `SELECT DATE(created_at) AS day, COUNT(*) AS count
     FROM registrations
     GROUP BY DATE(created_at)
     ORDER BY day ASC`
  );

  const attendanceRateByEvent = await query<{ event_name: string; registered: number; attended: number }>(
    `SELECT e.name AS event_name,
            COUNT(DISTINCT re.id) AS registered,
            COUNT(DISTINCT a.id) AS attended
     FROM registration_events re
     JOIN events e ON e.id = re.event_id
     JOIN registrations r ON r.id = re.registration_id AND r.status = 'confirmed'
     LEFT JOIN attendance a ON a.registration_event_id = re.id
     GROUP BY e.id, e.name
     ORDER BY registered DESC
     LIMIT 15`
  );

  return {
    totalParticipants: participantsCount?.count ?? 0,
    totalRegistrations: registrationsCount?.count ?? 0,
    paymentVerified: verifiedCount?.count ?? 0,
    paymentPending: pendingCount?.count ?? 0,
    totalAttendanceMarked: attendanceCount?.count ?? 0,
    registrationsByEvent,
    registrationsByDepartment,
    registrationsByDay,
    attendanceRateByEvent,
  };
}
