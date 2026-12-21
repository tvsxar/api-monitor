import type { z } from 'zod';
import type { ruleInput, rulePatchInput } from '../validation/rule.js';

export type RuleSuggestion = z.infer<typeof ruleInput>;
export type RulePatch = z.infer<typeof rulePatchInput>;

export type FailedRule = RuleSuggestion & {
  reason?: 'response_json_unavailable';
};
