import { AssignmentSubmissionStatus, Prisma } from "@prisma/client";
import prisma from "../../config/prisma";
import { AppError } from "../../middleware/errorHandler";
import { enqueuePdfGeneration } from "../../services/queue.service";
import { logger } from "../../utils/logger";

export async function getAdminAssignments(params: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) {
  const { page = 1, limit = 20, status, search } = params;
  const where: Prisma.AssignmentSubmissionWhereInput = {};
  if (status && Object.values(AssignmentSubmissionStatus).includes(status as AssignmentSubmissionStatus)) {
    where.status = status as AssignmentSubmissionStatus;
  }
  if (search) {
    where.OR = [
      { user: { email: { contains: search, mode: "insensitive" } } },
      { assignment: { title: { contains: search, mode: "insensitive" } } },
      { assignment: { lesson: { course: { title: { contains: search, mode: "insensitive" } } } } },
    ];
  }
  const [submissions, total] = await Promise.all([
    prisma.assignmentSubmission.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, talentProfile: { select: { fullName: true } } } },
        assignment: { include: { lesson: { select: { id: true, title: true, courseId: true, course: { select: { title: true } } } } } },
        reviewedBy: { select: { email: true } },
      },
    }),
    prisma.assignmentSubmission.count({ where }),
  ]);
  return { submissions, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getAdminAssignment(id: string) {
  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, talentProfile: true } },
      assignment: { include: { lesson: { include: { course: true } } } },
      reviewedBy: { select: { email: true } },
    },
  });
  if (!submission) throw new AppError(404, "Assignment submission not found.");
  return submission;
}

export async function reviewAdminAssignment(
  id: string,
  reviewerId: string,
  status: "APPROVED" | "REJECTED",
  feedback?: string,
) {
  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id },
    include: { assignment: { include: { lesson: true } } },
  });
  if (!submission) throw new AppError(404, "Assignment submission not found.");
  if (submission.status === "APPROVED") {
    throw new AppError(409, "An approved assignment review cannot be changed.");
  }
  if (feedback && feedback.trim().length > 5000) {
    throw new AppError(400, "Feedback must be 5,000 characters or fewer.");
  }

  await prisma.$transaction(async (tx) => {
    const reviewed = await tx.assignmentSubmission.update({
      where: { id },
      data: { status, feedback: feedback?.trim() || null, reviewedAt: new Date(), reviewedById: reviewerId },
    });
    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId: submission.userId, lessonId: submission.assignment.lessonId } },
      update: {
        completed: status === "APPROVED",
        completedAt: status === "APPROVED" ? new Date() : null,
      },
      create: {
        userId: submission.userId,
        lessonId: submission.assignment.lessonId,
        completed: status === "APPROVED",
        completedAt: status === "APPROVED" ? new Date() : null,
      },
    });
    await tx.notification.create({
      data: {
        userId: submission.userId,
        type: "ASSIGNMENT_REVIEWED",
        title: status === "APPROVED" ? "Assignment approved" : "Assignment needs revision",
        message: feedback?.trim() || (status === "APPROVED" ? "Your assignment was approved." : "Please revise and resubmit your assignment."),
      },
    });
    return reviewed;
  });

  if (status === "APPROVED") {
    enqueuePdfGeneration(submission.userId, submission.assignment.lesson.courseId).catch((error) => {
      logger.error("[AdminAssignments] Certificate generation enqueue failed", error);
    });
  }
  return getAdminAssignment(id);
}
