import type { FieldPath } from './responseAnalysis.js';

export type TypeRule = {
  path: FieldPath;
  operator: 'type';
  expectedValue: string;
};

export type RuleSuggestion = TypeRule | {
  path: FieldPath;
  operator: 'length_gt';
  expectedValue: number;
} | {
  path: FieldPath;
  operator: 'equals';
  expectedValue: boolean;
};
