import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getCurrentAdminUser, getSetupDiagnostics } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const [diagnostics, session] = await Promise.all([
    getSetupDiagnostics(),
    getCurrentAdminUser(),
  ]);

  if (session?.isAdmin) {
    redirect("/admin");
  }

  return <AdminLoginForm diagnostics={diagnostics} />;
}
