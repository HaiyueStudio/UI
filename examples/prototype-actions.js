export const triggers = {
  click: '点击',
  dblclick: '双击',
  pointerenter: '悬停',
  pointerleave: '离开',
  change: '值改变',
  input: '输入',
  submit: '提交',
  dragstart: '开始拖动',
  drop: '放置',
  load: '画板载入',
  timer: '定时触发',
  keydown: '按键',
};
export const effects = {
  set: '更新变量',
  page: '跳转画板',
  back: '返回',
  overlay: '打开弹层',
  close: '关闭弹层',
  toast: '提示消息',
  state: '组件状态',
  validate: '校验表单',
  submit: '提交表单',
  create: '新增记录',
  update: '更新字段',
  remove: '删除记录',
  move: '移动记录',
  refresh: '刷新数据',
  wait: '等待',
  scroll: '滚动到组件',
};
const predicates = {
  always: '始终',
  eq: '等于',
  ne: '不等于',
  gt: '大于',
  lt: '小于',
  truth: '为真',
  otherwise: '否则',
};
const states = {
  show: '显示',
  hide: '隐藏',
  toggle: '切换显隐',
  enable: '启用',
  disable: '禁用',
  select: '选中',
  clear: '取消选中',
};
const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
const word = (v) => typeof v === 'string' && v.length <= 1000;
const integer = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
export function validEvents(events) {
  return (
    events === undefined ||
    (Array.isArray(events) &&
      events.length <= 20 &&
      events.every(
        (event) =>
          record(event) &&
          Object.hasOwn(triggers, event.on) &&
          (event.key === undefined || word(event.key)) &&
          (event.delay === undefined || (integer(event.delay) && event.delay <= 60000)) &&
          Array.isArray(event.steps) &&
          event.steps.length <= 32 &&
          event.steps.every(
            (step) =>
              record(step) &&
              Object.hasOwn(effects, step.type) &&
              Object.entries(step).every(([key, v]) => {
                if (key === 'type') return true;
                if (key === 'condition') return Object.hasOwn(predicates, v);
                if (key === 'state') return Object.hasOwn(states, v);
                if (['target', 'page', 'ms'].includes(key)) return integer(v) && (key !== 'ms' || v <= 60000);
                return (
                  ['left', 'right', 'variable', 'source', 'value', 'field', 'row', 'before'].includes(key) &&
                  word(v)
                );
              })
          )
      ))
  );
}

export function matchesCondition(step, read, last) {
  const a = read(step.left ?? '$ok'),
    b = read(step.right);
  switch (step.condition) {
    case 'eq':
      return String(a) === String(b);
    case 'ne':
      return String(a) !== String(b);
    case 'gt':
      return Number(a) > Number(b);
    case 'lt':
      return Number(a) < Number(b);
    case 'truth':
      return Boolean(a);
    case 'otherwise':
      return !last;
    default:
      return true;
  }
}

