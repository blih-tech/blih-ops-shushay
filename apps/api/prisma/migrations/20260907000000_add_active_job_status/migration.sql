-- Compatibility for databases created by the legacy BlihOps application.
-- Fresh databases do not have JobStatus until the following applications
-- migration, while legacy databases use OPEN/CLOSED/FILLED.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'JobStatus') THEN
        ALTER TYPE "public"."JobStatus" ADD VALUE IF NOT EXISTS 'ACTIVE';
    END IF;
END $$;
