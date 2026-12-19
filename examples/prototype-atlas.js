import { renderPrototypePage, disposePrototypePage } from './prototype-page.js';
import { prototypeFlowEdges } from './prototype-flow.js';

export const sheet = (page) => page.sheet ?? page.id;
export function sheetTabs(pages, project) {
  const seen = new Set();
  return pages
    .filter((page) => {
      if (seen.has(sheet(page))) return false;
      seen.add(sheet(page));
      return true;
    })
    .map((page) => ({ page, active: sheet(page) === sheet(project) ? project : page }));
}

export function initializeAtlas(root, { state, open, remember, add, connect }) {
  const find = (key) => root.querySelector('#prototype-' + key);
  const dialog = find('atlas'),
    plane = find('atlas-plane'),
    viewport = find('atlas-viewport'),
    select = find('artboards');
  const background = find('board-background'),
    status = find('atlas-status');
  const views = new Map();
  let staged, view;
  select.onchange = () => open(Number(select.value));
  find('new-board').onclick = () => add(false, true);
  find('clone-board').onclick = () => add(true, true);
  background.onchange = () => {
    const { project } = state();
    remember();
    project.background = background.value;
    state().refresh();
  };
  find('board-clear').onclick = () => {
    const { project } = state();
    remember();
    delete project.background;
    state().refresh();
  };
  function clear() {
    for (const board of plane.querySelectorAll(':scope > article > .prototype-board')) disposePrototypePage(board);
    plane.replaceChildren();
  }
  const transform = () => {
    plane.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.k + ')';
    find('atlas-scale').textContent = Math.round(view.k * 100) + '%';
  };
  function fit() {
    const pins = [...staged.values()];
    const x = Math.min(...pins.map((p) => p.x)),
      y = Math.min(...pins.map((p) => p.y));
    const w = Math.max(...pins.map((p) => p.x + p.page.width)) - x,
      h = Math.max(...pins.map((p) => p.y + p.page.height)) - y;
    view.k = Math.max(0.005, Math.min(0.9, (viewport.clientWidth - 96) / w, (viewport.clientHeight - 110) / h));
    view.x = (viewport.clientWidth - w * view.k) / 2 - x * view.k;
    view.y = (viewport.clientHeight - h * view.k) / 2 - y * view.k;
    transform();
  }
  function zoom(factor, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
    const k = Math.min(3, Math.max(0.005, view.k * factor));
    view.x = x - ((x - view.x) * k) / view.k;
    view.y = y - ((y - view.y) * k) / view.k;
    view.k = k;
    transform();
  }
  viewport.onwheel = (e) => {
    e.preventDefault();
    const box = viewport.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY * 0.001), e.clientX - box.left, e.clientY - box.top);
  };
  find('atlas-plus').onclick = () => zoom(1.25);
  find('atlas-minus').onclick = () => zoom(0.8);
  find('atlas-fit').onclick = fit;
  find('atlas-close').onclick = () => dialog.close();
  dialog.onclose = clear;
  const position = (p) => {
    p.card.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
  };
  function wires(cursor) {
    const svg = plane.firstElementChild;
    svg.replaceChildren();
    function line(from, to) {
      const x = from.x + from.page.width,
        y = from.y + from.page.height / 2;
      const tx = to.x,
        ty = to.y + (to.page?.height ?? 0) / 2;
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute(
        'd',
        'M' +
          x +
          ' ' +
          y +
          ' C' +
          (x + 100) +
          ' ' +
          y +
          ' ' +
          (tx - 100) +
          ' ' +
          ty +
          ' ' +
          tx +
          ' ' +
          ty +
          ' m-14 -9 l14 9 -14 9'
      );
      svg.append(path);
    }
    for (const edge of prototypeFlowEdges(state().workspace)) {
      const from = staged.get(edge.page.id),
        to = staged.get(edge.target?.id);
      if (from && to && from !== to) line(from, to);
    }
    if (cursor) line(cursor.from, cursor);
  }
  viewport.onpointerdown = (e) => {
    if (e.button || !e.isPrimary || e.target.closest('[data-open]')) return;
    const card = e.target.closest('article'),
      pin = staged.get(Number(card?.dataset.page));
    const linking = e.target.hasAttribute('data-link');
    const target = pin ?? view;
    const { x, y } = target;
    const origin = viewport.getBoundingClientRect();
    const controller = new AbortController(),
      opts = { signal: controller.signal };
    viewport.setPointerCapture(e.pointerId);
    e.preventDefault();
    viewport.addEventListener(
      'pointermove',
      (point) => {
        if (point.pointerId !== e.pointerId) return;
        if (linking)
          return wires({
            from: pin,
            x: (point.clientX - origin.left - view.x) / view.k,
            y: (point.clientY - origin.top - view.y) / view.k,
          });
        target.x = Math.round(x + (point.clientX - e.clientX) / (pin ? view.k : 1));
        target.y = Math.round(y + (point.clientY - e.clientY) / (pin ? view.k : 1));
        if (pin) {
          position(pin);
          wires();
        } else transform();
      },
      opts
    );
    viewport.addEventListener(
      'pointercancel',
      () => {
        controller.abort();
        Object.assign(target, { x, y });
        if (pin) position(pin);
        else transform();
        wires();
      },
      opts
    );
    viewport.addEventListener(
      'pointerup',
      (end) => {
        if (end.pointerId !== e.pointerId) return;
        controller.abort();
        if (linking) {
          const dest = document.elementFromPoint(end.clientX, end.clientY)?.closest('article');
          const other =
            staged.get(Number(dest?.dataset.page)) ??
            [...staged.values()].find(({ card }) => {
              const rect = card.getBoundingClientRect();
              return (
                end.clientX >= rect.left &&
                end.clientX <= rect.right &&
                end.clientY >= rect.top &&
                end.clientY <= rect.bottom
              );
            });
          if (other && other !== pin) status.textContent = connect(pin.page, other.page);
        } else if (pin && (x !== pin.x || y !== pin.y)) {
          remember();
          pin.page.point = { x: pin.x, y: pin.y };
        }
        wires();
      },
      opts
    );
  };
  find('overview').onclick = () => {
    clear();
    const { workspace, project, images, selected } = state();
    dialog.showModal();
    status.textContent = '拖动画板排布，拖动空白平移，滚轮缩放。拖动右侧连接点创建跳转。';
    const key = workspace.id + '/' + sheet(project);
    const fresh = !views.has(key);
    view = views.get(key) ?? { x: 0, y: 0, k: 1 };
    views.set(key, view);
    staged = new Map();
    plane.append(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    let offset = 0;
    for (const page of workspace.pages.filter((p) => sheet(p) === sheet(project))) {
      const card = document.createElement('article'),
        board = document.createElement('div');
      card.dataset.page = page.id;
      card.toggleAttribute('data-current', page === project);
      const pin = { card, page, x: page.point?.x ?? offset, y: page.point?.y ?? 0 };
      offset = Math.max(offset, pin.x + page.width + 180);
      staged.set(page.id, pin);
      plane.append(card);
      position(pin);
      const title = document.createElement('button'),
        link = document.createElement('button');
      title.dataset.open = '';
      title.textContent = page.title + ' · ' + page.width + ' × ' + page.height;
      title.onclick = card.ondblclick = () => {
        dialog.close();
        open(page.id);
      };
      link.dataset.link = '';
      link.setAttribute('aria-label', '从' + page.title + '连线');
      link.title = page === project && selected ? '从 ' + selected.title + ' 连线' : '在画板上创建跳转按钮';
      card.append(title, board, link);
      board.inert = true;
      renderPrototypePage(board, { ...page, images }, undefined, { workspace, editing: true });
      board.style.width = page.width + 'px';
      board.style.height = page.height + 'px';
    }
    wires();
    if (fresh) fit();
    else transform();
  };
  return {
    sync() {
      const { workspace, project, editing } = state();
      const pages = workspace.pages.filter((p) => sheet(p) === sheet(project) && (editing || !p.overlay));
      select.replaceChildren(...pages.map((p) => new Option(p.title, p.id)));
      select.value = project.id;
      select.hidden = pages.length < 2;
      background.value = project.background ?? '#ffffff';
    },
  };
}
