import { redirect } from "next/navigation";
import { getAdminFromCookies } from "@/lib/auth";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAdminFromCookies();
  if (!admin) {
    redirect("/admin/login");
  }

  return <AdminDashboardClient adminUser={admin} />;
}
