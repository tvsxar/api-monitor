import { z } from 'zod';

const path = z.array(z.string().nullable()).max(32);

export const ruleInput = z.discriminatedUnion('operator', [
  z.object({ path, operator: z.literal('type'), expectedValue: z.string() }),
  z.object({ path, operator: z.literal('equals'), expectedValue: z.boolean() }),
  z.object({ path, operator: z.literal('length_gt'), expectedValue: z.number() }),
]);

export const rulePatchInput = z.strictObject({
  path: path.optional(),
  operator: z.enum(['type', 'equals', 'length_gt']).optional(),
  expectedValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
}).refine(
  changes => Object.values(changes).some(value => value !== undefined),
  { message: 'Provide at least one rule field to update.' },
);
