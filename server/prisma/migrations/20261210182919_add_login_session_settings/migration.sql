CREATE TYPE "EndpointLoginSessionType" AS ENUM ('COOKIE', 'TOKEN');

ALTER TABLE "endpoint_access"
    ADD COLUMN "loginSessionType" "EndpointLoginSessionType",
    ADD COLUMN "loginTokenField" TEXT,
    ADD CONSTRAINT "endpoint_access_login_session_check" CHECK (
        ("loginSessionType" IS NULL AND "loginTokenField" IS NULL)
        OR (
            "type" = 'LOGIN' AND "loginSessionType" IS NOT NULL AND (
                ("loginSessionType" = 'COOKIE' AND "loginTokenField" IS NULL)
                OR ("loginSessionType" = 'TOKEN' AND "loginTokenField" IS NOT NULL
                    AND "loginTokenField" ~ '[^[:space:]]')
            )
        )
    );
