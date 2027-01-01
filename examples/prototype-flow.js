import { activeBinding } from './prototype-data.js';
import { panels } from './prototype-containers.js';
import { prototypeDevices } from './prototype-layout.js';
import { pageLabel, startPrototypePage, visiblePrototypeBlocks } from './prototype-presentation.js';

const devices = Object.keys(prototypeDevices);

export function prototypeFlowEdges(workspace, visible = visiblePrototypeBlocks(workspace)) {
  const byId = new Map(workspace.pages.map(page => [page.id, page]));
  const edges = [];
  for (const { page, block, source, local, tabPage, activeOn } of visible) {
    if (!local) {
      edges.push({ page, source, label: block.title, targetLabel: '复用区块来源不可用', broken: true, activeOn });
      continue;
    }
    const label = block.action?.label || block.title;
    function link(action, label, prefix = '') {
      const target = byId.get(action.page);
      const broken = !target || Boolean(target.overlay) !== (action.type === 'overlay');
      edges.push({ page, source, label, target: broken ? undefined : target,
        targetLabel: broken ? '目标 #' + action.page + ' 不存在或类型已变更' : prefix + pageLabel(target), broken, activeOn });
    }
    for (const event of block.events??[]) for (const step of event.steps) {
      if (step.type==='page' || step.type==='overlay') link(step,block.title);
    }
    const action = block.type === 'instance' ? undefined : block.action;
    if (action?.type === 'page' || action?.type === 'overlay') link(action, label);
    else if (action?.type === 'tab') {
      const targetBlock = local.byId.get(action.target);
      const tab = targetBlock?.type === 'tabs' ? targetBlock : undefined;
      const label = tab && panels(tab).find(([key]) => key === action.region)?.[1];
      const broken = !label || !activeOn.every(device => local.visibility.get(tab.id).includes(device));
      edges.push({ page, source, label, tab, tabPage, region: action.region,
        targetLabel: label ? tab.title + ' / ' + label : '标签不存在', broken, activeOn });
    } else if (action) {
      edges.push({ page, source, label, targetLabel: action.type === 'back' ? '返回上一页' : '弹窗 ' + action.title, activeOn });
    }
    if (activeBinding(block)?.detailPage) {
      link({ type: 'page', page: block.binding.detailPage }, block.title, '选择记录 → ');
    }
    if (block.type === 'data-form' && block.submit) {
      const step = block.submit.close ? '更新数据 → 关闭弹层' : '更新数据';
      if (block.submit.page) link({ type: 'page', page: block.submit.page }, block.title, step + ' → ');
      else if (block.submit.close) edges.push({ page, source, label: block.title, targetLabel: step, activeOn });
    }
  }
  return edges;
}

export function inspectPrototypeFlow(workspace) {
  const edges = prototypeFlowEdges(workspace);
  const outgoing = new Map();
  for (const edge of edges) {
    if (!edge.target) continue;
    if (!outgoing.has(edge.page.id)) outgoing.set(edge.page.id, []);
    outgoing.get(edge.page.id).push(edge);
  }
  const start = startPrototypePage(workspace);
  const depth = new Map();
  for (const device of devices) {
    const reached = new Set([start.id]);
    const queue = [{ page: start, depth: 0 }];
    for (const node of queue) {
      depth.set(node.page.id, Math.min(depth.get(node.page.id) ?? Infinity, node.depth));
      for (const edge of outgoing.get(node.page.id) ?? []) {
        if (reached.has(edge.target.id) || !edge.activeOn.includes(device)) continue;
        reached.add(edge.target.id);
        queue.push({ page: edge.target, depth: node.depth + 1 });
      }
    }
  }
  return { edges, start, depth };
}

