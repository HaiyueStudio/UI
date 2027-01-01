import { formatVersion, newWorkspaceId, parseWorkspace, workspaceDocument } from './prototype-project.js';
const snapshot = (workspace) => ({ ...workspaceDocument(workspace), kind: workspace.kind, version: formatVersion });
function stamp({ current, ...content }) {
  return JSON.stringify(content);
}
export function initializeCollaboration({ board, state, open, apply, indicator, refresh }) {
  const peer = newWorkspaceId();
  let room, point;
  let name = '编辑者 ' + peer.slice(0, 4);
  function message(text) {
    indicator.hidden = !text;
    indicator.textContent = text;
  }
  board.addEventListener('pointermove', (e) => {
    if (!room) return;
    const rect = board.getBoundingClientRect();
    point = {
      page: state().page.id,
      x: Math.round((e.clientX - rect.left) / state().zoom),
      y: Math.round((e.clientY - rect.top) / state().zoom),
    };
  });
  board.addEventListener('pointerleave', () => {
    point = undefined;
  });
  function cursors(peers = []) {
    board.querySelectorAll(':scope > .prototype-peer').forEach((n) => n.remove());
    if (!state().editing) return;
    for (const { name, point: p } of peers) {
      if (!p || p.page !== state().page.id || p.x < 0 || p.x > board.offsetWidth || p.y < 0 || p.y > board.offsetHeight)
        continue;
      const el = document.createElement('span');
      el.className = 'prototype-peer';
      el.textContent = '↖ ' + name;
      Object.assign(el.style, { left: p.x + 'px', top: p.y + 'px' });
      board.append(el);
    }
  }
  async function post(key, body, signal) {
    const timeout = AbortSignal.timeout(8000);
    const response = await fetch('/__prototype-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peer, key, name, point, ...body }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok)
      throw Error(
        response.status === 422 ? '项目格式无效，已保留房间中的上一版本' :
        response.status === 413
          ? '协作内容超过 5 MB'
          : response.status === 404
            ? '未找到房间，请检查房间码和示例服务器'
            : '无法连接协作服务，请检查房间或稍后重试',
      );
    return response.json();
  }
  function leave() {
    cancelJoin();
    if (room) {
      room.controller.abort();
      clearTimeout(room.timer);
      post(room.key, { leave: true }).catch(() => {});
    }
    room = undefined;
    point = undefined;
    message('');
    cursors();
  }
  function incoming(project) {
    if (project.kind !== state().workspace.kind) throw Error('协作模板不一致');
    apply(project);
  }
  async function sync(active) {
    if (active !== room || active.conflict) return;
    if (active.project !== state().workspace) {
      leave();
      return;
    }
    try {
      const { revision, manipulating } = state();
      // A move or resize mutates the live objects before the history commit.
      // Never broadcast an intermediate position, including a cancelled drag.
      if (manipulating) return;
      const local = snapshot(active.project);
      const sent = active.savedEdit === revision ? active.base : stamp(local);
      const pending = active.unacknowledged;
      // After a transport failure, ask the room what arrived before sending
      // another snapshot against the same revision.
      if (sent !== active.base && !pending) active.unacknowledged = { sent, revision };
      const result = await post(active.key, {
        revision: active.revision,
        content: !pending && sent !== active.base ? local : undefined,
      }, active.controller.signal);
      if (active !== room) return;
      cursors(result.peers);
      if (result.content) {
        const current = state();
        if (current.manipulating) return;
        const latest = revision === current.revision ? sent : stamp(snapshot(active.project));
        const next = parseWorkspace(result.content);
        // The room echoes the submitted JSON. Compare that representation before
        // parsing reorders fields. A lost acknowledgement must not discard later edits.
        const remote = stamp(result.content);
        if (pending && result.revision === active.revision + 1 && remote === pending.sent) {
          active.base = pending.sent;
          active.savedEdit = pending.revision;
        } else if (remote !== latest && stamp(snapshot(next)) !== latest) {
          if (latest !== active.base) {
            active.conflict = result;
            message('存在冲突 · 处理');
            refresh();
            return;
          }
          if (current.busy || current.reviewing) return;
          incoming(next);
          active.base = stamp(snapshot(active.project));
          active.savedEdit = state().revision;
        } else {
          active.base = latest;
          active.savedEdit = current.revision;
        }
      } else if (result.accepted || (!pending && sent === active.base)) {
        active.base = sent;
        active.savedEdit = revision;
      }
      active.unacknowledged = undefined;
      active.revision = result.revision;
      indicator.removeAttribute('title');
      message('协作中 · ' + (result.peers.length + 1) + ' 人');
    } catch (error) {
      if (active === room) {
        indicator.title = error.message;
        message('同步暂停 · 自动重试');
      }
    } finally {
      if (active === room && !active.conflict) active.timer = setTimeout(() => sync(active), 500);
    }
  }
  let pending;
  function cancelJoin() {
    pending?.abort();
    pending = undefined;
  }
  async function join(key, author) {
    if (pending || room) return;
    const controller = new AbortController();
    pending = controller;
    const { workspace: initial, revision } = state();
    try {
      name = author.trim() || name;
      const create = !key;
      key ||= newWorkspaceId();
      const content = create ? snapshot(initial) : undefined;
      const base = create && stamp(content);
      const result = await post(key, { create, content }, controller.signal);
      if (controller.signal.aborted || initial !== state().workspace) return;
      pending = undefined;
      if (!create) {
        const next = parseWorkspace(result.content);
        open({ ...next, id: newWorkspaceId(), name: '协作副本 ' + key.slice(0, 6), versions: undefined });
      }
      room = {
        controller,
        key,
        revision: result.revision,
        project: state().workspace,
        base: base || stamp(snapshot(state().workspace)),
        savedEdit: create ? revision : state().revision,
      };
      refresh();
      sync(room);
    } catch (error) {
      if (!controller.signal.aborted) throw error;
    } finally {
      if (pending === controller) pending = undefined;
    }
  }
  function resolve(accept) {
    const remote = room.conflict;
    if (accept) incoming(parseWorkspace(remote.content));
    room.revision = remote.revision;
    room.base = accept ? stamp(snapshot(room.project)) : undefined;
    room.savedEdit = accept ? state().revision : undefined;
    room.unacknowledged = undefined;
    room.conflict = undefined;
    refresh();
    sync(room);
  }
  window.addEventListener('pagehide', leave);
  return {
    leave,
    cancelJoin,
    join,
    resolve,
    get active() {
      return room;
    },
    get name() {
      return name;
    },
  };
}
