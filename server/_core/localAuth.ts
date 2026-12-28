import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_N = 32_768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const MAXMEM = 128 * 1024 * 1024;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

const dummySalt = Buffer.from("b293dd1e7c37462c80bd3ec1f8f05298", "hex");
const dummyHash = `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${dummySalt.toString("hex")}$${scryptSync("not-a-real-user-password", dummySalt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: MAXMEM }).toString("hex")}`;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: MAXMEM }, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = await deriveKey(password, salt);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash?: string | null): Promise<boolean> {
  const effectiveHash = storedHash ?? dummyHash;
  const [algorithm, n, r, p, saltHex, keyHex] = effectiveHash.split("$");
  const validFormat = algorithm === "scrypt" && Number(n) === SCRYPT_N && Number(r) === SCRYPT_R && Number(p) === SCRYPT_P && /^[0-9a-f]{32}$/i.test(saltHex ?? "") && /^[0-9a-f]{128}$/i.test(keyHex ?? "");
  const salt = validFormat ? Buffer.from(saltHex!, "hex") : dummySalt;
  const expected = validFormat ? Buffer.from(keyHex!, "hex") : Buffer.from(dummyHash.split("$")[5]!, "hex");
  const actual = await deriveKey(password, salt);
  const matches = actual.length === expected.length && timingSafeEqual(actual, expected);
  return Boolean(storedHash && validFormat && matches);
}

type AttemptWindow = { count: number; resetAt: number };
const localAuthAttempts = new Map<string, AttemptWindow>();

export function consumeLocalAuthAttempt(key: string): boolean {
  const now = Date.now();
  const current = localAuthAttempts.get(key);
  if (!current || current.resetAt <= now) {
    localAuthAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_ATTEMPTS) return false;
  current.count += 1;
  if (localAuthAttempts.size > 5_000) {
    localAuthAttempts.forEach((entry, entryKey) => {
      if (entry.resetAt <= now) localAuthAttempts.delete(entryKey);
    });
  }
  return true;
}

export function clearLocalAuthAttempts(key: string): void {
  localAuthAttempts.delete(key);
}
