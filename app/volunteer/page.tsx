import { getVolunteerSession } from "@/lib/auth/session";
import VolunteerLogin from "@/components/volunteer/VolunteerLogin";
import VolunteerDashboard from "@/components/volunteer/VolunteerDashboard";

export default async function VolunteerPage() {
  const volunteer = await getVolunteerSession();

  if (!volunteer) return <VolunteerLogin />;
  return <VolunteerDashboard volunteerName={volunteer.name} />;
}
