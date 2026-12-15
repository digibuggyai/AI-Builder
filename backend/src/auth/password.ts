import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = await scryptAsync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

const dummyHash = hashPassword(randomBytes(16).toString("hex"));
export const burnPasswordCheck = async (password: string) => verifyPassword(password, await dummyHash);

const COMMON = ["password", "qwerty", "admin", "welcome", "letmein", "digibuggy", "nehruplace", "12345678", "87654321"];

export function passwordProblem(password: string, email = "") {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (password.length > 128) return "Password must be 128 characters or fewer.";
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "Password must include letters and numbers.";
  const lower = password.toLowerCase();
  const local = email.toLowerCase().split("@")[0] ?? "";
  if (COMMON.some((w) => lower.includes(w)) || (local.length >= 4 && lower.includes(local))) {
    return "Password is too easy to guess. Avoid common words and your email name.";
  }
  if (/^(.)\1+$/.test(password)) return "Password is too easy to guess.";
  return null;
}

export const TEMP_PASSWORD_TTL_MS = 72 * 60 * 60 * 1000;
const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
const DIGITS = "23456789";

export function generateTempPassword() {
  const pick = (set: string) => set[randomInt(set.length)]!;
  const all = LETTERS + DIGITS;
  for (;;) {
    const chars = [pick(LETTERS), pick(LETTERS), pick(DIGITS), pick(DIGITS), ...Array.from({ length: 12 }, () => pick(all))];
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j]!, chars[i]!];
    }
    const raw = chars.join("");
    const password = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12)}`;
    if (!passwordProblem(password)) return password;
  }
}
