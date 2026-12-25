import type { ResponseAnalysis } from '../types/responseAnalysis.js';
import type { RuleSuggestion } from '../types/rule.js';

export function generateRules(fields: ResponseAnalysis) {
  const suggestions: RuleSuggestion[] = [];

  for (const { path, types, hasEmptyArray, sawTrue } of fields) {
    if (types.length !== 1) continue;

    const type = types[0];
    suggestions.push({ path, operator: 'type', expectedValue: type });

    if (type === 'array' && !hasEmptyArray) {
      suggestions.push({ path, operator: 'length_gt', expectedValue: 0 });
    }

    if (path.length === 1 && path[0] === 'success' && sawTrue) {
      suggestions.push({ path, operator: 'equals', expectedValue: true });
    }
  }

  return suggestions;
}
