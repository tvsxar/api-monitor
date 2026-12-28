import { AppError } from '../errors/appError.js';
import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import { findEndpointForRun } from '../repositories/endpoints.js';
import type { EndpointWithAccess } from '../types/endpoint.js';
import { checkEndpoint, isEndpointChecking, readEndpointSample } from './checkEndpoint.js';
import { analyzeResponse } from './responseAnalyzer.js';
import { generateRules } from './ruleGenerator.js';

const recentRuns = new Set<string>();
const cooldownMs = 5_000;

export function runEndpoint(ownerId: string, projectId: string, endpointId: string) {
  return runManually(ownerId, projectId, endpointId, endpoint => checkEndpoint(endpoint, 'manual'));
}

export function suggestEndpointRules(ownerId: string, projectId: string, endpointId: string) {
  return runManually(ownerId, projectId, endpointId, async endpoint => {
    const result = await readEndpointSample(endpoint);
    if (result.error === 'timeout') throw new AppError(504, 'The endpoint did not respond in time.');
    if (result.error === 'login_failed') throw new AppError(502, 'Could not sign in to the endpoint.');
    if (result.status === undefined) throw new AppError(502, 'Could not get a response from the endpoint.');

    if (result.status !== endpoint.expectedStatus) {
      throw new AppError(422, `The endpoint returned HTTP ${result.status}. Expected HTTP ${endpoint.expectedStatus}.`);
    }
    if (result.json === undefined) throw new AppError(422, 'The endpoint did not return readable JSON within 256 KB.');

    return generateRules(analyzeResponse(result.json));
  });
}

async function runManually<T>(
  ownerId: string,
  projectId: string,
  endpointId: string,
  run: (endpoint: EndpointWithAccess) => Promise<T>,
) {
  const endpoint = await findEndpointForRun(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();

  if (isEndpointChecking(endpointId)) throw new AppError(409, 'This endpoint is already being checked.');
  if (recentRuns.has(ownerId)) throw new AppError(429, 'Wait a few seconds before running another check.');

  const check = run(endpoint);
  recentRuns.add(ownerId);
  setTimeout(() => recentRuns.delete(ownerId), cooldownMs).unref();
  return check;
}
