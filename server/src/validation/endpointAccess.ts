import { z } from 'zod';
import { endpointPath } from './endpoints.js';

const apiKeyInput = z.strictObject({
  type: z.literal('API_KEY'),
  keyLocation: z.enum(['HEADER', 'QUERY']),
  keyName: z.string().trim().min(1).max(100).regex(/^[^\x00-\x1f\x7f]+$/),
  key: z.string().min(1).max(2048).refine((value) => value.trim().length > 0, 'API key is required.'),
}).refine(
  ({ keyLocation, keyName }) => keyLocation !== 'HEADER' || /^[a-z0-9!#$%&'*+.^_\x60|~-]+$/i.test(keyName),
  { path: ['keyName'], message: 'Enter a valid header name.' },
).refine(
  ({ keyLocation, key }) => keyLocation !== 'HEADER' || /^[\x20-\x7e\x80-\xff]+$/.test(key),
  { path: ['key'], message: 'Enter a valid header value without line breaks.' },
);

const loginInput = z.strictObject({
  type: z.literal('LOGIN'),
  loginPath: endpointPath,
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(1024),
  loginSessionType: z.enum(['COOKIE', 'TOKEN']).optional(),
  loginTokenField: z.string().trim().min(1).max(100).optional(),
}).refine(({ loginSessionType, loginTokenField }) => {
  if (loginSessionType === 'TOKEN') return loginTokenField !== undefined;
  return loginTokenField === undefined;
}, { path: ['loginTokenField'], message: 'Enter a token field only when using token login.' });

export const endpointAccessInput = z.discriminatedUnion('type', [apiKeyInput, loginInput]);
