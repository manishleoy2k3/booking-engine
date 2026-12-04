import crypto from "node:crypto";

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

export function getHotelManagerPassword(propertySlug: string): string {
  const store = getStore();
  return (
    store.hotelPasswords.get(propertySlug.toLowerCase()) ||
    process.env.HOTEL_ADMIN_DEFAULT_PASSWORD ||
    "Hotel@123456"
  );
}

export function setHotelManagerPassword(propertySlug: string, newPassword: string): void {
  getStore().hotelPasswords.set(propertySlug.toLowerCase(), newPassword);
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
