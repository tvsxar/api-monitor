import { AppError } from '../errors/appError.js';
import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import { findEndpointForRun } from '../repositories/endpoints.js';
import { checkEndpoint, isEndpointChecking } from './checkEndpoint.js';

const recentRuns = new Set<string>();
const cooldownMs = 5_000;

export async function runEndpoint(ownerId: string, projectId: string, endpointId: string) {
  const endpoint = await findEndpointForRun(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();
  if (endpoint.access) throw new AppError(409, 'Run Now currently supports endpoints without authentication.');

  if (isEndpointChecking(endpointId)) throw new AppError(409, 'This endpoint is already being checked.');
  if (recentRuns.has(ownerId)) throw new AppError(429, 'Wait a few seconds before running another check.');

  const check = checkEndpoint(endpoint, 'manual');
  recentRuns.add(ownerId);
  setTimeout(() => recentRuns.delete(ownerId), cooldownMs).unref();
  return check;
}
