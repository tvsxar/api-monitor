import { z } from 'zod';

const path = z.array(z.string().nullable()).max(32);

export const ruleInput = z.discriminatedUnion('operator', [
  z.object({ path, operator: z.literal('type'), expectedValue: z.string() }),
  z.object({ path, operator: z.literal('equals'), expectedValue: z.boolean() }),
  z.object({ path, operator: z.literal('length_gt'), expectedValue: z.number() }),
]);
