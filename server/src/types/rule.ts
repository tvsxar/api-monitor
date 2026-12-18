import type { z } from 'zod';
import type { ruleInput } from '../validation/rule.js';

export type RuleSuggestion = z.infer<typeof ruleInput>;

export type FailedRule = RuleSuggestion & {
  reason?: 'response_json_unavailable';
};
