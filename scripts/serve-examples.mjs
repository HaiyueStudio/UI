import {handleRoom} from './prototype-rooms.mjs';
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, resolve, sep } from 'node:path';

const lan = process.argv.includes('--lan');
function lanAddress() {
  const addresses = Object.values(networkInterfaces()).flat();
  const match = addresses.find(entry => entry?.family === 'IPv4' && !entry.internal &&
    /^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(entry.address));
  if (!match) throw new Error('No private IPv4 address found. Set HAIYUE_EXAMPLES_HOST to your LAN address.');
  return match.address;
}
const host = process.env.HAIYUE_EXAMPLES_HOST ?? (lan ? lanAddress() : '127.0.0.1');
const port = Number(process.env.HAIYUE_EXAMPLES_PORT ?? 4173);
// Only serve the published site when sharing examples with another device.
const root = resolve(lan ? '.artifacts/pages' : '.');
const mimeTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);

const server = createServer((request, response) => {
  const authority = request.headers.host ?? `${host}:${port}`;
  const requestUrl = new URL(request.url ?? '/', `http://${authority}`);
  if(requestUrl.pathname==='/__prototype-room')return handleRoom(request,response);
  if (requestUrl.pathname === '/') {
    response.writeHead(302, { Location: '/examples/' });
    response.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  let filePath = resolve(root, `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    if (statSync(filePath).isDirectory()) filePath = resolve(filePath, 'index.html');
    const file = statSync(filePath);
    if (!file.isFile()) throw new Error('Not a file');
    response.writeHead(200, {
      'Content-Type': mimeTypes.get(extname(filePath)) ?? 'application/octet-stream',
      'Content-Length': file.size,
      'Cache-Control': 'no-store',
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
});

server.listen(port, host, () => {
  console.log(`Haiyue UI examples: http://${host}:${port}/`);
});
