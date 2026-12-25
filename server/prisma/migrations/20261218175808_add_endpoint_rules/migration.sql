CREATE TYPE "RuleOperator" AS ENUM ('type', 'equals', 'length_gt');

CREATE TABLE "endpoint_rule" (
    "id" TEXT NOT NULL,
    "endpointId" TEXT NOT NULL,
    "path" JSONB NOT NULL,
    "operator" "RuleOperator" NOT NULL,
    "expectedValue" JSONB NOT NULL,

    CONSTRAINT "endpoint_rule_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "endpoint_rule_path_check" CHECK (jsonb_typeof("path") = 'array'),
    CONSTRAINT "endpoint_rule_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "endpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "endpoint_rule_endpointId_idx" ON "endpoint_rule"("endpointId");

ALTER TABLE "check_result"
    ADD COLUMN "failedRules" JSONB NOT NULL DEFAULT '[]',
    ADD CONSTRAINT "check_result_failedRules_check" CHECK (jsonb_typeof("failedRules") = 'array');
