import { findDueEndpoints } from '../repositories/endpoints.js';
import { checkEndpoint, CheckUnavailableError } from '../services/checkEndpoint.js';
import type { EndpointForCheck } from '../types/endpoint.js';

const pollIntervalMs = 30_000;
const hourMs = 60 * 60 * 1000;
const maxChecksPerHour = 150;

export function startEndpointChecks() {
  let running = false;
  let currentHour = -1;
  const checksByOwner = new Map<string, number>();

  async function runChecks() {
    if (running) return;
    running = true;

    try {
      const now = new Date();
      const hour = Math.floor(now.getTime() / hourMs);
      if (hour !== currentHour) {
        currentHour = hour;
        checksByOwner.clear();
      }

      const ownersAtLimit = [...checksByOwner.keys()].filter((id) => checksByOwner.get(id) === maxChecksPerHour);
      const endpoints = await findDueEndpoints(now, ownersAtLimit);
      for (const endpoint of endpoints) {
        const { ownerId } = endpoint.project;
        const count = checksByOwner.get(ownerId) ?? 0;
        if (count >= maxChecksPerHour) continue;

        if (await runScheduledCheck(endpoint)) checksByOwner.set(ownerId, count + 1);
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
    return true;
  } catch (error) {
    if (error instanceof CheckUnavailableError) return false;
    console.error('Could not check endpoint:', endpoint.id, error);
    return true;
  }
}
