import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function getEncryptionKey() {
  const keyHex = process.env.ENDPOINT_ACCESS_ENCRYPTION_KEY;
  if (!keyHex || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error('ENDPOINT_ACCESS_ENCRYPTION_KEY must be a 32-byte key in hex format');
  }

  return Buffer.from(keyHex, 'hex');
}

export function encryptEndpointCredentials(credentials: object) {
  const key = getEncryptionKey();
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

export function decryptEndpointCredentials(value: string): unknown {
  const parts = value.split('.');
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) {
    throw new Error('Invalid encrypted endpoint credentials');
  }

  const [nonce, authTag, ciphertext] = parts.map((part) => Buffer.from(part, 'base64url'));
  if (nonce.length !== 12 || authTag.length !== 16) {
    throw new Error('Invalid encrypted endpoint credentials');
  }

  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(), nonce);
  decipher.setAuthTag(authTag);

  const json = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  return JSON.parse(json);
}
