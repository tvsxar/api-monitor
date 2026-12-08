CREATE TABLE "check_result" (
    "id" TEXT NOT NULL,
    "endpointId" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "durationMs" INTEGER NOT NULL,
    "expectedStatus" INTEGER NOT NULL,
    "actualStatus" INTEGER,
    "error" TEXT,

    CONSTRAINT "check_result_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "check_result_durationMs_check" CHECK ("durationMs" >= 0),
    CONSTRAINT "check_result_expectedStatus_check" CHECK ("expectedStatus" BETWEEN 100 AND 599),
    CONSTRAINT "check_result_outcome_check" CHECK (("actualStatus" IS NULL) <> ("error" IS NULL)),
    CONSTRAINT "check_result_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "endpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "check_result_endpointId_checkedAt_idx" ON "check_result"("endpointId", "checkedAt");
CREATE INDEX "check_result_checkedAt_idx" ON "check_result"("checkedAt");
