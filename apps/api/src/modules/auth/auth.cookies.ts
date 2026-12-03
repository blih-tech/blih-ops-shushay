import { Response } from "express";
import { env } from "../../config/env";

const SESSION_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions() {
  const isProduction = env.nodeEnv === "production";
  return {
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}

export function setSessionCookies(res: Response, token: string, role: string) {
  const options = baseCookieOptions();
  res.cookie("token", token, {
    ...options,
    httpOnly: true,
    maxAge: SESSION_AGE_MS,
  });
  res.cookie("blih_role", role, {
    ...options,
    httpOnly: true,
    maxAge: SESSION_AGE_MS,
  });
}

export function clearSessionCookies(res: Response) {
  const options = baseCookieOptions();
  res.clearCookie("token", { ...options, httpOnly: true });
  res.clearCookie("blih_role", { ...options, httpOnly: true });
}

export function setOAuthNonceCookie(res: Response, nonce: string) {
  res.cookie("oauth_nonce", nonce, {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: 10 * 60 * 1000,
  });
}

export function clearOAuthNonceCookie(res: Response) {
  res.clearCookie("oauth_nonce", {
    ...baseCookieOptions(),
    httpOnly: true,
  });
}
