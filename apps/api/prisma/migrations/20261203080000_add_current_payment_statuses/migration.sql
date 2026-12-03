-- Older Blih Ops databases use COMPLETED/REFUNDED, while the consolidated
-- payment service writes SUCCESSFUL/CANCELLED. Keep legacy labels available
-- and add the current labels so existing deployments remain compatible.
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'SUCCESSFUL';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';
