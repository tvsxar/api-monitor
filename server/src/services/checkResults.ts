import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import type { CheckResult } from '../generated/prisma/client.js';
import { deleteCheckResultsBefore, listCheckResults } from '../repositories/checkResults.js';
import { findOwnedEndpoint } from '../repositories/endpoints.js';

const historyLimit = 50;
const retentionMs = 5 * 24 * 60 * 60 * 1000;

export function didCheckPass(result: Pick<CheckResult, 'actualStatus' | 'expectedStatus' | 'failedRules'>) {
  return result.actualStatus === result.expectedStatus
    && Array.isArray(result.failedRules)
    && result.failedRules.length === 0;
}

export async function getCheckHistory(ownerId: string, projectId: string, endpointId: string) {
  const endpoint = await findOwnedEndpoint(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();

  const results = await listCheckResults(ownerId, projectId, endpoint.id, historyLimit);
  return results.map((result) => ({
    ...result,
    passed: didCheckPass(result),
  }));
}

export function cleanupOldCheckResults() {
  const cutoff = new Date(Date.now() - retentionMs);
  return deleteCheckResultsBefore(cutoff);
}
