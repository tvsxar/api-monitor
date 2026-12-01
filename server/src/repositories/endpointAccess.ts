import { getPrismaClient } from '../database/db.js';
import type { EndpointAccessData } from '../types/endpointAccess.js';

const prisma = getPrismaClient();

export function findOwnedEndpoint(ownerId: string, projectId: string, endpointId: string) {
  return prisma.endpoint.findUnique({
    where: { id: endpointId, projectId, project: { ownerId } },
    select: { id: true },
  });
}

export function upsertEndpointAccess(endpointId: string, settings: EndpointAccessData) {
  const { type, keyLocation, keyName, loginPath, encryptedCredentials } = settings;
  const data = { type, keyLocation, keyName, loginPath, encryptedCredentials };

  return prisma.endpointAccess.upsert({
    where: { endpointId },
    create: { endpointId, ...data },
    update: data,
    select: { type: true, keyLocation: true, keyName: true, loginPath: true },
  });
}

export async function deleteEndpointAccess(endpointId: string) {
  const { count } = await prisma.endpointAccess.deleteMany({ where: { endpointId } });
  return count > 0;
}
