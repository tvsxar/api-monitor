import { cleanupOldCheckResults } from '../services/checkResults.js';

const oneDayMs = 24 * 60 * 60 * 1000;

export function startCheckResultsCleanup() {
  runCleanup();
  setInterval(runCleanup, oneDayMs).unref();
}

function runCleanup() {
  cleanupOldCheckResults().catch(() => {
    console.error('Could not clean up old check results.');
  });
}
