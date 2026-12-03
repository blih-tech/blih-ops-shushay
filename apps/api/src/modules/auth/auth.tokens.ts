import crypto from "crypto";

export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createResetToken(): { token: string; digest: string } {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, digest: hashResetToken(token) };
}
