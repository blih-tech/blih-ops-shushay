-- Restore learning-progress fields expected by the consolidated learning UI.
-- Legacy databases contain only id, userId, lessonId, and completedAt.
ALTER TABLE "lesson_progress"
    ADD COLUMN IF NOT EXISTS "lastPosition" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "completed" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
