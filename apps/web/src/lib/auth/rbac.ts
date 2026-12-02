export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 401 | 403 = 403
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export interface AuthenticatedActor {
  userId: string;
  email: string;
  isSuperAdmin: boolean;
}

export interface MembershipRecord {
  tenantId: string;
  status: "INVITED" | "ACTIVE" | "SUSPENDED";
  permissions: string[];
}

/**
 * Resolves tenant access strictly from verified server-side memberships.
 * Never trusts client-supplied tenantId without an active membership record.
 */
export function resolveTenantAccess(
  actor: AuthenticatedActor | null,
  requestedTenantId: string,
  memberships: MembershipRecord[],
  requiredPermission?: string
): MembershipRecord {
  if (!actor) {
    throw new AuthError("Authentication required", 401);
  }

  const membership = memberships.find(
    (m) => m.tenantId === requestedTenantId && m.status === "ACTIVE"
  );

  if (!membership) {
    throw new AuthError("Forbidden: no active membership for this tenant", 403);
  }

  if (requiredPermission && !membership.permissions.includes(requiredPermission)) {
    throw new AuthError(`Forbidden: missing permission ${requiredPermission}`, 403);
  }

  return membership;
}

export function assertSuperAdmin(actor: AuthenticatedActor | null): AuthenticatedActor {
  if (!actor) {
    throw new AuthError("Authentication required", 401);
  }
  if (!actor.isSuperAdmin) {
    throw new AuthError("Forbidden: platform super admin access required", 403);
  }
  return actor;
}
