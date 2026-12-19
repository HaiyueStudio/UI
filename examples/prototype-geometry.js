import { minimum } from './prototype-design.js';

const anchors = ['start', 'end', 'both', 'center', 'scale'];
export function validGeometryOptions(item) {
  return ['pinX','pinY'].every(key => item[key] === undefined || anchors.includes(item[key])) &&
    ['aspect','scaleChildren'].every(key => item[key] === undefined || typeof item[key] === 'boolean');
}

export function geometryControls(host, { block, container, flowItem, change, control }) {
  if (!flowItem && !block.fill && block.type !== 'group') {
    for (const [key, label, choices] of [['pinX', '水平约束', ['左侧','右侧','左右拉伸']], ['pinY','垂直约束',['顶部','底部','上下拉伸']]]) {
      const labels = [...choices, '居中偏移', '按比例缩放'];
      control(host, label, key, block[key] ?? 'start', value => change({ [key]: value }),
        { options: anchors.map((anchor, index) => [anchor, labels[index]]) });
    }
    control(host, '锁定宽高比', 'aspect', Boolean(block.aspect), aspect => change({ aspect }), { type: 'checkbox' });
  }
  if (container && block.type !== 'group') control(host, '按父级比例缩放子元素', 'scaleChildren', Boolean(block.scaleChildren),
    scaleChildren => change({ scaleChildren }), { type: 'checkbox' });
}

export function resizeChild(child, before, after) {
  const rect = {};
  const [minW,minH] = minimum(child.type);
  for (const [axis, key, pin, min] of [['x','width','pinX',minW],['y','height','pinY',minH]]) {
    const mode = after.scaleChildren ? 'scale' : child[pin];
    const delta = after[key] - before[key];
    const factor = after[key] / before[key];
    let start = child[axis], length = child[key];
    if (mode === 'scale') { start *= factor; length *= factor; }
    if (mode === 'end') start += delta;
    if (mode === 'center') start += delta / 2;
    if (mode === 'both') length += delta;
    rect[axis] = Math.max(0, Math.round(start));
    rect[key] = Math.max(min, Math.round(length));
  }
  if (child.aspect) {
    const factor = rect.width === child.width ? rect.height / child.height : rect.width / child.width;
    rect.width = Math.max(minW, Math.round(child.width * factor));
    rect.height = Math.max(minH, Math.round(child.height * factor));
  }
  return rect;
}

export function equalGap(items, axis, dimension, start, size) {
  const end = start + size;
  const left = items.filter(item => item[axis] + item[dimension] <= start).sort((a,b) => b[axis]+b[dimension]-a[axis]-a[dimension]);
  const right = items.filter(item => item[axis] >= end).sort((a,b) => a[axis]-b[axis]);
  const last = item => item[axis] + item[dimension];
  const candidates = [];
  if (left.length && right.length) candidates.push((last(left[0]) + right[0][axis] - size) / 2);
  if (left.length > 1 && left[0][axis] >= last(left[1])) candidates.push(last(left[0]) + left[0][axis] - last(left[1]));
  if (right.length > 1 && right[1][axis] >= last(right[0])) candidates.push(right[0][axis] - size - right[1][axis] + last(right[0]));
  return candidates.sort((a,b) => Math.abs(a-start)-Math.abs(b-start))[0];
}

export function insertionAt(target, drag, marker) {
  marker.hidden = true;
  if (!target || target.dataset.layout === 'free') return;
  const vertical = target.dataset.layout === 'column';
  const nodes = [...target.children].filter(node => node !== drag.frame && node.matches('[data-flow-item]:not([hidden])'));
  let best;
  for (const [index, node] of nodes.entries()) {
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    for (const after of [false, true]) {
      const x = vertical ? box.left : after ? box.right : box.left;
      const y = vertical ? after ? box.bottom : box.top : box.top;
      const distance = Math.hypot(drag.clientX - x - (vertical ? box.width/2 : 0), drag.clientY - y - (vertical ? 0 : box.height/2));
      if (!best || distance < best.distance) best = { distance, x, y, box, next: nodes[index + Number(after)] };
    }
  }
  if (!best) return;
  marker.hidden = false;
  Object.assign(marker.style, { left: best.x+'px', top: best.y+'px', width: (vertical ? best.box.width : 3)+'px', height: (vertical ? 3 : best.box.height)+'px' });
  return best.next && Number(best.next.dataset.blockId);
}