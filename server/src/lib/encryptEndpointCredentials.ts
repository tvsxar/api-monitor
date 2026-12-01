import { createCipheriv, randomBytes } from 'node:crypto';

export function encryptEndpointCredentials(credentials: object) {
  const keyHex = process.env.ENDPOINT_ACCESS_ENCRYPTION_KEY;
  if (!keyHex || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error('ENDPOINT_ACCESS_ENCRYPTION_KEY must be a 32-byte key in hex format');
  }

  const key = Buffer.from(keyHex, 'hex');
  const nonce = randomBytes(12);
  const json = JSON.stringify(credentials);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);

  const encrypted = cipher.update(json, 'utf8');
  const finalBytes = cipher.final();
  const authTag = cipher.getAuthTag();
  const ciphertext = Buffer.concat([encrypted, finalBytes]);

  return [
    nonce.toString('base64url'),
    authTag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join('.');
}
