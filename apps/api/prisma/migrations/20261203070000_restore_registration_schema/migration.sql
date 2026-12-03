-- Restore columns and constraints expected by the consolidated user model.
-- Older Blih Ops databases may have recorded the user-suspension migration
-- without adding this column to the lowercase `users` table.
ALTER TABLE "users"
    ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;

-- The current Prisma model requires a non-null skills array. Preserve existing
-- profiles by converting legacy NULL values to an empty list first.
UPDATE "talent_profiles"
SET "skills" = ARRAY[]::TEXT[]
WHERE "skills" IS NULL;

ALTER TABLE "talent_profiles"
    ALTER COLUMN "skills" SET DEFAULT ARRAY[]::TEXT[],
    ALTER COLUMN "skills" SET NOT NULL;
