import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionContext } from "@/lib/auth/session";
import { AdminClient } from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage() {
  const { actor } = await getSessionContext();
  if (!actor || !actor.isSuperAdmin) {
    redirect("/login?role=platform_admin&next=/admin");
  }
  let dbConnected = false;
  let tenants: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    properties: Array<{ id: string; name: string; slug: string; status: string; email: string | null }>;
  }> = [];
  let plans: Array<{
    id: string;
    code: string;
    name: string;
    monthlyPriceMinor: number;
    maxRooms: number;
    maxProperties: number;
  }> = [];
  let auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const [dbTenants, dbPlans, dbLogs] = await Promise.all([
        prisma.tenant.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            properties: { select: { id: true, name: true, slug: true, status: true, email: true } },
          },
        }),
        prisma.subscriptionPlan.findMany({ orderBy: { monthlyPriceMinor: "asc" } }),
        prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
      ]);
      dbConnected = true;
      tenants = dbTenants.map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
      }));
      plans = dbPlans;
      auditLogs = dbLogs.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      }));
    } catch {
      dbConnected = false;
    }
  }

  return (
    <AdminClient
      initialTenants={tenants}
      plans={plans}
      auditLogs={auditLogs}
      dbConnected={dbConnected}
    />
  );
}
