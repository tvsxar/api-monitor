import { getPrismaClient } from '../database/db.js';
import type { NewCheckResult } from '../types/checkResult.js';

const prisma = getPrismaClient();

export function saveCheckResult(data: NewCheckResult, previousNextCheckAt: Date) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      UPDATE "endpoint"
      SET "nextCheckAt" = ${data.checkedAt}::timestamp + "intervalSeconds" * INTERVAL '1 second'
      WHERE "id" = ${data.endpointId} AND "nextCheckAt" = ${previousNextCheckAt}::timestamp
    `;
    return tx.checkResult.create({ data });
  });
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
