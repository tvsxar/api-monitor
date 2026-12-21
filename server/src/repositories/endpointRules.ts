import { getPrismaClient } from '../database/db.js';
import { Prisma } from '../generated/prisma/client.js';
import type { RuleSuggestion } from '../types/rule.js';

const prisma = getPrismaClient();

export async function createEndpointRule(endpointId: string, rule: RuleSuggestion) {
  const { path, operator, expectedValue } = rule;

  try {
    return await prisma.endpointRule.create({ data: { endpointId, path, operator, expectedValue } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') return null;
    throw error;
  }
}
