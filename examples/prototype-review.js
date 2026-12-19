function validAsset(a) {
  if (!a || typeof a.name !== 'string' || !a.name.trim() || a.name.length > 120 || typeof a.value !== 'string')
    return false;
  if (a.kind === 'font')
    return /^data:font\/(?:woff2?|ttf|otf);base64,[a-z0-9+/]+=*$/i.test(a.value) && a.value.length < 2800000;
  if (a.kind === 'icon') return /^[a-z][\w-]{0,63}$/.test(a.value);
  return (
    a.kind === 'image' &&
    a.value.length <= 700000 &&
    /^data:image\/(png|jpeg|webp|avif|gif|svg\+xml);base64,[a-z0-9+/]+={0,2}$/i.test(a.value)
  );
}
export function parseReview({ assets, comments }, pages) {
  if (
    assets !== undefined &&
    (!Array.isArray(assets) ||
      assets.length > 100 ||
      !assets.every(validAsset) ||
      new Set(assets.map((a) => a.value)).size !== assets.length)
  )
    throw Error('项目资源无效或重复');
  if (
    comments !== undefined &&
    (!Array.isArray(comments) ||
      comments.length > 500 ||
      comments.some(
        (c) =>
          !c ||
          !pages.some((p) => p.id === c.page) ||
          !Number.isInteger(c.x) ||
          !Number.isInteger(c.y) ||
          Math.min(c.x, c.y) < 0 ||
          Math.max(c.x, c.y) > 48000 ||
          typeof c.text !== 'string' ||
          !c.text.trim() ||
          c.text.length > 1000 ||
          typeof c.done !== 'boolean' ||
          typeof c.author !== 'string' ||
          c.author.length > 40,
      ))
  )
    throw Error('画布批注无效');
  return { assets, comments };
}
export function resourceSlots(pages) {
  const slots = [];
  for (const page of pages)
    for (const b of page.blocks) {
      const add = (node, key, kind = 'image', fallback) => {
        const value = node?.[key] ?? fallback;
        if (value)
          slots.push({
            kind,
            value,
            page,
            block: b,
            set: (next) => {
              node[key] = next;
            },
          });
      };
      add(b, 'source');
      add(b, 'texture');
      add(b, 'fontAsset', 'font');
      if (b.type === 'icon')
        slots.push({
          kind: 'icon',
          value: b.props?.widget?.name ?? 'gamepad',
          page,
          block: b,
          set: (name) => {
            b.props = { ...b.props, widget: { ...b.props?.widget, name } };
          },
        });
      for (const slide of b.props?.slides ?? []) add(slide, 'image');
      for (const override of Object.values(b.overrides ?? {})) {
        add(override, 'source');
        if (override.widgetType === 'icon') add(override.widget, 'name', 'icon');
      }
    }
  return slots;
}

const short = (value) =>
  typeof value === 'string' && value.length > 100
    ? value.slice(0, 72) + '… (' + value.length + ')'
    : (JSON.stringify(value) ?? '—');
export function compareVersions(before, after) {
  const changes = [];
  function compare(path, a, b) {
    if (Object.is(a, b)) return;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) compare(path + ' / ' + key, a[key], b[key]);
    } else changes.push([path, short(a), short(b)]);
  }
  function layers(path, left, right, children) {
    const old = new Map(left.map((v, i) => [v.id, { v, i }]));
    const next = new Map(right.map((v, i) => [v.id, { v, i }]));
    for (const id of new Set([...old.keys(), ...next.keys()])) {
      const a = old.get(id),
        b = next.get(id);
      const label = path + (b ?? a).v.title + ' #' + id;
      if (!a || !b) {
        changes.push([label, a ? '已删除' : '新增', b?.v.type ?? a?.v.type ?? '画板']);
        continue;
      }
      compare(label + ' / 顺序', a.i, b.i);
      if (children) {
        const { blocks: x, ...one } = a.v,
          { blocks: y, ...two } = b.v;
        compare(label, one, two);
        layers(label + ' / ', x, y, false);
      } else compare(label, a.v, b.v);
    }
  }
  layers('', before.pages, after.pages, true);
  for (const key of ['start', 'theme', 'data', 'library', 'assets', 'comments']) compare(key, before[key], after[key]);
  return changes;
}
export function contrast(a, b) {
  const luminance = (rgb) =>
    rgb.slice(0, 3).reduce((sum, n, i) => {
      const c = n / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function auditFrame(frame, block) {
  const issues = new Set();
  if (
    block.events?.some((e) => ['click', 'dblclick', 'pointerenter', 'dragstart', 'drop'].includes(e.on)) &&
    !block.events.some((e) => e.on === 'keydown') &&
    !frame.querySelector(':scope > .prototype-block')?.querySelector('button,hy-button,a[href],input')
  )
    issues.add('键盘 · 请为指针事件配置按键操作');
  function check(n, bg) {
    const style = getComputedStyle(n);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const rgb = (color) => color.match(/[\d.]+/g)?.map(Number);
    const background = rgb(style.backgroundColor);
    if (background?.length === 3) bg = background;
    if (style.backgroundImage !== 'none' || background?.[3] > 0) bg = null;
    if (bg && [...n.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim())) {
      const fg = rgb(style.color);
      const size = parseFloat(style.fontSize);
      const limit = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
      if (fg?.length === 3 && contrast(fg, bg) < limit)
        issues.add('对比度 ' + contrast(fg, bg).toFixed(2) + ' ∶ 1，建议至少 ' + limit + ' ∶ 1');
    }
    if (
      n.matches('img:not([alt]),[role="img"],button,input:not([type="hidden"]),select,textarea,[role="button"]') &&
      !n.matches('[aria-hidden="true"]') &&
      !n.getAttribute('aria-label')?.trim() &&
      !n.getAttribute('aria-labelledby') &&
      !n.textContent.trim() &&
      !n.labels?.length &&
      !n.title
    )
      issues.add('ARIA · ' + n.localName + ' 缺少可访问名称');
    if (n.tabIndex > 0) issues.add('键盘 · 正数 tabindex 会改变焦点顺序');
    if (n.matches('[role="button"]:not(button)') && n.tabIndex < 0) issues.add('键盘 · 按钮无法通过 Tab 聚焦');
    for (const child of [...n.children, ...(n.shadowRoot?.children ?? [])])
      if (!child.matches('.prototype-edit-frame,style,script')) check(child, bg);
  }
  const board = frame.closest('.prototype-board');
  const bg =
    board &&
    getComputedStyle(board)
      .backgroundColor.match(/[\d.]+/g)
      ?.map(Number);
  check(frame.querySelector(':scope > .prototype-block'), bg?.length === 3 ? bg : null);
  return [...issues];
}
