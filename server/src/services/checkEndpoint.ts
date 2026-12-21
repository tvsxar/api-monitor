import { AppError } from '../errors/appError.js';
import type { EndpointAccess } from '../generated/prisma/client.js';
import { loginToEndpoint } from '../http/loginToEndpoint.js';
import { requestEndpoint } from '../http/requestEndpoint.js';
import { decryptEndpointCredentials } from '../lib/encryptEndpointCredentials.js';
import { saveCheckResult } from '../repositories/checkResults.js';
import { findAvailableEndpoint } from '../repositories/endpoints.js';
import type { EndpointForCheck, EndpointWithAccess } from '../types/endpoint.js';
import type { FailedRule, RuleSuggestion } from '../types/rule.js';
import { ruleInput } from '../validation/rule.js';
import { didCheckPass } from './checkResults.js';
import { checkRule } from './ruleEngine.js';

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
  return withEndpointCheck(endpoint, url => performCheck(endpoint, url, mode === 'scheduled'));
}

export function readEndpointSample(endpoint: EndpointWithAccess) {
  return withEndpointCheck(endpoint, url => requestWithAccess(url, endpoint.access, endpoint.timeoutMs, true));
}

function withEndpointCheck<T>(endpoint: EndpointForCheck, run: (url: URL) => Promise<T>) {
  const { id, path, project } = endpoint;
  const projectUrl = URL.parse(project.baseUrl);
  const url = URL.parse(path, project.baseUrl);
  if (!url || url.origin !== projectUrl?.origin) {
    throw new AppError(400, 'Endpoint URL must stay on the project origin.');
  }

  if (isEndpointChecking(id)) throw new CheckUnavailableError(409, 'This endpoint is already being checked.');
  if (activeChecks.size >= maxActiveChecks) throw new CheckUnavailableError(429, 'Too many checks are running. Try again shortly.');

  activeChecks.add(id);
  return run(url).finally(() => {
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
  const rules = available.rules.map(rule => ruleInput.parse(rule));
  const { json, ...result } = await requestWithAccess(url, available.access, timeoutMs, rules.length > 0);
  const failedRules = result.status === undefined ? [] : findFailedRules(json, rules);

  const saved = await saveCheckResult({
    endpointId: id,
    checkedAt,
    durationMs: result.durationMs,
    expectedStatus,
    actualStatus: result.status ?? null,
    error: result.error ?? null,
    failedRules,
  }, available.nextCheckAt);

  if (!scheduled && result.error === 'login_failed') {
    throw new AppError(502, 'Could not sign in to the endpoint.');
  }
  return { ...result, expectedStatus, failedRules: saved.failedRules, passed: didCheckPass(saved) };
}

async function requestWithAccess(url: URL, access: EndpointAccess | null, timeoutMs: number, readJson: boolean) {
  if (access?.type === 'LOGIN') return checkWithLogin(url, access, timeoutMs, readJson);
  return requestEndpoint(url, timeoutMs, applyApiKey(url, access), readJson);
}

function findFailedRules(json: unknown, rules: RuleSuggestion[]): FailedRule[] {
  if (json === undefined) {
    return rules.map(rule => ({ ...rule, reason: 'response_json_unavailable' }));
  }
  return rules.filter(rule => !checkRule(json, rule));
}

async function checkWithLogin(url: URL, access: EndpointAccess, timeoutMs: number, readJson: boolean) {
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
    return { status: undefined, json: undefined, error: 'login_failed', durationMs: Math.round(performance.now() - start) } as const;
  }
  return requestEndpoint(url, timeoutMs, headers, readJson);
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
