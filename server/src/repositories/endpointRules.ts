import { getPrismaClient } from '../database/db.js';
import { Prisma, type EndpointRule } from '../generated/prisma/client.js';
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

export function listEndpointRules(endpointId: string) {
  return prisma.endpointRule.findMany({
    where: { endpointId },
    orderBy: { id: 'asc' },
  });
}

export function findEndpointRule(endpointId: string, ruleId: string) {
  return prisma.endpointRule.findUnique({ where: { id: ruleId, endpointId } });
}

export async function updateEndpointRule(endpointId: string, ruleId: string, rule: RuleSuggestion, previous?: EndpointRule) {
  const { path, operator, expectedValue } = rule;

  try {
    return await prisma.endpointRule.update({
      where: {
        id: ruleId,
        endpointId,
        operator: previous?.operator,
        path: previous && { equals: previous.path ?? Prisma.JsonNull },
        expectedValue: previous && { equals: previous.expectedValue ?? Prisma.JsonNull },
      },
      data: { path, operator, expectedValue },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null;
    throw error;
  }
}

export async function deleteEndpointRule(endpointId: string, ruleId: string) {
  const { count } = await prisma.endpointRule.deleteMany({ where: { id: ruleId, endpointId } });
  return count === 1;
}
