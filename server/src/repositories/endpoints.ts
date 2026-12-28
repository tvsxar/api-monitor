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
      access: true,
    },
  });
}

export function findDueEndpoints(now: Date, ownersAtLimit: string[]) {
  return prisma.endpoint.findMany({
    where: {
      nextCheckAt: { lte: now },
      OR: [
        { access: null },
        { access: { type: 'API_KEY' }, project: { baseUrl: { startsWith: 'https://' } } },
        {
          access: { type: 'LOGIN', loginSessionType: { not: null } },
          project: { baseUrl: { startsWith: 'https://' } },
        },
      ],
      project: { ownerId: { notIn: ownersAtLimit } },
    },
    orderBy: [{ nextCheckAt: 'asc' }, { id: 'asc' }],
    take: 5,
    select: { ...checkFields, project: { select: { baseUrl: true, ownerId: true } } },
  });
}

export function findAvailableEndpoint(endpointId: string, checkedAt: Date, scheduled: boolean) {
  return prisma.endpoint.findFirst({
    where: { id: endpointId, nextCheckAt: scheduled ? { lte: checkedAt } : undefined },
    select: {
      nextCheckAt: true,
      access: true,
      rules: { select: { path: true, operator: true, expectedValue: true }, orderBy: { id: 'asc' } },
    },
  });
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
    const where = { id: endpointId, projectId, project: { ownerId } };
    const settings = pickSettings(data);
    const { intervalSeconds } = settings;
    if (intervalSeconds === undefined) {
      return await prisma.endpoint.update({ where, data: settings });
    }

    return await prisma.$transaction(async (tx) => {
      await tx.endpoint.updateMany({
        where: { ...where, intervalSeconds: { not: intervalSeconds } },
        data: { nextCheckAt: new Date(Date.now() + intervalSeconds * 1000) },
      });
      return tx.endpoint.update({ where, data: settings });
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
