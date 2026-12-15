import { getPrismaClient } from '../database/db.js';
import type { EndpointAccessData } from '../types/endpointAccess.js';

const prisma = getPrismaClient();

export const endpointAccessFields = {
  type: true,
  keyLocation: true,
  keyName: true,
  loginPath: true,
  loginSessionType: true,
  loginTokenField: true,
} as const;

export function upsertEndpointAccess(endpointId: string, settings: EndpointAccessData) {
  return prisma.endpointAccess.upsert({
    where: { endpointId },
    create: { ...settings, endpointId },
    update: settings,
    select: endpointAccessFields,
  });
}

export async function deleteEndpointAccess(endpointId: string) {
  const { count } = await prisma.endpointAccess.deleteMany({ where: { endpointId } });
  return count > 0;
}
