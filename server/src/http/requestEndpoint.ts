import { request as requestHttp, type IncomingMessage, type RequestOptions } from 'node:http';
import { request as requestHttps } from 'node:https';
import { blockedAddress, isAllowedEndpointUrl, lookupPublicAddress } from './publicAddress.js';

const maxCheckBodyBytes = 256 * 1024;

export async function requestEndpoint(
  url: URL,
  timeoutMs: number,
  headers?: Record<string, string>,
  readJson = false,
) {
  if (!isAllowedEndpointUrl(url)) return { error: 'blocked_destination', durationMs: 0 } as const;

  const start = performance.now();
  const signal = AbortSignal.timeout(timeoutMs);

  let response: IncomingMessage | undefined;
  try {
    response = await sendEndpointRequest(url, { signal, headers });
    const status = response.statusCode;
    if (!status) throw new Error('Missing HTTP status');
    const durationMs = Math.round(performance.now() - start);
    const json = readJson && status >= 200 ? await readResponseJson(response, maxCheckBodyBytes) : undefined;
    return { status, durationMs, json };
  } catch (error) {
    return { error: requestError(error, signal), durationMs: Math.round(performance.now() - start) };
  } finally {
    response?.destroy();
  }
}

export async function readResponseJson(response: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > maxBytes) return;
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return undefined;
  }
}

export function sendEndpointRequest(url: URL, options: RequestOptions, body?: string) {
  const request = url.protocol === 'https:' ? requestHttps : requestHttp;

  return new Promise<IncomingMessage>((resolve, reject) => {
    const req = request(url, { ...options, agent: false, lookup: lookupPublicAddress }, resolve);
    req.once('upgrade', (response, socket) => {
      socket.destroy();
      resolve(response);
    });
    req.once('error', reject);
    req.once('close', () => reject(new Error('Endpoint connection closed.')));
    req.end(body);
  });
}

function requestError(error: unknown, signal: AbortSignal) {
  if (error === blockedAddress) return 'blocked_destination';
  if (signal.aborted) return 'timeout';
  return 'network_error';
}
