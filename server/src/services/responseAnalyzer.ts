import type { AnalyzedField, FieldPath, ResponseAnalysis } from '../types/responseAnalysis.js';

export function getType(value: unknown) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function analyzeResponse(response: Record<string, unknown>): ResponseAnalysis {
  const fields = new Map<string, AnalyzedField>();

  function recordValue(value: unknown, path: FieldPath) {
    const type = getType(value);
    const key = JSON.stringify(path);
    const field: AnalyzedField = fields.get(key) ?? { path, types: [] };
    if (!field.types.includes(type)) field.types.push(type);
    if (value === true) field.sawTrue = true;
    fields.set(key, field);
    return field;
  }

  function visit(value: unknown, path: FieldPath) {
    const field = recordValue(value, path);

    if (Array.isArray(value)) {
      if (value.length === 0) field.hasEmptyArray = true;
      for (const item of value) {
        visit(item, [...path, null]);
      }
      return;
    }

    if (value === null || typeof value !== 'object') return;

    for (const [field, child] of Object.entries(value)) {
      visit(child, [...path, field]);
    }
  }

  for (const [field, value] of Object.entries(response)) {
    visit(value, [field]);
  }

  return [...fields.values()];
}
