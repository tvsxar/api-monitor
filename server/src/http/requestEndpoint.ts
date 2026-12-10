import { request as requestHttp, type IncomingMessage, type RequestOptions } from 'node:http';
import { request as requestHttps } from 'node:https';
import { blockedAddress, isAllowedEndpointUrl, lookupPublicAddress } from './publicAddress.js';

export async function requestEndpoint(url: URL, timeoutMs: number, headers?: Record<string, string>) {
  if (!isAllowedEndpointUrl(url)) return { error: 'blocked_destination', durationMs: 0 } as const;

  const start = performance.now();
  const signal = AbortSignal.timeout(timeoutMs);

  try {
    const response = await sendEndpointRequest(url, { signal, headers });
    const status = response.statusCode;
    response.destroy();
    if (!status) throw new Error('Missing HTTP status');
    return { status, durationMs: Math.round(performance.now() - start) };
  } catch (error) {
    return { error: requestError(error, signal), durationMs: Math.round(performance.now() - start) };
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
