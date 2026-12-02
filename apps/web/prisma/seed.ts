import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SYSTEM_PERMISSIONS = [
  { code: "tenant:read", description: "View tenant details" },
  { code: "tenant:manage", description: "Manage tenant settings and members" },
  { code: "property:read", description: "View property details" },
  { code: "property:write", description: "Update property settings and branding" },
  { code: "inventory:read", description: "View room categories and availability" },
  { code: "inventory:write", description: "Manage room categories, rates, and inventory" },
  { code: "booking:read", description: "View reservations and guest details" },
  { code: "booking:manage", description: "Create, modify, and cancel reservations" },
  { code: "payment:read", description: "View payments and reconciliation" },
  { code: "payment:manage", description: "Configure payment gateway and issue refunds" },
];

const SYSTEM_ROLES: Record<string, { name: string; permissions: string[] }> = {
  TENANT_OWNER: {
    name: "Tenant Owner",
    permissions: SYSTEM_PERMISSIONS.map((p) => p.code),
  },
  PROPERTY_MANAGER: {
    name: "Property Manager",
    permissions: [
      "property:read",
      "property:write",
      "inventory:read",
      "inventory:write",
      "booking:read",
      "booking:manage",
      "payment:read",
      "payment:manage",
    ],
  },
  RECEPTIONIST: {
    name: "Receptionist",
    permissions: ["property:read", "inventory:read", "booking:read", "booking:manage", "payment:read"],
  },
};

const SUBSCRIPTION_PLANS = [
  {
    code: "starter",
    name: "Starter",
    monthlyPriceMinor: 99900,
    annualPriceMinor: 999000,
    maxRooms: 10,
    maxProperties: 1,
    maxUsers: 2,
    featuresJson: { widget: true, hostedPage: true, apiAccess: false, customBranding: false },
  },
  {
    code: "growth",
    name: "Growth",
    monthlyPriceMinor: 199900,
    annualPriceMinor: 1999000,
    maxRooms: 30,
    maxProperties: 1,
    maxUsers: 5,
    featuresJson: { widget: true, hostedPage: true, apiAccess: true, customBranding: true },
  },
  {
    code: "professional",
    name: "Professional",
    monthlyPriceMinor: 349900,
    annualPriceMinor: 3499000,
    maxRooms: 75,
    maxProperties: 5,
    maxUsers: 15,
    featuresJson: { widget: true, hostedPage: true, apiAccess: true, customBranding: true },
  },
  {
    code: "enterprise",
    name: "Enterprise",
    monthlyPriceMinor: 0,
    annualPriceMinor: 0,
    maxRooms: 9999,
    maxProperties: 999,
    maxUsers: 999,
    featuresJson: { widget: true, hostedPage: true, apiAccess: true, customBranding: true, custom: true },
  },
];

async function main() {
  for (const perm of SYSTEM_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }

  for (const [code, def] of Object.entries(SYSTEM_ROLES)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: { name: def.name },
      create: { code, name: def.name, isSystem: true },
    });

    const perms = await prisma.permission.findMany({
      where: { code: { in: def.permissions } },
    });

    for (const p of perms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
        update: {},
        create: { roleId: role.id, permissionId: p.id },
      });
    }
  }

  for (const plan of SUBSCRIPTION_PLANS) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: plan,
      create: plan,
    });
  }

  // Pilot Customer: Baidyanatham Hospitality -> Hotel Baidyanatham Inn
  const pilotTenant = await prisma.tenant.upsert({
    where: { slug: "baidyanatham-hospitality" },
    update: {},
    create: {
      name: "Baidyanatham Hospitality",
      slug: "baidyanatham-hospitality",
      status: "TRIAL",
    },
  });

  await prisma.property.upsert({
    where: { slug: "hotel-baidyanatham-inn" },
    update: {},
    create: {
      tenantId: pilotTenant.id,
      name: "Hotel Baidyanatham Inn",
      slug: "hotel-baidyanatham-inn",
      timezone: "Asia/Kolkata",
      currency: "INR",
      city: "Deoghar",
      state: "Jharkhand",
      country: "IN",
      status: "ONBOARDING",
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
