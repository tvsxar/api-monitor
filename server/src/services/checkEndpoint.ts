import { AppError } from '../errors/appError.js';
import type { EndpointAccess } from '../generated/prisma/client.js';
import { loginToEndpoint } from '../http/loginToEndpoint.js';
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
  const result = available.access?.type === 'LOGIN'
    ? await checkWithLogin(url, available.access, timeoutMs)
    : await requestEndpoint(url, timeoutMs, applyApiKey(url, available.access));

  await saveCheckResult({
    endpointId: id,
    checkedAt,
    durationMs: result.durationMs,
    expectedStatus,
    actualStatus: result.status ?? null,
    error: result.error ?? null,
  }, available.nextCheckAt);

  if (!scheduled && result.error === 'login_failed') {
    throw new AppError(502, 'Could not sign in to the endpoint.');
  }
  return { ...result, expectedStatus, passed: result.status === expectedStatus };
}

async function checkWithLogin(url: URL, access: EndpointAccess, timeoutMs: number) {
  const { loginPath, loginSessionType, loginTokenField } = access;
  if (!loginPath || !loginSessionType || (loginSessionType === 'TOKEN' && !loginTokenField)) {
    throw new CheckUnavailableError(409, 'Choose how the endpoint returns the login session.');
  }
  if (url.protocol !== 'https:') throw new AppError(400, 'Login checks require HTTPS.');

  const loginUrl = URL.parse(loginPath, url.origin);
  if (!loginUrl || loginUrl.origin !== url.origin) {
    throw new AppError(400, 'Login URL must stay on the project origin.');
  }
  const { email, password } = readCredentials(access.encryptedCredentials);
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError(400, 'Saved endpoint credentials are missing an email or password.');
  }

  const start = performance.now();
  const headers = await loginToEndpoint(
    loginUrl, url, { email, password }, { type: loginSessionType, tokenField: loginTokenField }, timeoutMs,
  ).catch(() => false as const);
  if (!headers) {
    return { status: undefined, error: 'login_failed', durationMs: Math.round(performance.now() - start) } as const;
  }
  return requestEndpoint(url, timeoutMs, headers);
}

function applyApiKey(url: URL, access: EndpointAccess | null) {
  if (!access) return;
  if (url.protocol !== 'https:') throw new AppError(400, 'API key checks require HTTPS.');

  const { keyName, keyLocation, encryptedCredentials } = access;
  if (!keyName || !keyLocation) throw new AppError(400, 'Missing API key settings.');
  const { key } = readCredentials(encryptedCredentials);
  if (typeof key !== 'string' || !key.trim()) {
    throw new AppError(400, 'Saved endpoint credentials are missing an API key.');
  }

  if (keyLocation === 'QUERY') {
    url.searchParams.set(keyName, key);
    return;
  }
  if (reservedHeaders.has(keyName.toLowerCase())) {
    throw new AppError(400, 'This header name is reserved for HTTP.');
  }
  return { [keyName]: key };
}

function readCredentials(encryptedCredentials: string) {
  let credentials: unknown;
  try {
    credentials = decryptEndpointCredentials(encryptedCredentials);
  } catch {
    throw new AppError(400, 'Could not decrypt endpoint credentials.');
  }
  if (!credentials || typeof credentials !== 'object' || Array.isArray(credentials)) {
    throw new AppError(400, 'Invalid saved endpoint credentials.');
  }
  return credentials as Record<string, unknown>;
}
