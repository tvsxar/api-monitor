import type { EndpointAccessType, EndpointKeyLocation } from '../generated/prisma/client.js';

export type EndpointAccessData = {
  type: EndpointAccessType;
  keyLocation: EndpointKeyLocation | null;
  keyName: string | null;
  loginPath: string | null;
  encryptedCredentials: string;
};

export type EndpointAccessInput =
  | { type: 'API_KEY'; keyLocation: EndpointKeyLocation; keyName: string; key: string }
  | { type: 'LOGIN'; loginPath: string; email: string; password: string };