function later(signal, ms, callback) {
  const abort = () => clearTimeout(timer);
  const timer = setTimeout(() => {
    signal.removeEventListener('abort', abort);
    if (!signal.aborted) callback();
  }, ms);
  signal.addEventListener('abort', abort, { once: true });
}
export function installActions(node, item, board, context, targets) {
  if (!item.events?.length || context.editing) return;
  const { signal, session, navigate } = context;
  const listen = (el, name, fn) => el.addEventListener(name, fn, { signal });
  function notify(message) {
    const output = document.createElement('output');
    output.className = 'prototype-toast';
    output.textContent = String(message);
    board.append(output);
    later(signal, 2400, () => output.remove());
  }
  for (const event of item.events) {
    let running = false;
    async function run(e) {
      if (running || signal.aborted || (event.on === 'keydown' && event.key && event.key !== e.key)) return;
      running = true;
      try {
        const input = e?.composedPath().find((n) => n instanceof HTMLElement && ('value' in n || 'checked' in n));
        const value =
          e?.detail?.value ??
          e?.detail?.checked ??
          (input?.type === 'checkbox' ? input.checked : input?.value) ??
          '';
        const drag = e?.dataTransfer?.getData('text/plain') ?? '';
        let ok = true,
          last = true;
        function read(raw = '') {
          if (raw === '$value') return value;
          if (raw === '$ok') return ok;
          if (raw === '$drag') return drag;
          if (raw.startsWith('$')) return session?.get(raw.slice(1)) ?? '';
          return raw;
        }
        for (const step of event.steps) {
          if (signal.aborted) break;
          const allowed = matchesCondition(step, read, last);
          if (step.condition && step.condition !== 'always') last = allowed;
          if (!allowed) continue;
          const target = step.target ? targets.get(step.target) : node;
          const form = target?.querySelector('hy-form') ?? target?.closest('hy-form');
          const payload = read(step.value);
          const id = String(read(step.row));
          switch (step.type) {
            case 'set':
              session?.set(step.variable, payload);
              break;
            case 'page':
              navigate?.(step.page);
              return;
            case 'back':
              navigate?.('back');
              return;
            case 'overlay':
              context.openOverlay?.(step.page, node);
              break;
            case 'close':
              context.onCloseOverlay?.();
              break;
            case 'toast':
              notify(payload);
              break;
            case 'scroll':
              target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              break;
            case 'state': {
              if (!target) break;
              const state = step.state ?? 'toggle';
              if (['show', 'hide', 'toggle'].includes(state))
                target.hidden = state === 'toggle' ? !target.hidden : state === 'hide';
              else if (['disable', 'enable'].includes(state)) {
                target.inert = state === 'disable';
                target.setAttribute('aria-disabled', String(target.inert));
              } else target.toggleAttribute('data-active', state === 'select');
              break;
            }
            case 'validate': {
              try {
                const result = form ? await form.validate() : target?.querySelector('form')?.reportValidity();
                ok = Boolean(result?.valid ?? result);
              } catch {
                ok = false;
              }
              break;
            }
            case 'submit':
              (form?.formElement ?? target?.querySelector('form'))?.requestSubmit();
              break;
            case 'refresh':
              session?.retry(step.source);
              break;
            case 'update':
              ok = session?.update(step.source, id, { [step.field]: payload });
              break;
            case 'create':
            case 'remove':
            case 'move':
              ok = session?.mutate(step.type, step.source, id, step.field, payload, String(read(step.before)));
              break;
            case 'wait':
              await new Promise((resolve) => {
                const done = () => {
                  signal.removeEventListener('abort', done);
                  resolve();
                };
                signal.addEventListener('abort', done, { once: true });
                later(signal, step.ms ?? 300, done);
              });
              break;
          }
        }
      } finally {
        running = false;
      }
    }
    if (event.on === 'timer' || event.on === 'load') {
      later(signal, event.on === 'timer' ? (event.delay ?? 1000) : 0, () => {
        const now = performance.now();
        const recent = (board._automaticActions ?? []).filter((t) => t > now - 1000);
        if (recent.length >= 16 && event.steps.some((step) => ['page', 'overlay', 'back'].includes(step.type)))
          return;
        if (event.steps.some((step) => ['page', 'overlay', 'back'].includes(step.type))) recent.push(now);
        board._automaticActions = recent;
        void run();
      });
    } else {
      if (event.on === 'dragstart') {
        node.draggable = true;
        listen(node, 'dragstart', (e) => e.dataTransfer.setData('text/plain', item.text || item.title));
      }
      if (event.on === 'drop') listen(node, 'dragover', (e) => e.preventDefault());
      const names =
        event.on === 'change'
          ? ['change', 'value-change', 'checked-change', 'select-change']
          : event.on === 'submit'
            ? ['form-submit', 'submit']
            : [event.on];
      let changeInProgress = false;
      for (const name of names)
        listen(event.on === 'keydown' ? document : node, name, (e) => {
          if (
            name === 'keydown' &&
            (e.repeat ||
              e.isComposing ||
              e.composedPath().some((n) => n.matches?.('input,textarea,[contenteditable]')))
          )
            return;
          if (event.on === 'change') {
            if (changeInProgress) return;
            changeInProgress = true;
            queueMicrotask(() => {
              changeInProgress = false;
            });
          }
          if (name === 'submit' && e.target.closest('hy-form')) return;
          if (name === 'submit' || name === 'drop') e.preventDefault();
          void run(e);
        });
    }
  }
}

