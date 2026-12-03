CREATE TYPE "AssignmentSubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "assignment_submissions"
  ADD COLUMN "status" "AssignmentSubmissionStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "feedback" TEXT,
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedById" TEXT;

ALTER TABLE "assignment_submissions"
  ADD CONSTRAINT "assignment_submissions_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "assignment_submissions_status_createdAt_idx"
  ON "assignment_submissions"("status", "createdAt");
CREATE INDEX "assignment_submissions_reviewedById_idx"
  ON "assignment_submissions"("reviewedById");

-- A progress row may be created for a saved video position or a pending
-- assignment. Such rows must never count as completed by default.
ALTER TABLE "lesson_progress"
  ALTER COLUMN "completed" SET DEFAULT false,
  ALTER COLUMN "completedAt" DROP DEFAULT,
  ALTER COLUMN "completedAt" DROP NOT NULL;

UPDATE "lesson_progress"
SET "completedAt" = NULL
WHERE "completed" = false;
