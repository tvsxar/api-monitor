ALTER TABLE "endpoint"
ADD COLUMN "nextCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "endpoint_nextCheckAt_idx" ON "endpoint"("nextCheckAt");
