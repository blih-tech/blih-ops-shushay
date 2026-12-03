import prisma from "../../config/prisma";
import { AppError } from "../../middleware/errorHandler";
import { Prisma, Role } from "@prisma/client";


export async function getAdminNotifications(params: {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  read?: string;
}) {
  const { page = 1, limit = 20, search, type, read } = params;
  const skip = (page - 1) * limit;

  const where: Prisma.NotificationWhereInput = {};
  if (type) where.type = type;
  if (read === "true") where.read = true;
  if (read === "false") where.read = false;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { message: { contains: search, mode: "insensitive" } },
      { user: { email: { contains: search, mode: "insensitive" } } },
    ];
  }

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            email: true,
            role: true,
            talentProfile: { select: { fullName: true } },
            companyProfile: { select: { companyName: true } },
          },
        },
      },
    }),
    prisma.notification.count({ where }),
  ]);

  return { notifications, total, page, limit, totalPages: Math.ceil(total / limit) };
}


export async function getAdminNotificationById(id: string) {
  const notification = await prisma.notification.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          talentProfile: { select: { fullName: true } },
          companyProfile: { select: { companyName: true } },
        },
      },
    },
  });
  if (!notification) throw new AppError(404, "Notification not found.");
  return notification;
}

export async function createAdminNotification(input: {
  title: string;
  message: string;
  type?: string;
  audience: "ALL" | "TALENT" | "COMPANY" | "ADMIN" | "USER";
  userId?: string;
}) {
  const title = input.title.trim();
  const message = input.message.trim();
  if (!title || !message) throw new AppError(400, "Title and message are required.");
  if (title.length > 120) throw new AppError(400, "Title must be 120 characters or fewer.");
  if (message.length > 5000) throw new AppError(400, "Message must be 5,000 characters or fewer.");
  if (input.type && input.type.trim().length > 64) throw new AppError(400, "Type must be 64 characters or fewer.");
  if (input.audience === "USER" && !input.userId) throw new AppError(400, "userId is required for a targeted notification.");

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      ...(input.audience === "USER" ? { id: input.userId } : {}),
      ...(["TALENT", "COMPANY", "ADMIN"].includes(input.audience) ? { role: input.audience as Role } : {}),
    },
    select: { id: true },
  });
  if (users.length === 0) throw new AppError(404, "No eligible recipients found.");
  const result = await prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      type: input.type?.trim() || "ADMIN_MESSAGE",
      title,
      message,
    })),
  });
  return { sent: result.count };
}
