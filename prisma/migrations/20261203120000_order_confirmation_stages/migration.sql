-- Call-centre confirmation stages, a follow-up date, and daily pixel counters.
--
-- Additive only. No existing row, column or enum value is changed or removed,
-- so every order keeps its current status and every report keeps its numbers.
--
-- ⚠ Run this BEFORE deploying the code that uses it: the new code can filter on
-- the new enum values, and Postgres rejects a value the enum does not have yet.

-- New OrderStatus values (PostgreSQL ≥ 12 allows ADD VALUE in a transaction;
-- the values are not used as data inside this migration).
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'NO_ANSWER';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'CALL_BACK';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'POSTPONED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'WRONG_NUMBER';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'DUPLICATE';

-- When to call the customer again (CALL_BACK / POSTPONED). Nullable.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "followUpAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Order_followUpAt_idx" ON "Order"("followUpAt");

-- One row per day × platform × pixel × event, incremented as the server sends.
CREATE TABLE IF NOT EXISTS "PixelStat" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "platform" TEXT NOT NULL,
    "pixel_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PixelStat_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PixelStat_day_platform_pixel_id_event_key"
    ON "PixelStat"("day", "platform", "pixel_id", "event");
CREATE INDEX IF NOT EXISTS "PixelStat_day_idx" ON "PixelStat"("day");

-- Tells a plain internal note apart from a stage change in the order timeline,
-- so a note left on an unanswered order is not counted as another call attempt.
ALTER TABLE "OrderEvent" ADD COLUMN IF NOT EXISTS "isNote" BOOLEAN NOT NULL DEFAULT false;
