import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import AdminDashboard from "@/components/admin/AdminDashboard";

export default async function AdminPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  return <AdminDashboard username={admin.username} />;
}
