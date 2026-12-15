import type { Prisma } from '../generated/prisma/client.js';

export type EndpointForCheck = {
  id: string;
  path: string;
  timeoutMs: number;
  expectedStatus: number;
  project: { baseUrl: string };
};

export type EndpointSettings = Pick<
  Prisma.EndpointCreateInput,
  'name' | 'path' | 'intervalSeconds' | 'timeoutMs' | 'expectedStatus'
>;
