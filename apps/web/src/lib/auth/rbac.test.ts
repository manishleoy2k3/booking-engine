import { describe, expect, it } from "vitest";
import { assertSuperAdmin, AuthError, resolveTenantAccess, type AuthenticatedActor, type MembershipRecord } from "./rbac";

describe("Multi-tenant RBAC & Isolation", () => {
  const hotelAActor: AuthenticatedActor = {
    userId: "user-a",
    email: "owner@baidyanatham.in",
    isSuperAdmin: false,
  };

  const hotelAMemberships: MembershipRecord[] = [
    {
      tenantId: "tenant-a",
      status: "ACTIVE",
      permissions: ["property:read", "property:write", "booking:read"],
    },
  ];

  it("allows Hotel A owner to access Hotel A with valid permission", () => {
    const membership = resolveTenantAccess(hotelAActor, "tenant-a", hotelAMemberships, "property:read");
    expect(membership.tenantId).toBe("tenant-a");
  });

  it("rejects Hotel A owner attempting to access Hotel B (cross-tenant isolation)", () => {
    expect(() => resolveTenantAccess(hotelAActor, "tenant-b", hotelAMemberships, "property:read")).toThrow(AuthError);
  });

  it("rejects unauthenticated requests", () => {
    expect(() => resolveTenantAccess(null, "tenant-a", hotelAMemberships)).toThrow(AuthError);
  });

  it("rejects suspended memberships", () => {
    const suspended: MembershipRecord[] = [
      { tenantId: "tenant-a", status: "SUSPENDED", permissions: ["property:read"] },
    ];
    expect(() => resolveTenantAccess(hotelAActor, "tenant-a", suspended, "property:read")).toThrow(AuthError);
  });

  it("rejects missing permission even within own tenant", () => {
    expect(() => resolveTenantAccess(hotelAActor, "tenant-a", hotelAMemberships, "payment:manage")).toThrow(AuthError);
  });

  it("rejects non-super-admin from platform admin routes", () => {
    expect(() => assertSuperAdmin(hotelAActor)).toThrow(AuthError);
  });

  it("allows super admin on platform admin routes", () => {
    const superAdmin: AuthenticatedActor = { ...hotelAActor, isSuperAdmin: true };
    expect(assertSuperAdmin(superAdmin).isSuperAdmin).toBe(true);
  });
});
