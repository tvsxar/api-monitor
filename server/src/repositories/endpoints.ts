import { getPrismaClient } from '../database/db.js';
import { Prisma } from '../generated/prisma/client.js';
import type { EndpointSettings } from '../types/endpoint.js';

const prisma = getPrismaClient();

export function findProjectByOwner(ownerId: string, projectId: string) {
  return prisma.project.findUnique({ where: { id: projectId, ownerId }, select: { id: true } });
}

export function findEndpointsByProject(projectId: string) {
  return prisma.endpoint.findMany({
    where: { projectId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

export function findOwnedEndpoint(ownerId: string, projectId: string, endpointId: string) {
  return prisma.endpoint.findUnique({
    where: { id: endpointId, projectId, project: { ownerId } },
    select: { id: true },
  });
}

const checkFields = {
  id: true,
  path: true,
  timeoutMs: true,
  expectedStatus: true,
  project: { select: { baseUrl: true } },
} as const;

export function findEndpointForRun(ownerId: string, projectId: string, endpointId: string) {
  return prisma.endpoint.findUnique({
    where: { id: endpointId, projectId, project: { ownerId } },
    select: {
      ...checkFields,
      access: { select: { type: true } },
    },
  });
}

export function findDueEndpoints(now: Date) {
  return prisma.endpoint.findMany({
    where: { nextCheckAt: { lte: now }, access: null },
    orderBy: [{ nextCheckAt: 'asc' }, { id: 'asc' }],
    take: 5,
    select: checkFields,
  });
}

export async function scheduleNextCheck(endpointId: string, checkedAt: Date, scheduled: boolean) {
  const updated = await prisma.$executeRaw`
    UPDATE "endpoint"
    SET "nextCheckAt" = ${checkedAt}::timestamp + "intervalSeconds" * INTERVAL '1 second'
    WHERE "id" = ${endpointId}
      AND (NOT ${scheduled} OR "nextCheckAt" <= ${checkedAt}::timestamp)
      AND NOT EXISTS (
        SELECT 1 FROM "endpoint_access" WHERE "endpointId" = ${endpointId}
      )
  `;
  return updated === 1;
}

export function createEndpointWithinLimit(
  ownerId: string,
  projectId: string,
  data: EndpointSettings,
  limit: number,
) {
  return prisma.$transaction(async (tx) => {
    const [project] = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "project"
      WHERE "id" = ${projectId} AND "ownerId" = ${ownerId}
      FOR UPDATE
    `;
    if (!project) return { outcome: 'projectNotFound' } as const;

    const count = await tx.endpoint.count({ where: { projectId } });
    if (count >= limit) return { outcome: 'limitReached' } as const;

    const intervalSeconds = data.intervalSeconds ?? 600;
    const nextCheckAt = new Date(Date.now() + intervalSeconds * 1000);
    const endpoint = await tx.endpoint.create({
      data: { ...pickSettings(data), projectId, intervalSeconds, nextCheckAt },
    });
    return { outcome: 'created', endpoint } as const;
  });
}

export async function updateEndpoint(ownerId: string, projectId: string, endpointId: string, data: EndpointSettings) {
  try {
    return await prisma.endpoint.update({
      where: { id: endpointId, projectId, project: { ownerId } },
      data: pickSettings(data),
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') return null;
    throw err;
  }
}

export async function deleteEndpoint(ownerId: string, projectId: string, endpointId: string) {
  const { count } = await prisma.endpoint.deleteMany({
    where: { id: endpointId, projectId, project: { ownerId } },
  });
  return count === 1;
}

function pickSettings({ name, path, intervalSeconds, timeoutMs, expectedStatus }: EndpointSettings) {
  return { name, path, intervalSeconds, timeoutMs, expectedStatus };
}
