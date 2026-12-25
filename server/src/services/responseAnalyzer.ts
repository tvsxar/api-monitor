import { AppError } from '../errors/appError.js';
import type { AnalyzedField, FieldPath, ResponseAnalysis } from '../types/responseAnalysis.js';

const maxPathDepth = 32;
const maxFields = 500;

export function getType(value: unknown) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function analyzeResponse(response: unknown): ResponseAnalysis {
  const fields = new Map<string, AnalyzedField>();

  function recordValue(value: unknown, path: FieldPath) {
    const type = getType(value);
    const key = JSON.stringify(path);
    const existing = fields.get(key);
    if (!existing && fields.size >= maxFields) throw new AppError(422, 'The endpoint JSON has too many fields.');
    const field: AnalyzedField = existing ?? { path, types: [] };
    if (!field.types.includes(type)) field.types.push(type);
    if (value === true) field.sawTrue = true;
    fields.set(key, field);
    return field;
  }

  function visit(value: unknown, path: FieldPath) {
    if (path.length > maxPathDepth) throw new AppError(422, 'The endpoint JSON is nested too deeply.');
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

  if (response !== null && typeof response === 'object' && !Array.isArray(response)) {
    for (const [field, value] of Object.entries(response)) {
      visit(value, [field]);
    }
  } else {
    visit(response, []);
  }

  return [...fields.values()];
}
