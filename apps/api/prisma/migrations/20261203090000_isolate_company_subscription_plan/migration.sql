-- A legacy table named "SubscriptionPlan" owns a PostgreSQL composite row
-- type with the same name. Use a distinct enum name for company subscriptions.
DO $$
BEGIN
    CREATE TYPE "CompanySubscriptionPlan" AS ENUM ('MONTHLY', 'YEARLY');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Refuse to guess if an existing value cannot be mapped without data loss.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "company_subscriptions"
        WHERE "plan"::text NOT IN ('MONTHLY', 'YEARLY')
    ) THEN
        RAISE EXCEPTION 'company_subscriptions contains an unsupported legacy plan value';
    END IF;
END $$;

ALTER TABLE "company_subscriptions"
    ALTER COLUMN "plan" TYPE "CompanySubscriptionPlan"
    USING ("plan"::text::"CompanySubscriptionPlan");