export function eventFields(host, { block, project, pages, data, control, button, change }) {
  const events = block.events ?? [];
  const group = document.createElement('fieldset');
  group.dataset.section = 'interaction';
  const legend = document.createElement('legend');
  legend.textContent = '事件与动作';
  group.append(legend);
  host.append(group);
  const save = (events) => change({ events });
  const options = (map) => Object.entries(map);
  const keys = (obj) => Object.keys(obj ?? {}).map((k) => [k, k]);
  const choices = (values) => ({ options: [['', '请选择'], ...values] });
  const duration = { type: 'number', max: 60000 };
  events.forEach((event, i) => {
    const patch = (update) => save(events.map((v, j) => (j === i ? { ...v, ...update } : v)));
    const prefix = 'event-' + i + '-';
    control(group, '触发方式', prefix + 'on', event.on, (on) => patch({ on }), { options: options(triggers) });
    if (event.on === 'timer')
      control(group, '延时（ms）', prefix + 'delay', event.delay ?? 1000, (delay) => patch({ delay }), duration);
    if (event.on === 'keydown') control(group, '按键值', prefix + 'key', event.key ?? '', (key) => patch({ key }));
    const hint = document.createElement('small');
    hint.textContent = '按顺序执行。$变量名 读取变量，$value 为输入值，$drag 为拖入文本，$ok 为校验或写入结果。';
    group.append(hint);
    const steps = event.steps;
    steps.forEach((step, j) => {
      const box = document.createElement('fieldset');
      const title = document.createElement('legend');
      title.textContent = '动作 ' + (j + 1);
      box.append(title);
      group.append(box);
      const update = (next) => patch({ steps: steps.map((v, k) => (k === j ? next : v)) });
      const field = (key, label, config = {}, initial = '') =>
        control(
          box,
          label,
          prefix + j + '-' + key,
          step[key] ?? initial,
          (v) => {
            const value = ['target', 'page'].includes(key) ? Number(v) : v;
            update(key === 'type' ? { type: value } : { ...step, [key]: value });
          },
          config
        );
      field('type', '执行', { options: options(effects) });
      field('condition', '执行条件', { options: options(predicates) }, 'always');
      if (!['always', 'otherwise', undefined].includes(step.condition)) {
        field('left', '判断值', {}, '$ok');
        if (step.condition !== 'truth') field('right', '比较值');
      }
      const type = step.type;
      if (type === 'set') field('variable', '写入变量', choices(keys(data?.variables)));
      if (['page', 'overlay'].includes(type))
        field(
          'page',
          '目标画板',
          choices(pages.filter((p) => Boolean(p.overlay) === (type === 'overlay')).map((p) => [p.id, p.title]))
        );
      if (['validate', 'submit', 'state', 'scroll'].includes(type))
        field(
          'target',
          '目标组件',
          { options: [[0, '当前组件'], ...project.blocks.map((b) => [b.id, b.title + ' #' + b.id])] },
          0
        );
      if (type === 'state') field('state', '目标状态', { options: options(states) }, 'toggle');
      if (type === 'wait') field('ms', '等待（ms）', duration, 300);
      if (['create', 'remove', 'move', 'update', 'refresh'].includes(type)) {
        field('source', '操作数据源', choices(keys(data?.sources)));
        if (type !== 'refresh') field('row', '记录 ID');
        if (type === 'move') field('before', '移到记录 ID 之前，留空置底');
        if (['create', 'update'].includes(type))
          field(
            'field',
            '写入字段',
            choices((data?.sources?.[step.source]?.columns ?? []).map((c) => [c.key, c.label]))
          );
      }
      if (['set', 'toast', 'create', 'update'].includes(type)) field('value', '内容或变量', { max: 1000 });
      if (j)
        button(box, '上移动作', prefix + j + '-up', () => {
          const next = steps.slice();
          [next[j - 1], next[j]] = [step, steps[j - 1]];
          patch({ steps: next });
        });
      button(box, '删除动作', prefix + j + '-remove', () => patch({ steps: steps.filter((_, k) => k !== j) }));
    });
    button(
      group,
      '追加动作',
      prefix + 'add',
      () => patch({ steps: [...steps, { type: 'set' }] }),
      steps.length >= 32
    );
    button(group, '删除事件', prefix + 'remove', () => save(events.filter((_, k) => k !== i)));
  });
  button(
    group,
    '新增事件',
    'event-add',
    () => save([...events, { on: 'click', steps: [{ type: 'set' }] }]),
    events.length >= 20
  );
}