function svgNode(tag, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function renderDiagram(host, pages, { start, depth, edges }, openPage) {
  const positions = new Map();
  const ordered = [...pages].sort((a, b) => (depth.get(a.id) ?? Infinity) - (depth.get(b.id) ?? Infinity));
  const columns = Math.min(4, ordered.length);
  const width = columns * 206;
  const height = Math.ceil(ordered.length / columns) * 112;
  const graph = svgNode('svg', { viewBox: '0 0 ' + width + ' ' + height, width, height, role: 'group', 'aria-label': '项目页面和弹层' });
  const defs = svgNode('defs');
  const arrow = svgNode('marker', { id: 'prototype-flow-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' });
  arrow.append(svgNode('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'currentColor' }));
  defs.append(arrow);
  graph.append(defs);
  ordered.forEach((page, index) => positions.set(page.id, { x: index % columns * 206 + 15, y: Math.floor(index / columns) * 112 + 24 }));

  const drawn = new Set();
  for (const edge of edges) {
    if (!edge.target || edge.target === edge.page) continue;
    const key = edge.page.id + '/' + edge.target.id;
    if (drawn.has(key)) continue;
    drawn.add(key);
    const from = positions.get(edge.page.id);
    const to = positions.get(edge.target.id);
    const x1 = from.x + 88, x2 = to.x + 88, y1 = from.y + 52, y2 = to.y;
    const d = 'M ' + x1 + ' ' + y1 + ' V ' + (y1 + 20) + ' H ' + (x2 - 99) + ' V ' + (y2 - 12) + ' H ' + x2 + ' V ' + y2;
    graph.append(svgNode('path', { d, class: 'prototype-flow-edge', 'marker-end': 'url(#prototype-flow-arrow)' }));
  }

  for (const page of ordered) {
    const { x, y } = positions.get(page.id);
    const reached = depth.has(page.id);
    const label = pageLabel(page);
    const link = svgNode('a', { href: '#prototype-viewport', 'aria-label': '定位 ' + label, class: 'prototype-flow-node' });
    link.toggleAttribute('data-unreachable', !reached);
    const title = svgNode('title');
    title.textContent = label;
    const name = svgNode('text', { x: x + 10, y: y + 21 });
    const characters = Array.from(page.title);
    name.textContent = characters.length > 12 ? characters.slice(0, 11).join('') + '…' : page.title;
    const meta = svgNode('text', { x: x + 10, y: y + 39, class: 'prototype-flow-meta' });
    meta.textContent = page === start ? '起始页面' : reached ? page.overlay ? '弹层' : '页面' : '从起始页不可达';
    link.append(title, svgNode('rect', { x, y, width: 176, height: 52, rx: 6 }), name, meta);
    link.addEventListener('click', event => { event.preventDefault(); openPage(page.id); });
    graph.append(link);
  }
  host.replaceChildren(graph);
}

function control(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

export function renderPrototypeFlow(panel, workspace, { openPage, locate }) {
  const flow = inspectPrototypeFlow(workspace);
  const { edges, start, depth } = flow;
  renderDiagram(panel.querySelector('#prototype-flow-diagram'), workspace.pages, flow, openPage);
  const label = panel.querySelector('#prototype-flow-status');
  const broken = edges.filter(edge => edge.broken).length;
  label.textContent = start.title + ' 为起始页 · ' + broken + ' 条失效链接 · ' + (workspace.pages.length - depth.size) + ' 个不可达页面';
  const list = panel.querySelector('#prototype-connection-list');
  list.replaceChildren(...edges.map(edge => {
    const row = document.createElement('li');
    row.toggleAttribute('data-broken', Boolean(edge.broken));
    const source = control(edge.page.title + ' / ' + edge.label, () => locate(edge.page.id, edge.source.id));
    const destination = edge.target ? control(edge.targetLabel, () => openPage(edge.target.id))
      : edge.tab ? control(edge.targetLabel, () => locate(edge.tabPage, edge.tab.id, edge.region)) : edge.targetLabel;
    row.append(source, ' → ', destination);
    if (edge.broken && (edge.tab || edge.target)) row.append('（部分断点失效）');
    return row;
  }));
}
