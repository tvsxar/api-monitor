import { AppError } from '../errors/appError.js';
import { requestEndpoint } from '../http/requestEndpoint.js';
import { saveCheckResult } from '../repositories/checkResults.js';
import { findAvailableEndpoint } from '../repositories/endpoints.js';
import type { EndpointForCheck } from '../types/endpoint.js';

export class CheckUnavailableError extends AppError {}

const activeChecks = new Set<string>();
const maxActiveChecks = 5;

export function isEndpointChecking(endpointId: string) {
  return activeChecks.has(endpointId);
}

export function checkEndpoint(endpoint: EndpointForCheck, mode: 'manual' | 'scheduled') {
  const { id, path, project } = endpoint;
  const projectUrl = URL.parse(project.baseUrl);
  const url = URL.parse(path, project.baseUrl);
  if (!url || url.origin !== projectUrl?.origin) {
    throw new AppError(400, 'Endpoint URL must stay on the project origin.');
  }

  if (isEndpointChecking(id)) throw new CheckUnavailableError(409, 'This endpoint is already being checked.');
  if (activeChecks.size >= maxActiveChecks) throw new CheckUnavailableError(429, 'Too many checks are running. Try again shortly.');

  activeChecks.add(id);
  return performCheck(endpoint, url, mode === 'scheduled').finally(() => {
    activeChecks.delete(id);
  });
}

async function performCheck(endpoint: EndpointForCheck, url: URL, scheduled: boolean) {
  const { id, timeoutMs, expectedStatus } = endpoint;
  const checkedAt = new Date();
  const available = await findAvailableEndpoint(id, checkedAt, scheduled);
  if (!available) {
    throw new CheckUnavailableError(409, 'This endpoint is no longer available for this check.');
  }
  const result = await requestEndpoint(url, timeoutMs);

  await saveCheckResult({
    endpointId: id,
    checkedAt,
    durationMs: result.durationMs,
    expectedStatus,
    actualStatus: result.status ?? null,
    error: result.error ?? null,
  }, available.nextCheckAt);

  return { ...result, expectedStatus, passed: result.status === expectedStatus };
}
