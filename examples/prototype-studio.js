import { auditFrame, compareVersions, resourceSlots } from './prototype-review.js';
import { formatVersion, parseWorkspace, workspaceDocument } from './prototype-project.js';
import { initializeCollaboration } from './prototype-collaboration.js';
import { prototypePlugins } from './prototype-plugins.js';
import { textTypes } from './prototype-design.js';
import { bindTokens } from './prototype-tokens.js';
function el(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}
function field(label, control) {
  const wrap = el('label', label);
  wrap.append(control);
  return wrap;
}
function row(...children) {
  const box = el('div');
  box.className = 'studio-row';
  box.append(...children);
  return box;
}
function input(label = '', value = '') {
  const node = el('input');
  node.value = value;
  node.setAttribute('aria-label', label);
  node.placeholder = label;
  return node;
}
async function readAsset(file) {
  if (!file) throw Error('请先选择资源文件');
  const ext = file.name.split('.').at(-1).toLowerCase();
  const font = ['woff', 'woff2', 'otf', 'ttf'].includes(ext);
  if (file.size > (font ? 2000000 : 500000)) throw Error('图片上限 500 KB，字体上限 2 MB');
  const url = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
  const asset = { name: file.name.slice(0, 120), value: url, kind: font ? 'font' : 'image' };
  if (font) {
    asset.value = url.replace(/^data:[^;]*;/, 'data:font/' + ext + ';');
    await new FontFace('test-face', 'url("' + asset.value + '")').load();
  } else {
    const image = new Image();
    image.src = url;
    await image.decode();
  }
  return asset;
}

