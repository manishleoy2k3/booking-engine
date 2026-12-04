import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { createSupabaseServerClient } from "./supabase";
import type { AuthenticatedActor, MembershipRecord } from "./rbac";
import { isSessionRevoked } from "./password-store";

export const SESSION_COOKIE_NAME = "hf_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  email: string;
  isSuperAdmin: boolean;
  propertySlug?: string;
  tenantId?: string;
  iat: number;
  exp: number;
}

export interface SessionContext {
  actor: (AuthenticatedActor & { propertySlug?: string }) | null;
  memberships: MembershipRecord[];
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "dev-only-secret-change-in-production-32chars";
}

export function signSessionToken(payload: Omit<SessionPayload, "exp" | "iat">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    iat: Date.now(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(data)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.iat && isSessionRevoked(parsed.userId, parsed.iat)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionContext(): Promise<SessionContext> {
  // 1. Check signed HTTP-only session cookie
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const payload = verifySessionToken(token);
      if (payload) {
        const memberships: MembershipRecord[] = payload.tenantId
          ? [
              {
                tenantId: payload.tenantId,
                status: "ACTIVE",
                permissions: [
                  "property:read",
                  "property:write",
                  "inventory:read",
                  "inventory:write",
                  "booking:read",
                  "booking:write",
                ],
              },
            ]
          : [];
        return {
          actor: {
            userId: payload.userId,
            email: payload.email,
            isSuperAdmin: payload.isSuperAdmin,
            propertySlug: payload.propertySlug,
          },
          memberships,
        };
      }
    }
  } catch {
    // Ignore cookie read errors outside request context
  }

  // 2. Fallback to Supabase Auth if configured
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
