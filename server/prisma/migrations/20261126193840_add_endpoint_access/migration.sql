-- CreateEnum
CREATE TYPE "EndpointAccessType" AS ENUM ('API_KEY', 'LOGIN');

-- CreateEnum
CREATE TYPE "EndpointKeyLocation" AS ENUM ('HEADER', 'QUERY');

-- CreateTable
CREATE TABLE "endpoint_access" (
    "endpointId" TEXT NOT NULL,
    "type" "EndpointAccessType" NOT NULL,
    "keyLocation" "EndpointKeyLocation",
    "keyName" TEXT,
    "loginPath" TEXT,
    "encryptedCredentials" TEXT NOT NULL,

    CONSTRAINT "endpoint_access_pkey" PRIMARY KEY ("endpointId"),
    CONSTRAINT "endpoint_access_credentials_check" CHECK ("encryptedCredentials" ~ '[^[:space:]]'),
    CONSTRAINT "endpoint_access_fields_check" CHECK (
        (
            "type" = 'API_KEY'
            AND "keyLocation" IS NOT NULL
            AND "keyName" IS NOT NULL
            AND "keyName" ~ '[^[:space:]]'
            AND "loginPath" IS NULL
        )
        OR (
            "type" = 'LOGIN'
            AND "keyLocation" IS NULL
            AND "keyName" IS NULL
            AND "loginPath" IS NOT NULL
            AND "loginPath" ~ '[^[:space:]]'
        )
    )
);

-- AddForeignKey
ALTER TABLE "endpoint_access" ADD CONSTRAINT "endpoint_access_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "endpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
