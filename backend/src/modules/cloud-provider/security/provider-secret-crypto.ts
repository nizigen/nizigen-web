import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const envelopePrefix = "enc:v1:";
const defaultDevSecret = "nizigen-local-dev-provider-secret";

function toBase64Url(buffer: Buffer): string {
  return buffer.toString("base64url");
}

function fromBase64Url(value: string): Buffer {
  return Buffer.from(value, "base64url");
}

function getSecretKey(): Buffer {
  const raw = process.env.NIZIGEN_PROVIDER_SECRET_KEY ?? process.env.NIZIGEN_SECRET_KEY ?? defaultDevSecret;
  try {
    const decoded = Buffer.from(raw, "base64");
    if (decoded.length === 32) {
      return decoded;
    }
  } catch {
    // Fall through to the hash form below.
  }
  return createHash("sha256").update(raw, "utf8").digest();
}

export function isEncryptedProviderSecret(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(envelopePrefix);
}

export function encryptProviderSecret(value: string): string {
  if (!value || isEncryptedProviderSecret(value)) {
    return value;
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getSecretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${envelopePrefix}${toBase64Url(iv)}.${toBase64Url(tag)}.${toBase64Url(encrypted)}`;
}

export function decryptProviderSecret(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  if (!isEncryptedProviderSecret(value)) {
    return value;
  }
  const payload = value.slice(envelopePrefix.length);
  const [ivRaw, tagRaw, encryptedRaw] = payload.split(".");
  if (!ivRaw || !tagRaw || !encryptedRaw) {
    return null;
  }
  const decipher = createDecipheriv("aes-256-gcm", getSecretKey(), fromBase64Url(ivRaw));
  decipher.setAuthTag(fromBase64Url(tagRaw));
  try {
    return Buffer.concat([decipher.update(fromBase64Url(encryptedRaw)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
