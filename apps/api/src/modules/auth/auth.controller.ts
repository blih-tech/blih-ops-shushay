import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import prisma from "../../config/prisma";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errorHandler";
import { invalidateCachedUser } from "../../middleware/auth";
import {
  RegisterInput,
  LoginInput,
  VerifyEmailInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from "./auth.schemas";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../../services/email.service";
import { clearSessionCookies, setSessionCookies } from "./auth.cookies";
import { createResetToken, hashResetToken } from "./auth.tokens";

export async function register(
  req: Request<{}, {}, RegisterInput>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { email, password, role, fullName } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return next(new AppError(400, "Email already registered"));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        role,
        verificationToken,
        emailVerified: env.skipEmailVerification,
        ...(role === "TALENT"
          ? {
              talentProfile: {
                create: {
                  fullName: fullName?.trim() || undefined,
                  skills: [],
                },
              },
            }
          : role === "COMPANY"
          ? {
              companyProfile: {
                create: {
                  companyName: fullName?.trim() || normalizedEmail.split("@")[0],
                },
              },
            }
          : {}),
      },
    });

    // Send verification email (real in production, console in dev without key)
    const verificationLink = `${env.authUrl}/verify-email?token=${verificationToken}`;
    await sendVerificationEmail(normalizedEmail, verificationLink);

    res.status(201).json({
      message:
        "Registration successful. Please check your email to verify your account.",
    });
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request<{}, {}, LoginInput>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email ? email.trim().toLowerCase() : "";

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return next(new AppError(401, "Invalid email or password"));
    }

    const isMatch = user.passwordHash
      ? await bcrypt.compare(password, user.passwordHash)
      : false;
    if (!isMatch) {
      return next(new AppError(401, "Invalid email or password"));
    }

    if (!user.emailVerified) {
      return next(
        new AppError(
          401,
          "Please verify your email address before logging in.",
        ),
      );
    }

    if (user.isActive === false) {
      return next(
        new AppError(
          403,
          "Your account has been deactivated. Please contact support.",
        ),
      );
    }

    await invalidateCachedUser(user.id);

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      env.jwtSecret,
      { expiresIn: "7d" },
    );

    setSessionCookies(res, token, user.role);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response, next: NextFunction) {
  try {
    clearSessionCookies(res);
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(
  req: Request<{}, {}, VerifyEmailInput>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { token } = req.body;

    const user = await prisma.user.findFirst({
      where: { verificationToken: token },
    });

    if (!user) {
      return next(new AppError(400, "Invalid or expired verification token"));
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
      },
    });

    res.json({ message: "Email verified successfully. You can now log in." });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(
  req: Request<{}, {}, ForgotPasswordInput>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { email } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user) {
      const { token: resetToken, digest: resetTokenDigest } = createResetToken();
      const resetExpires = new Date(Date.now() + 3600000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetToken: resetTokenDigest,
          resetExpires,
        },
      });

      // Send password reset email (real in production, console in dev without key)
      const resetLink = `${env.authUrl}/reset-password?token=${resetToken}`;
      await sendPasswordResetEmail(normalizedEmail, resetLink);
    }

    // Always return success to prevent user enumeration
    res.json({
      message:
        "If the email is registered, a password reset link has been sent.",
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(
  req: Request<{}, {}, ResetPasswordInput>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { token, password } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashResetToken(token),
        resetExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return next(new AppError(400, "Invalid or expired reset token"));
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetExpires: null,
      },
    });

    res.json({
      message: "Password has been reset successfully. You can now log in.",
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AppError(401, "Not authenticated"));
    }
    res.json({ user: req.user });
  } catch (err) {
    next(err);
  }
}

export {
  initiateGoogleAuth,
  handleGoogleCallback,
} from "./auth.google.controller";
