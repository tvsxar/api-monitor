import type { EndpointAccessType, EndpointKeyLocation, EndpointLoginSessionType } from '../generated/prisma/client.js';
import type { z } from 'zod';
import type { endpointAccessInput } from '../validation/endpointAccess.js';

export type EndpointAccessData = {
  type: EndpointAccessType;
  keyLocation: EndpointKeyLocation | null;
  keyName: string | null;
  loginPath: string | null;
  loginSessionType?: EndpointLoginSessionType | null;
  loginTokenField?: string | null;
  encryptedCredentials: string;
};

export type EndpointAccessInput = z.infer<typeof endpointAccessInput>;

export type LoginSession = {
  type: EndpointLoginSessionType;
  tokenField: string | null;
};
