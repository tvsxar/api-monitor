import { getPrismaClient } from '../database/db.js';
import type { NewCheckResult } from '../types/checkResult.js';

const prisma = getPrismaClient();

export function createCheckResult(data: NewCheckResult) {
  return prisma.checkResult.create({ data });
}

export function listCheckResults(ownerId: string, projectId: string, endpointId: string, limit: number) {
  return prisma.checkResult.findMany({
    where: { endpointId, endpoint: { projectId, project: { ownerId } } },
    orderBy: [{ checkedAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });
}

export async function deleteCheckResultsBefore(cutoff: Date) {
  const { count } = await prisma.checkResult.deleteMany({
    where: { checkedAt: { lt: cutoff } },
  });
  return count;
}
