import type { FailedRule } from './rule.js';

export type NewCheckResult = {
  endpointId: string;
  checkedAt: Date;
  durationMs: number;
  expectedStatus: number;
  actualStatus: number | null;
  error: string | null;
  failedRules?: FailedRule[];
};
