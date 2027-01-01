import { retainClonedFonts } from './prototype-design.js';

const types = { none: '无', fade: '淡入淡出', slide: '滑动', zoom: '缩放', smart: '智能动画' };
const ease = {
  linear: '线性',
  ease: '平滑',
  'ease-in': '加速',
  'ease-out': '减速',
  'ease-in-out': '先加速后减速',
};
const positions = { normal: '跟随画板', fixed: '固定位置', sticky: '吸顶' };
const states = { none: '无', lift: '上浮', shrink: '缩小', bright: '高亮' };
const masks = { default: '默认', clear: '透明', dark: '深色' };
const placements = { default: '默认', left: '左侧', right: '右侧', top: '顶部', bottom: '底部', center: '居中' };
const valid = {
  enter: types,
  exit: types,
  easing: ease,
  position: positions,
  hover: states,
  press: states,
  selected: states,
  mask: masks,
  placement: placements,
};
const ms = (v) => Number.isInteger(v) && v >= 0 && v <= 10000;
export function validMotion(m) {
  return (
    m === undefined ||
    (m &&
      typeof m === 'object' &&
      !Array.isArray(m) &&
      Object.entries(m).every(([key, value]) => {
        if (['duration', 'delay'].includes(key)) return ms(value);
        if (key === 'match') return typeof value === 'string' && value.length <= 80;
        if (key === 'scroll' || key === 'independent') return typeof value === 'boolean';
        return Object.hasOwn(valid, key) && Object.hasOwn(valid[key], value);
      }))
  );
}
export function motionFields(host, { item, control, change, page = false }) {
  const box = document.createElement('fieldset');
  const title = document.createElement('legend');
  title.textContent = page ? '画板过渡与弹层' : '动效与滚动';
  box.dataset.section = 'interaction';
  box.append(title);
  host.append(box);
  const motion = item.motion ?? {};
  function field(key, label, initial, config) {
    const choices =
      valid[key] && Object.entries(valid[key]).filter(([value]) => value !== 'smart' || (page && key === 'enter'));
    control(
      box,
      label,
      'motion-' + key,
      motion[key] ?? initial,
      (value) => change({ motion: { ...motion, [key]: value } }),
      choices ? { options: choices } : config
    );
  }
  field('enter', page ? '切入动画' : '进入动画', 'none');
  field('exit', page ? '离开与关闭动画' : '退出动画', 'none');
  field('duration', '时长（ms）', 260, { type: 'number', max: 10000 });
  field('delay', '延迟（ms）', 0, { type: 'number', max: 10000 });
  field('easing', '缓动曲线', 'ease');
  if (page) {
    field('mask', '弹层遮罩', 'default');
    field('placement', '弹层位置', 'default');
  } else {
    field('match', '智能动画匹配名', '', { max: 80 });
    for (const [key, label] of [
      ['hover', '悬停'],
      ['press', '按下'],
      ['selected', '选中'],
    ])
      field(key, label + '动效', 'none');
    field('position', '滚动定位', 'normal');
    field('scroll', '滚入视口时播放', false, { type: 'checkbox' });
    field('independent', '独立滚动区域', false, { type: 'checkbox' });
  }
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const timing = (m) => ({
  duration: m?.duration ?? 260,
  delay: m?.delay ?? 0,
  easing: m?.easing ?? 'ease',
  fill: 'backwards',
});
const startFrame = (type) => ({
  opacity: 0,
  transform: type === 'slide' ? 'translateX(40px)' : type === 'zoom' ? 'scale(.88)' : 'none',
});
function play(el, m, out = false) {
  const type = out ? m?.exit : m?.enter;
  if (!type || type === 'none' || type === 'smart' || reduced()) return;
  const frames = [startFrame(type), { opacity: 1, transform: 'none' }];
  return el.animate(out ? frames.reverse() : frames, timing(m));
}

export function prepareTransition(board, project, editing) {
  const previous = board._prototypeMotion;
  const switching = !editing && previous && previous.id !== project.id && !reduced();
  const old = new Map();
  if (switching && project.motion?.enter === 'smart') {
    for (const el of board.querySelectorAll('[data-match]')) {
      if (el.closest('.prototype-board') !== board) continue;
      const css = getComputedStyle(el.firstElementChild);
      old.set(el.dataset.match, {
        rect: el.getBoundingClientRect(),
        backgroundColor: css.backgroundColor,
        color: css.color,
        borderRadius: css.borderRadius,
      });
    }
  }
  if (switching) {
    const whole = previous.motion?.exit && previous.motion.exit !== 'none';
    for (const el of whole ? [board] : board.querySelectorAll('[data-exit]')) {
      const motion = whole ? previous.motion : el._prototypeMotion;
      if (!motion?.exit || motion.exit === 'none') continue;
      const box = el.getBoundingClientRect();
      const ghost = el.cloneNode(true);
      retainClonedFonts(ghost);
      ghost.inert = true;
      ghost.removeAttribute('id');
      ghost.setAttribute('aria-hidden', 'true');
      Object.assign(ghost.style, {
        position: 'fixed',
        left: box.left + 'px',
        top: box.top + 'px',
        width: box.width + 'px',
        height: box.height + 'px',
        zIndex: 9999,
        pointerEvents: 'none',
      });
      (document.fullscreenElement ?? document.body).append(ghost);
      const anim = play(ghost, motion, true);
      if (anim)
        anim.finished.then(
          () => ghost.remove(),
          () => ghost.remove()
        );
      else ghost.remove();
    }
  }
  board._prototypeMotion = editing ? undefined : { id: project.id, motion: project.motion };
  return () => {
    if (editing || reduced()) return;
    if (switching || !previous) play(board, project.motion);
    for (const el of board.querySelectorAll('[data-match]')) {
      if (el.closest('.prototype-board') !== board) continue;
      const from = old.get(el.dataset.match);
      if (!from) continue;
      const rect = el.getBoundingClientRect(),
        a = from.rect;
      if (!a.width || !rect.width || !a.height || !rect.height) continue;
      const opts = timing(project.motion);
      el.animate(
        [
          {
            translate:
              a.left +
              a.width / 2 -
              rect.left -
              rect.width / 2 +
              'px ' +
              (a.top + a.height / 2 - rect.top - rect.height / 2) +
              'px',
            scale: a.width / rect.width + ' ' + a.height / rect.height,
          },
          { translate: '0 0', scale: '1' },
        ],
        opts
      );
      const { backgroundColor, color, borderRadius } = from;
      el.firstElementChild.animate([{ backgroundColor, color, borderRadius }, {}], opts);
    }
  };
}
export function installMotion(el, item, board, { signal, editing }) {
  if (editing) return;
  const m = item.motion ?? {};
  el.dataset.match = m.match || item.title;
  if (!item.motion) return;
  el._prototypeMotion = m;
  if (m.exit && m.exit !== 'none') el.dataset.exit = m.exit;
  if (m.independent) el.firstElementChild.style.overflow = 'auto';
  if (m.position === 'sticky') {
    el.style.position = 'sticky';
    el.style.top = '0';
    el.style.zIndex = 1000;
    el.style.marginInlineStart = 'var(--block-x,0px)';
  }
  if (m.position === 'fixed') {
    const root = board.closest('.prototype-viewport');
    const scroll = () => {
      const y = board.getBoundingClientRect().top;
      const delta = Math.min(
        board.offsetHeight - el.offsetHeight - item.y,
        Math.max(0, (root?.getBoundingClientRect().top ?? 0) - y)
      );
      el.style.translate = '0 ' + Math.max(0, delta) + 'px';
    };
    document.addEventListener('scroll', scroll, { capture: true, signal, passive: true });
    el.style.zIndex = 1000;
    requestAnimationFrame(() => {
      if (!signal.aborted) scroll();
    });
  }
  const content = el.firstElementChild;
  if (!reduced() && [m.hover, m.press, m.selected].some((v) => v && v !== 'none')) {
    content.style.transition =
      'scale ' +
      (m.duration ?? 260) +
      'ms ' +
      (m.easing ?? 'ease') +
      ', translate ' +
      (m.duration ?? 260) +
      'ms, filter ' +
      (m.duration ?? 260) +
      'ms';
    for (const key of ['hover', 'press', 'selected']) if (m[key]) el.dataset[key] = m[key];
    if (
      m.selected &&
      m.selected !== 'none' &&
      !item.events?.some(
        (event) => event.on === 'click' && event.steps.some((step) => step.type === 'state' && !step.target)
      )
    ) {
      el.addEventListener('click', () => el.toggleAttribute('data-active'), { signal });
    }
  }
  if (m.scroll && m.enter && !reduced()) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      play(el, m);
    });
    observer.observe(el);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  } else play(el, m);
}
export function closeAnimated(shell, m, done) {
  const panel = shell.shadowRoot?.querySelector('[part~="panel"]') ?? shell;
  const animation = play(panel, m, true);
  if (animation) animation.finished.then(done, done);
  else done();
}
