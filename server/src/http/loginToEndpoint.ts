import type { IncomingMessage } from 'node:http';
import { CookieJar } from 'tough-cookie';
import { blockedAddress, isAllowedEndpointUrl } from './publicAddress.js';
import { sendEndpointRequest } from './requestEndpoint.js';

type LoginSession = { type: 'COOKIE' | 'TOKEN'; tokenField: string | null };

export async function loginToEndpoint(
  loginUrl: URL,
  endpointUrl: URL,
  credentials: { email: string; password: string },
  session: LoginSession,
  timeoutMs: number,
): Promise<Record<string, string> | false> {
  if (loginUrl.protocol !== 'https:' || loginUrl.origin !== endpointUrl.origin
    || !isAllowedEndpointUrl(loginUrl) || !isAllowedEndpointUrl(endpointUrl)) {
    throw new Error('Login and endpoint must use HTTPS on the same allowed origin.');
  }

  const body = JSON.stringify(credentials);
  const signal = AbortSignal.timeout(timeoutMs);
  let response: IncomingMessage | undefined;

  try {
    response = await sendEndpointRequest(loginUrl, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, body);

    const status = response.statusCode ?? 0;
    const cookieRedirect = session.type === 'COOKIE' && status === 302;
    if (!cookieRedirect && (status < 200 || status >= 300)) return false;

    if (session.type === 'COOKIE') {
      const cookie = readCookies(response.headers['set-cookie'] ?? [], loginUrl, endpointUrl);
      return cookie ? { Cookie: cookie } : false;
    }

    if (!session.tokenField) return false;
    const token = await readLoginToken(response, session.tokenField);
    return token ? { Authorization: `Bearer ${token}` } : false;
  } catch (error) {
    if (signal.aborted) throw new Error('Login request timed out.');
    if (error === blockedAddress) throw new Error('Login destination is blocked.');
    if (error instanceof SyntaxError) return false;
    throw new Error('Login request failed.');
  } finally {
    response?.destroy();
  }
}

async function readLoginToken(response: IncomingMessage, field: string) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > 64 * 1024) return;
    chunks.push(chunk);
  }

  const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!data || typeof data !== 'object' || !Object.hasOwn(data, field)) return;

  const token = (data as Record<string, unknown>)[field];
  if (typeof token === 'string' && /^[A-Za-z0-9._~+\/-]+=*$/.test(token)) return token;
}

function readCookies(values: string[], loginUrl: URL, endpointUrl: URL) {
  const cookies = new CookieJar();
  for (const value of values) {
    cookies.setCookieSync(value, loginUrl.href, { ignoreError: true });
  }
  return cookies.getCookieStringSync(endpointUrl.href);
}
