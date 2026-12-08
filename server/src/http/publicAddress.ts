import { lookup } from 'node:dns';
import { BlockList, isIP, type LookupFunction } from 'node:net';

export const blockedAddress = new Error('Endpoint address is not allowed');

const blockedIpv4Ranges: [string, number][] = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4], ['168.63.129.16', 32],
];
const blockedIpv4 = new BlockList();
for (const [address, prefix] of blockedIpv4Ranges) blockedIpv4.addSubnet(address, prefix);

const globalIpv6 = new BlockList();
globalIpv6.addSubnet('2000::', 3, 'ipv6');
const blockedIpv6 = new BlockList();
blockedIpv6.addSubnet('2001::', 23, 'ipv6');
blockedIpv6.addSubnet('2001:db8::', 32, 'ipv6');
blockedIpv6.addSubnet('2002::', 16, 'ipv6');
blockedIpv6.addSubnet('3fff::', 20, 'ipv6');

function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blockedIpv4.check(address);
  return family === 6 && globalIpv6.check(address, 'ipv6') && !blockedIpv6.check(address, 'ipv6');
}

export const lookupPublicAddress: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { all: true }, (err, addresses) => {
    if (err) return callback(err, '');
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
      return callback(blockedAddress, '');
    }

    const [target] = addresses;
    if (options.all) return callback(null, [target]);
    callback(null, target.address, target.family);
  });
};

export function isAllowedEndpointUrl(url: URL) {
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  return (url.protocol === 'http:' || url.protocol === 'https:')
    && !url.username && !url.password
    && (!isIP(hostname) || isPublicAddress(hostname));
}
