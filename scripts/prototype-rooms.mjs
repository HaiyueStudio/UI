// Opt-in, ephemeral rooms. No project data is sent until a user creates or joins one.
import { parseWorkspace } from '../examples/prototype-project.js';

const rooms = new Map();
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const lifetime = 30 * 60 * 1000;
export function expireRooms(now = Date.now()) {
  for (const [key, room] of rooms) if (now - room.updated > lifetime) rooms.delete(key);
}
setInterval(expireRooms, 60000).unref();
export async function handleRoom(request, response) {
  const reply = (status, data) =>
    response
      .writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      .end(JSON.stringify(data));
  if (
    request.method !== 'POST' ||
    request.headers.origin !== 'http://' + request.headers.host ||
    request.headers['content-type'] !== 'application/json'
  )
    return reply(403, {});
  try {
    let size = 0;
    const chunks = [];
    for await (const bytes of request) {
      size += bytes.length;
      if (size > 5 * 1024 * 1024) return reply(413, {});
      chunks.push(bytes);
    }
    const { key, peer, name, point, revision, content, create, leave } = JSON.parse(Buffer.concat(chunks));
    if (
      typeof key !== 'string' || !uuid.test(key) ||
      typeof peer !== 'string' || !uuid.test(peer) ||
      (create !== undefined && typeof create !== 'boolean') ||
      (leave !== undefined && typeof leave !== 'boolean') ||
      (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1)) ||
      typeof name !== 'string' ||
      name.length > 40 ||
      (point && ![point.x, point.y, point.page].every(Number.isSafeInteger))
    )
      return reply(400, {});
    expireRooms();
    // A rejected write must leave the previous revision and snapshot intact.
    const previous = rooms.get(key);
    if (!create && !previous) return reply(404, {});
    if (content !== undefined && (create || revision === previous?.revision)) {
      if (leave || !content || content.project || content.versions || (previous && content.kind !== previous.content.kind)) {
        return reply(422, {});
      }
      try { parseWorkspace(content); }
      catch { return reply(422, {}); }
    }
    if (create) {
      if (rooms.has(key) || !content || rooms.size >= 24) return reply(409, {});
      rooms.set(key, { revision: 1, content, peers: new Map(), updated: Date.now() });
    }
    const room = rooms.get(key);
    if (!room) return reply(404, {});
    if (leave) {
      room.peers.delete(peer);
      return reply(200, {});
    }
    const now = Date.now();
    for (const [id, value] of room.peers) if (now - value.time > 5000) room.peers.delete(id);
    if (!room.peers.has(peer) && room.peers.size >= 16) return reply(429, {});
    room.peers.set(peer, { name, point: point && { page: point.page, x: point.x, y: point.y }, time: now });
    room.updated = now;
    const accepted = create || (!!content && revision === room.revision);
    if (accepted && !create) {
      room.content = content;
      room.revision++;
    }
    reply(200, {
      revision: room.revision,
      accepted,
      content: !accepted && room.revision !== revision ? room.content : undefined,
      peers: [...room.peers].filter(([id]) => id !== peer).map(([, v]) => v),
    });
  } catch {
    reply(400, {});
  }
}
