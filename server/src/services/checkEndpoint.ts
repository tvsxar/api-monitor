import { AppError } from '../errors/appError.js';
import type { EndpointAccess } from '../generated/prisma/client.js';
import { requestEndpoint } from '../http/requestEndpoint.js';
import { decryptEndpointCredentials } from '../lib/encryptEndpointCredentials.js';
import { saveCheckResult } from '../repositories/checkResults.js';
import { findAvailableEndpoint } from '../repositories/endpoints.js';
import type { EndpointForCheck } from '../types/endpoint.js';

export class CheckUnavailableError extends AppError {}

const activeChecks = new Set<string>();
const maxActiveChecks = 5;
const reservedHeaders = new Set([
  'host', 'connection', 'content-length', 'transfer-encoding', 'upgrade', 'expect', 'trailer', 'te',
]);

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
  const headers = applyEndpointAccess(url, available.access);
  const result = await requestEndpoint(url, timeoutMs, headers);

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

function applyEndpointAccess(url: URL, access: EndpointAccess | null) {
  if (!access) return;
  if (access.type === 'LOGIN') {
    throw new CheckUnavailableError(409, 'Checks with login are not supported yet.');
  }
  if (url.protocol !== 'https:') throw new AppError(400, 'API key checks require HTTPS.');

  const { keyName, keyLocation, encryptedCredentials } = access;
  if (!keyName || !keyLocation) throw new AppError(400, 'Missing API key settings.');
  const key = readApiKey(encryptedCredentials);

  if (keyLocation === 'QUERY') {
    url.searchParams.set(keyName, key);
    return;
  }
  if (reservedHeaders.has(keyName.toLowerCase())) {
    throw new AppError(400, 'This header name is reserved for HTTP.');
  }
  return { [keyName]: key };
}

function readApiKey(encryptedCredentials: string) {
  let credentials: unknown;
  try {
    credentials = decryptEndpointCredentials(encryptedCredentials);
  } catch {
    throw new AppError(400, 'Could not decrypt endpoint credentials.');
  }
  if (!credentials || typeof credentials !== 'object' || !('key' in credentials)
    || typeof credentials.key !== 'string' || !credentials.key.trim()) {
    throw new AppError(400, 'Saved endpoint credentials are missing an API key.');
  }
  return credentials.key;
}
