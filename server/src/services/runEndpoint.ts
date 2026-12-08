import { AppError } from '../errors/appError.js';
import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import { requestEndpoint } from '../http/requestEndpoint.js';
import { createCheckResult } from '../repositories/checkResults.js';
import { findEndpointForRun } from '../repositories/endpoints.js';

const activeChecks = new Set<string>();
const recentRuns = new Set<string>();
const maxActiveChecks = 5;
const cooldownMs = 5_000;

export async function runEndpoint(ownerId: string, projectId: string, endpointId: string) {
  const endpoint = await findEndpointForRun(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();
  if (endpoint.access) throw new AppError(409, 'Run Now currently supports endpoints without authentication.');

  const { baseUrl, path, timeoutMs, expectedStatus } = endpoint;
  const projectUrl = URL.parse(baseUrl);
  const url = URL.parse(path, baseUrl);
  if (!url || url.origin !== projectUrl?.origin) {
    throw new AppError(400, 'Endpoint URL must stay on the project origin.');
  }

  if (activeChecks.has(endpointId)) throw new AppError(409, 'This endpoint is already being checked.');
  if (recentRuns.has(ownerId)) throw new AppError(429, 'Wait a few seconds before running another check.');
  if (activeChecks.size >= maxActiveChecks) throw new AppError(429, 'Too many checks are running. Try again shortly.');

  activeChecks.add(endpointId);
  recentRuns.add(ownerId);
  setTimeout(() => recentRuns.delete(ownerId), cooldownMs).unref();

  try {
    const checkedAt = new Date();
    const result = await requestEndpoint(url, timeoutMs);
    await createCheckResult({
      endpointId,
      checkedAt,
      durationMs: result.durationMs,
      expectedStatus,
      actualStatus: result.status ?? null,
      error: result.error ?? null,
    });
    return { ...result, expectedStatus, passed: result.status === expectedStatus };
  } finally {
    activeChecks.delete(endpointId);
  }
}
