import { get as getHttp } from 'node:http';
import { get as getHttps } from 'node:https';
import { blockedAddress, isAllowedEndpointUrl, lookupPublicAddress } from './publicAddress.js';

export async function requestEndpoint(url: URL, timeoutMs: number, headers?: Record<string, string>) {
  if (!isAllowedEndpointUrl(url)) return { error: 'blocked_destination', durationMs: 0 } as const;

  const start = performance.now();
  const signal = AbortSignal.timeout(timeoutMs);

  try {
    const status = await getStatus(url, signal, headers);
    if (!status) throw new Error('Missing HTTP status');
    return { status, durationMs: Math.round(performance.now() - start) };
  } catch (error) {
    return { error: requestError(error, signal), durationMs: Math.round(performance.now() - start) };
  }
}

function getStatus(url: URL, signal: AbortSignal, headers?: Record<string, string>) {
  const get = url.protocol === 'https:' ? getHttps : getHttp;

  return new Promise<number | undefined>((resolve, reject) => {
    const req = get(url, { agent: false, lookup: lookupPublicAddress, signal, headers }, (res) => {
      resolve(res.statusCode);
      res.destroy();
    });
    req.once('upgrade', (res, socket) => {
      resolve(res.statusCode);
      socket.destroy();
    });
    req.once('error', reject);
  });
}

function requestError(error: unknown, signal: AbortSignal) {
  if (error === blockedAddress) return 'blocked_destination';
  if (signal.aborted) return 'timeout';
  return 'network_error';
}
