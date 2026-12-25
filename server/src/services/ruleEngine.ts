import type { RuleSuggestion } from '../types/rule.js';
import { getType } from './responseAnalyzer.js';

export function checkRule(response: unknown, rule: RuleSuggestion): boolean {
  function checkStep(value: unknown, index: number): boolean {
    if (value === undefined) return false;
    if (index === rule.path.length) return matchesRule(value, rule);

    const field = rule.path[index];
    if (field === null) {
      return Array.isArray(value) && value.every(item => checkStep(item, index + 1));
    }

    return checkStep(findValueAtPath(value, [field]), index + 1);
  }

  return checkStep(response, 0);
}

function matchesRule(value: unknown, rule: RuleSuggestion): boolean {
  const { operator, expectedValue } = rule;
  switch (operator) {
    case 'type':
      return getType(value) === expectedValue;
    case 'equals':
      return value === expectedValue;
    case 'length_gt':
      return Array.isArray(value) && value.length > expectedValue;
  }
}

export function findValueAtPath(response: unknown, path: readonly string[]): unknown {
  let value = response;

  for (const field of path) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return undefined;
    }

    if (!Object.hasOwn(value, field)) return undefined;

    const object = value as Record<string, unknown>;
    value = object[field];
  }

  return value;
}
