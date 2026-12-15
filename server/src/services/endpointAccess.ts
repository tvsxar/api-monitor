import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import { encryptEndpointCredentials } from '../lib/encryptEndpointCredentials.js';
import { deleteEndpointAccess, upsertEndpointAccess } from '../repositories/endpointAccess.js';
import { findOwnedEndpoint } from '../repositories/endpoints.js';
import type { EndpointAccessInput } from '../types/endpointAccess.js';

export async function saveEndpointAccess(ownerId: string, projectId: string, endpointId: string, input: EndpointAccessInput) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);

  if (input.type === 'API_KEY') {
    return upsertEndpointAccess(endpointId, {
      type: input.type,
      keyLocation: input.keyLocation,
      keyName: input.keyName,
      loginPath: null,
      loginSessionType: null,
      loginTokenField: null,
      encryptedCredentials: encryptEndpointCredentials({ key: input.key }),
    });
  }

  return upsertEndpointAccess(endpointId, {
    type: input.type,
    keyLocation: null,
    keyName: null,
    loginPath: input.loginPath,
    loginSessionType: input.loginSessionType,
    loginTokenField: input.loginSessionType === 'COOKIE' ? null : input.loginTokenField,
    encryptedCredentials: encryptEndpointCredentials({ email: input.email, password: input.password }),
  });
}

export async function removeEndpointAccess(ownerId: string, projectId: string, endpointId: string) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);
  await deleteEndpointAccess(endpointId);
}

async function requireOwnedEndpoint(ownerId: string, projectId: string, endpointId: string) {
  const endpoint = await findOwnedEndpoint(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();
}
