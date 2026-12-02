import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./secrets";

describe("AES-256-GCM Secret Encryption", () => {
  const key = "test-encryption-key-32-bytes-minimum";

  it("encrypts and decrypts merchant secrets round-trip", () => {
    const secret = "rzp_test_secret_123456";
    const encrypted = encryptSecret(secret, key);
    expect(encrypted).not.toBe(secret);
    expect(decryptSecret(encrypted, key)).toBe(secret);
  });

  it("fails decryption with wrong key", () => {
    const encrypted = encryptSecret("rzp_secret", key);
    expect(() => decryptSecret(encrypted, "wrong-key")).toThrow();
  });
});