export function initializeStudio({
  find,
  state,
  board,
  frames,
  commit,
  openWorkspace,
  remote,
  locate,
  download,
  insert,
  status,
}) {
  const dialog = find('#prototype-studio');
  const panel = dialog.querySelector('section'),
    nav = dialog.querySelector('nav'),
    output = dialog.querySelector('output');
  const launch = find('#prototype-studio-open');
  const indicator = el('button');
  indicator.hidden = true;
  launch.after(indicator);
  const report = (message) => {
    output.textContent = message;
  };
  const button = (label, fn) => {
    const b = el('button', label);
    b.type = 'button';
    b.onclick = async () => {
      try {
        await fn();
      } catch (error) {
        report(error.message);
      }
    };
    return b;
  };
  let current = '开发模式',
    placing = false,
    position;
  const collab = initializeCollaboration({
    board,
    state: () => ({ ...state(), reviewing: dialog.open && current !== '协作' }),
    open: openWorkspace,
    apply: remote,
    indicator,
    refresh: () => {
      if (dialog.open && current === '协作') show('协作');
    },
  });
  const sections = {
    开发模式: inspect,
    资源管理: assets,
    版本对比: versions,
    评论: comments,
    协作: room,
    插件: plugins,
    无障碍: audit,
  };
  for (const name in sections) nav.append(button(name, () => show(name)));
  function show(name) {
    collab.cancelJoin();
    current = name;
    report('');
    panel.replaceChildren();
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b.textContent === name));
    if (!dialog.open) dialog.showModal();
    if (!state().editing && !['版本对比', '协作'].includes(name)) panel.append(el('p', '请切换到编辑模式后操作。'));
    else sections[name]();
  }
  launch.onclick = () => show(current);
  indicator.onclick = () => show('协作');
  dialog.addEventListener('close', () => { if (!dialog.open) collab.cancelJoin(); });
  dialog.addEventListener('cancel', collab.cancelJoin);
  find('#prototype-studio-close').onclick = () => {
    collab.cancelJoin();
    dialog.close();
  };
  const update = (fn) => {
    const workspace = state().workspace;
    const next = structuredClone(workspaceDocument(workspace));
    fn(next);
    commit(parseWorkspace({ ...next, version: formatVersion, kind: workspace.kind }));
    show(current);
  };
  function inspect() {
    const { block, page, workspace, zoom, selection } = state();
    const items = page.blocks.filter((b) => frames.get(b.id)?.getClientRects().length);
    const picker = el('select');
    picker.setAttribute('aria-label', '检查图层');
    picker.append(...items.map((b) => new Option(b.title + ' · ' + b.type, b.id)));
    const target = items.find((b) => b === block) ?? items[0];
    if (!target) {
      panel.append(el('p', '画板中还没有可见图层'));
      return;
    }
    picker.value = target.id;
    picker.onchange = () => {
      locate(page.id, Number(picker.value));
      show(current);
    };
    const frame = frames.get(target.id);
    const box = frame.getBoundingClientRect();
    const parent = frame.parentElement.getBoundingClientRect();
    const px = (n) => Math.round((n / zoom) * 10) / 10 + 'px';
    const content = frame.querySelector(':scope > .prototype-block');
    const css = getComputedStyle(content);
    const copy = getComputedStyle(content.querySelector('.prototype-textbox') ?? content);
    const lines = [
      'position: absolute',
      'left: ' + px(box.left - parent.left),
      'top: ' + px(box.top - parent.top),
      'width: ' + px(box.width),
      'height: ' + px(box.height),
    ];
    for (const prop of [
      'padding',
      'margin',
      'background-color',
      'border',
      'border-radius',
      'box-shadow',
      'opacity',
      'rotate',
      'overflow',
    ])
      lines.push(prop + ': ' + css.getPropertyValue(prop));
    for (const prop of ['font-family', 'font-size', 'font-weight', 'color', 'line-height', 'letter-spacing'])
      lines.push(prop + ': ' + copy.getPropertyValue(prop));
    const code = '.layer-' + target.id + ' {\n  ' + lines.join(';\n  ') + ';\n}';
    panel.append(
      row(
        picker,
        button('复制 CSS', async () => {
          await navigator.clipboard.writeText(code);
          report('已复制样式');
        }),
        button('下载 CSS', () => download(code, 'layer-' + target.id + '.css', 'text/css')),
      ),
    );
    panel.append(
      el('h3', '距父容器边缘 · 上 / 右 / 下 / 左'),
      el(
        'p',
        [box.top - parent.top, parent.right - box.right, parent.bottom - box.bottom, box.left - parent.left]
          .map(px)
          .join(' / '),
      ),
    );
    for (const item of selection)
      if (item !== target && frames.get(item.id)) {
        const other = frames.get(item.id).getBoundingClientRect();
        panel.append(
          el(
            'p',
            item.title +
              ' · 水平间距 ' +
              px(Math.max(0, box.left - other.right, other.left - box.right)) +
              ' · 垂直间距 ' +
              px(Math.max(0, box.top - other.bottom, other.top - box.bottom)),
          ),
        );
      }
    panel.append(
      el('pre', code),
      el('h3', 'Token 绑定与组件属性'),
      el(
        'pre',
        JSON.stringify(
          { tokens: target.tokens ?? {}, ...bindTokens(target, workspace.theme?.tokens) },
          (_, value) => (typeof value === 'string' && value.startsWith('data:') ? '[嵌入资源]' : value),
          2,
        ),
      ),
    );
  }
  function assets() {
    const { workspace, block, locked, page } = state();
    const slots = resourceSlots(workspace.pages);
    const records = new Map((workspace.assets ?? []).map((a) => [a.value, a]));
    for (const s of slots)
      if (!records.has(s.value))
        records.set(s.value, { kind: s.kind, value: s.value, name: s.kind === 'icon' ? s.value : s.block.title });
    const picker = el('input');
    picker.type = 'file';
    picker.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml,.woff,.woff2,.otf,.ttf';
    const icon = input('图标名称');
    icon.maxLength = 64;
    function save(asset, old) {
      if (workspace !== state().workspace || !dialog.open) throw Error('项目已切换');
      update((next) => {
        if (old) for (const s of resourceSlots(next.pages)) if (s.value === old.value) s.set(asset.value);
        next.assets = [...(next.assets ?? []).filter((a) => a.value !== old?.value && a.value !== asset.value), asset];
      });
    }
    const iconAsset = () => ({ kind: 'icon', name: icon.value.trim(), value: icon.value.trim() });
    panel.append(
      el('p', '选择文件或输入图标名称后，可新增资源或替换项目中的全部引用。'),
      row(
        field('图片、SVG 或字体', picker),
        button('导入资源', async () => save(await readAsset(picker.files[0]))),
      ),
      row(
        icon,
        button('添加图标', () => save(iconAsset())),
      ),
      el('h3', '当前选中 · ' + (block?.title ?? '未选择')),
    );
    for (const asset of records.values()) {
      const uses = slots.filter((s) => s.value === asset.value);
      const preview = el(asset.kind === 'image' ? 'img' : asset.kind === 'font' ? 'span' : 'hy-icon');
      if (asset.kind === 'image') {
        preview.src = asset.value;
        preview.alt = asset.name;
      } else if (asset.kind === 'icon') preview.name = asset.value;
      else preview.textContent = 'Aa';
      const item = row(preview, el('span', asset.name + ' · ' + uses.length + ' 处'));
      const compatible =
        block &&
        !locked &&
        (asset.kind === 'image' ||
          (asset.kind === 'icon' && block.type === 'icon') ||
          (asset.kind === 'font' && textTypes.includes(block.type)));
      if (compatible)
        item.append(
          button(asset.kind === 'image' && block.type !== 'image' ? '用作背景' : '应用', () =>
            update((next) => {
              const b = next.pages.find((p) => p.id === page.id).blocks.find((b) => b.id === block.id);
              if (asset.kind === 'font') b.fontAsset = asset.value;
              else if (asset.kind === 'icon')
                b.props = { ...b.props, widget: { ...b.props?.widget, name: asset.value } };
              else if (b.type === 'image') b.source = asset.value;
              else {
                b.texture = asset.value;
                b.design = { ...b.design, fill: 'image' };
              }
            }),
          ),
        );
      item.append(
        button('替换全部', async () => {
          const replacement = asset.kind === 'icon' ? iconAsset() : await readAsset(picker.files[0]);
          if (replacement.kind !== asset.kind) throw Error('请选择同一类型的资源');
          save(replacement, asset);
        }),
      );
      if (!uses.length)
        item.append(
          button('移除', () =>
            update((next) => {
              next.assets = next.assets.filter((a) => a.value !== asset.value);
            }),
          ),
        );
      else
        item.append(
          button('定位引用', () => {
            dialog.close();
            locate(uses[0].page.id, uses[0].block.id);
          }),
        );
      panel.append(item);
    }
  }
  function versions() {
    const { workspace } = state();
    const saved = workspace.versions ?? [];
    if (!saved.length) {
      panel.append(el('p', '在「项目管理」中保存版本后，即可和当前草稿或其他快照对比。'));
      return;
    }
    const choices = [...saved, { name: '当前草稿', content: workspace }];
    const selectors = ['对比起点', '对比终点'].map((label, i) => {
      const node = el('select');
      node.setAttribute('aria-label', label);
      node.append(...choices.map((v, index) => new Option(v.name, index)));
      node.value = saved.length - 1 + i;
      node.onchange = compare;
      return node;
    });
    const list = el('div');
    panel.append(row(...selectors), list);
    function compare() {
      const diffs = compareVersions(...selectors.map((s) => choices[s.value].content));
      list.replaceChildren(el('h3', diffs.length + ' 项差异'));
      for (const [path, old, value] of diffs.slice(0, 500))
        list.append(el('strong', path), el('pre', old + ' → ' + value));
      if (diffs.length > 500)
        list.append(
          button('下载全部差异', () => download(JSON.stringify(diffs, null, 2), 'changes.json', 'application/json')),
        );
    }
    compare();
  }
  function comments() {
    const { workspace, page } = state();
    panel.append(
      button('在画布上标注', () => {
        dialog.close();
        placing = true;
        board.dataset.commenting = '';
        status.textContent = '点击画布添加评论，Esc 取消';
      }),
    );
    if (position?.page === page.id && position.project === workspace.id) {
      const area = el('textarea');
      area.rows = 3;
      area.maxLength = 1000;
      panel.append(
        field('评论内容', area),
        button('发布评论', () => {
          if (!area.value.trim()) return;
          const { page, x, y } = position;
          position = undefined;
          update((next) => {
            (next.comments ??= []).push({ page, x, y, text: area.value.trim(), done: false, author: collab.name });
          });
        }),
      );
      area.focus();
    }
    for (const [i, c] of (workspace.comments ?? []).entries()) {
      const target = workspace.pages.find((p) => p.id === c.page);
      const item = row(
        el('strong', (c.done ? '已解决' : '待处理') + ' · ' + c.author),
        button(target.title + ' (' + c.x + ', ' + c.y + ')', () => {
          dialog.close();
          locate(c.page);
          board.querySelector('[data-comment="' + i + '"]')?.scrollIntoView({ block: 'center' });
        }),
        button(c.done ? '重新打开' : '标记已解决', () =>
          update((next) => {
            next.comments[i].done = !c.done;
          }),
        ),
        button('删除评论', () => update((next) => next.comments.splice(i, 1))),
      );
      panel.append(item, el('p', c.text));
    }
  }
  function cancel() {
    placing = false;
    delete board.dataset.commenting;
    status.textContent = '';
  }
  board.addEventListener(
    'pointerdown',
    (e) => {
      if (!placing || e.button || !state().editing) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const rect = board.getBoundingClientRect(),
        { page, workspace, zoom } = state();
      const coord = (value) => Math.min(48000, Math.max(0, Math.round(value / zoom)));
      position = {
        project: workspace.id,
        page: page.id,
        x: coord(e.clientX - rect.left),
        y: coord(e.clientY - rect.top),
      };
      cancel();
      show('评论');
    },
    true,
  );
  window.addEventListener('keydown', (e) => {
    if (placing && e.key === 'Escape') {
      e.preventDefault();
      cancel();
    }
  });
  function room() {
    const active = collab.active;
    if (active) {
      const code = input('房间码', active.key);
      code.readOnly = true;
      code.onclick = () => code.select();
      panel.append(field('房间码', code), el('p', '同一示例服务器的其他用户可输入此码加入。'));
      if (active.conflict) {
        panel.append(
          el('strong', '检测到并发修改，同步已暂停。选择要保留的整份内容。'),
          row(
            button('下载本地副本', () =>
              download(
                JSON.stringify({ ...state().workspace, version: formatVersion }),
                'local.json',
                'application/json',
              ),
            ),
            button('接收远端', () => collab.resolve(true)),
            button('保留本地并同步', () => collab.resolve(false)),
          ),
        );
      }
      panel.append(
        button('退出协作', () => {
          collab.leave();
          show('协作');
        }),
      );
    } else {
      const name = input('协作昵称', collab.name),
        code = input('输入房间码');
      name.maxLength = 40;
      async function connect(key) {
        const controls = [...panel.querySelectorAll('input,button')];
        for (const control of controls) control.disabled = true;
        report(key ? '正在加入房间…' : '正在创建房间…');
        try {
          await collab.join(key, name.value);
        } finally {
          for (const control of controls) control.disabled = false;
        }
      }
      panel.append(
        el(
          'p',
          '仅用于可信网络的本地示例服务器。创建后会将当前项目（含资源和数据，不含版本快照）暂存于服务器内存。持码者可读写，空闲 30 分钟失效。加入会创建独立副本。',
        ),
        row(
          field('协作昵称', name),
          button('创建房间', () => connect('')),
        ),
        row(
          code,
          button('加入房间', () => {
            if (!code.value.trim()) throw Error('请输入房间码');
            return connect(code.value.trim());
          }),
        ),
      );
    }
  }
  function plugins() {
    for (const plugin of prototypePlugins()) {
      const item = row(el('strong', plugin.title));
      if (plugin.component)
        item.append(
          button('插入组件', () => {
            insert('extension', undefined, plugin);
            dialog.close();
          }),
        );
      if (plugin.exporter)
        item.append(
          button('运行导出器', async () => {
            const file = await plugin.exporter(structuredClone(workspaceDocument(state().workspace)));
            if (!(file instanceof Blob)) throw Error('导出器未返回文件');
            download(file, plugin.id + '.' + (plugin.extension ?? 'txt'));
          }),
        );
      panel.append(item);
    }
  }
  function audit() {
    const { page } = state();
    panel.append(el('p', '检查当前画板的可见图层。对比度仅计算可识别的纯色背景，复杂背景和完整键盘流程仍需手动检查。'));
    let count = 0;
    for (const block of page.blocks) {
      const frame = frames.get(block.id);
      if (!frame?.getClientRects().length) continue;
      for (const issue of auditFrame(frame, block)) {
        panel.append(
          row(
            button(block.title || block.type + ' #' + block.id, () => {
              dialog.close();
              locate(page.id, block.id);
            }),
            el('span', issue),
          ),
        );
        count++;
      }
    }
    report(count + ' 项提示');
  }
  function sync() {
    const { workspace, page, editing } = state();
    if (collab.active && collab.active.project !== workspace) collab.leave();
    if (placing) cancel();
    if (!editing) return;
    for (const [i, c] of (workspace.comments ?? []).entries()) {
      if (c.page !== page.id) continue;
      const pin = button(String(i + 1), () => {
        position = undefined;
        show('评论');
      });
      pin.dataset.comment = i;
      pin.dataset.noMove = '';
      pin.title = c.author + ' · ' + c.text;
      pin.setAttribute('aria-label', '查看评论 ' + (i + 1) + ' ' + c.text);
      pin.onpointerdown = (e) => e.stopPropagation();
      Object.assign(pin.style, { left: c.x + 'px', top: c.y + 'px', opacity: c.done ? '.45' : '1' });
      board.append(pin);
    }
  }
  return { sync };
}
