import crypto from "node:crypto";
import { prisma } from "@/lib/db";

interface PasswordStore {
  hotelPasswords: Map<string, string>; // propertySlug -> password
  hotelManagerEmails: Map<string, string>; // propertySlug -> email
  platformAdminPassword: string | null;
  revokedBefore: Map<string, number>; // userId -> epoch ms
}

const globalForAuth = globalThis as unknown as { __hfAuthStore?: PasswordStore };

function getStore(): PasswordStore {
  if (!globalForAuth.__hfAuthStore) {
    globalForAuth.__hfAuthStore = {
      hotelPasswords: new Map(),
      hotelManagerEmails: new Map(),
      platformAdminPassword: null,
      revokedBefore: new Map(),
    };
  }
  return globalForAuth.__hfAuthStore;
}

export function getPlatformAdminCredentials(): { email: string; password: string } {
  const store = getStore();
  return {
    email: (process.env.PLATFORM_ADMIN_EMAIL || "admin@hotelflow.io").toLowerCase(),
    password:
      store.platformAdminPassword ||
      process.env.PLATFORM_ADMIN_PASSWORD ||
      "Admin@123456",
  };
}

export function setPlatformAdminPassword(newPassword: string): void {
  getStore().platformAdminPassword = newPassword;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export async function verifyHotelManagerPassword(
  propertySlug: string,
  password: string
): Promise<boolean> {
  const slug = propertySlug.toLowerCase();
  const latest = await prisma.auditLog.findFirst({
    where: {
      action: "AUTH_PASSWORD_SET",
      entityType: "HOTEL_MANAGER",
      entityId: slug,
    },
    orderBy: { createdAt: "desc" },
    select: { metadata: true },
  });

  const storedHash =
    latest?.metadata &&
    typeof latest.metadata === "object" &&
    "passwordHash" in latest.metadata &&
    typeof (latest.metadata as { passwordHash?: unknown }).passwordHash === "string"
      ? (latest.metadata as { passwordHash: string }).passwordHash
      : null;

  if (storedHash) {
    return verifyPasswordHash(password, storedHash);
  }

  const fallback =
    getStore().hotelPasswords.get(slug) ||
    process.env.HOTEL_ADMIN_DEFAULT_PASSWORD ||
    "Hotel@123456";
  return password === fallback;
}

export async function setHotelManagerPassword(
  propertySlug: string,
  newPassword: string
): Promise<void> {
  const slug = propertySlug.toLowerCase();
  getStore().hotelPasswords.set(slug, newPassword);
  await prisma.auditLog.create({
    data: {
      action: "AUTH_PASSWORD_SET",
      entityType: "HOTEL_MANAGER",
      entityId: slug,
      metadata: { passwordHash: hashPassword(newPassword) },
    },
  });
}

export function getHotelManagerEmail(propertySlug: string): string {
  return (
    getStore().hotelManagerEmails.get(propertySlug.toLowerCase()) ||
    `desk@${propertySlug.toLowerCase()}.hotelflow.io`
  );
}

export function setHotelManagerEmail(propertySlug: string, email: string): void {
  getStore().hotelManagerEmails.set(propertySlug.toLowerCase(), email.trim().toLowerCase());
}

export function revokeUserSessions(userId: string): void {
  getStore().revokedBefore.set(userId, Date.now());
}

export function isSessionRevoked(userId: string, issuedAtMs: number): boolean {
  const revokedAt = getStore().revokedBefore.get(userId);
  if (!revokedAt) return false;
  return issuedAtMs <= revokedAt;
}

export function hashTokenId(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex").slice(0, 12);
}
