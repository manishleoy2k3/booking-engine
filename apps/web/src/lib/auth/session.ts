import { prisma } from "@/lib/db";
import { createSupabaseServerClient } from "./supabase";
import type { AuthenticatedActor, MembershipRecord } from "./rbac";

export interface SessionContext {
  actor: AuthenticatedActor | null;
  memberships: MembershipRecord[];
}

export async function getSessionContext(): Promise<SessionContext> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { actor: null, memberships: [] };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { actor: null, memberships: [] };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      tenantMemberships: {
        include: {
          role: {
            include: {
              permissions: {
                include: { permission: true },
              },
            },
          },
        },
      },
    },
  });

  if (!dbUser) {
    return { actor: null, memberships: [] };
  }

  const memberships: MembershipRecord[] = dbUser.tenantMemberships.map((m) => ({
    tenantId: m.tenantId,
    status: m.status,
    permissions: m.role.permissions.map((rp) => rp.permission.code),
  }));

  return {
    actor: {
      userId: dbUser.id,
      email: dbUser.email,
      isSuperAdmin: dbUser.isSuperAdmin,
    },
    memberships,
  };
}
