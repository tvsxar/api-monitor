import { AppError } from '../errors/appError.js';
import { findDueEndpoints } from '../repositories/endpoints.js';
import { checkEndpoint } from '../services/checkEndpoint.js';
import type { EndpointForCheck } from '../types/endpoint.js';

const pollIntervalMs = 30_000;

export function startEndpointChecks() {
  let running = false;

  async function runChecks() {
    if (running) return;
    running = true;

    try {
      const endpoints = await findDueEndpoints(new Date());
      for (const endpoint of endpoints) {
        await runScheduledCheck(endpoint);
      }
    } catch (error) {
      console.error('Could not load endpoints due for checks:', error);
    } finally {
      running = false;
    }
  }

  runChecks();
  setInterval(runChecks, pollIntervalMs).unref();
}

async function runScheduledCheck(endpoint: EndpointForCheck) {
  try {
    await checkEndpoint(endpoint, 'scheduled');
  } catch (error) {
    if (error instanceof AppError && (error.statusCode === 409 || error.statusCode === 429)) return;
    console.error('Could not check endpoint:', endpoint.id, error);
  }
}
