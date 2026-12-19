import { demo, choice, disabled, text, toggle, property, cssNumber, cssColor, optionData, snapPoints, modal, trigger } from './settings.js';

const cells = ['移动工作台', '素材归档', '版本发布', '访问权限'].map((label, i) =>
  `<hy-cell label="${label}" value="${i ? '待处理' : '进行中'}" arrow clickable></hy-cell>`).join('');

function feedback(target, event, message) {
  const output = target.ownerDocument.createElement('output');
  output.setAttribute('role', 'status');
  target.after(output);
  target.addEventListener(event, e => { output.textContent = message(e); });
}

function setupKeyboard(keypad) {
  const input = keypad.ownerDocument.createElement('input');
  input.type = 'text';
  input.inputMode = 'none';
  input.placeholder = '点击打开数字键盘';
  input.setAttribute('aria-label', '数字键盘目标');
  input.className = 'keyboard-target';
  keypad.before(input);
  const syncTarget = () => {
    const value = keypad.value;
    input.hidden = !keypad.popup;
    input.value = value;
    keypad.target = keypad.popup ? input : null;
    if (!keypad.popup) keypad.value = value;
  };
  syncTarget();
  keypad.addEventListener('demo-popup', syncTarget);
  input.addEventListener('input', () => keypad.dispatchEvent(new Event('demo-sync')));
  keypad.addEventListener('open-change', e => {
    keypad.dispatchEvent(new Event('demo-sync'));
    if (e.detail.reason === 'confirm') amount.textContent = '已确认 ' + (keypad.value || '0');
  });
  const amount = keypad.ownerDocument.createElement('output');
  amount.className = 'amount';
  const refresh = () => { if (input.value !== keypad.value) input.value = keypad.value; amount.textContent = keypad.value || '0'; };
  refresh();
  keypad.before(amount);
  keypad.addEventListener('value-change', () => keypad.dispatchEvent(new Event('demo-sync')));
  keypad.addEventListener('demo-sync', refresh);
  keypad.addEventListener('key-input', event => {
    if (event.detail.key === 'confirm') amount.textContent = '已确认 ' + (keypad.value || '0');
  });
}

const tabs = [
  { value: 'home', label: '工作台', icon: 'home' },
  { value: 'messages', label: '消息', icon: 'message', badge: '2' },
  { value: 'discover', label: '发现', icon: 'search' },
  { value: 'saved', label: '收藏', icon: 'star', dot: true },
  { value: 'account', label: '账户', icon: 'user' },
];
function renderTabIcons(bar) {
  bar.replaceChildren(...bar.items.filter(item => item.icon).map(item => {
    const icon = bar.ownerDocument.createElement('hy-icon');
    icon.setAttribute('name', item.icon);
    icon.slot = 'icon-' + item.value;
    return icon;
  }));
}

function setTabCount(bar, count) {
  bar.items = [...tabs.slice(0, count - 1), tabs.at(-1)].map(item => ({ ...item, href: '#' + item.value }));
}

const tabCount = {
  key: 'tabCount', label: '导航项数量', fallback: '3', choices: ['2', '3', '4', '5'],
  read: bar => bar.items.length,
  write(bar, value) { setTabCount(bar, Number(value)); renderTabIcons(bar); bar.dispatchEvent(new Event('demo-sync')); },
};

const indexGroups = {
  key: 'groups', label: '索引分组（JSON）', fallback: '', validate: true, multiline: true,
  read: bar => JSON.stringify(Object.fromEntries([...bar.children].map(group => [
    group.dataset.index, [...group.querySelectorAll('hy-cell')].map(cell => cell.label),
  ])), null, 2),
  write(bar, value) {
    let groups;
    try { groups = JSON.parse(value); } catch { return '请输入有效的 JSON 对象'; }
    if (!groups || typeof groups !== 'object' || Array.isArray(groups) ||
      Object.entries(groups).some(([key, labels]) => !key.trim() || key !== key.trim() ||
        !Array.isArray(labels) || labels.some(label => typeof label !== 'string'))) {
      return '请用分组名作为键，值为文字数组，例如 {"A":["安妍"]}';
    }
    const doc = bar.ownerDocument;
    bar.replaceChildren(...Object.entries(groups).map(([key, labels]) => {
      const group = doc.createElement('section');
      group.dataset.index = key;
      const heading = doc.createElement('h3');
      heading.textContent = key;
      group.append(heading, ...labels.map(label => {
        const cell = doc.createElement('hy-cell');
        cell.label = label;
        return cell;
      }));
      return group;
    }));
  },
};

const actionLabel = (selector, label) => ({
  key: selector, label, fallback: '', validate: true,
  read: row => row.querySelector(selector).textContent,
  write(row, value) {
    if (!value.trim()) return '按钮文字不能为空';
    row.querySelector(selector).textContent = value.trim();
  },
});

const border = () => choice('border', '显示分隔线', ['true', 'false']);
const round = () => choice('round', '顶部圆角', ['true', 'false']);
const items = labels => labels.map(label => ({ value: label, label }));
const cityColumns = [[
  { label: '浙江', value: '浙江', children: items(['杭州', '宁波', '温州']) },
  { label: '江苏', value: '江苏', children: items(['南京', '无锡', '苏州']) },
  { label: '广东', value: '广东', children: items(['广州', '深圳', '珠海']) },
]];
const wheelMode = {
  key: 'mode', label: '数据模式', fallback: '单列', choices: ['单列', '多列', '级联'],
  read(picker) {
    const count = picker.columns.length;
    return !count ? '单列' : count > 1 ? '多列' : '级联';
  },
  write(picker, mode) {
    picker.columns = mode === '级联' ? cityColumns : mode === '多列' ? [items(['今天', '明天', '后天']), items(['上午', '下午', '晚上'])] : [];
    picker.dispatchEvent(new Event('demo-sync'));
  },
};
function setupWheel(picker, index) {
  picker.options = items(['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30'])
    .map(option => ({ ...option, disabled: option.value === '10:30' }));
  if (index === 3) wheelMode.write(picker, '级联');
  if (index === 4) wheelMode.write(picker, '多列');
  if (index === 5) {
    picker.setData(['上午', '中午', '下午', '晚上'].map(name => ({ name, id: name })), { label: 'name', value: 'id' });
    wheelTemplate.write(picker, true);
  }
  const status = picker.ownerDocument.createElement('output');
  picker.after(status);
  for (const event of ['value-change', 'values-change', 'confirm', 'cancel']) picker.addEventListener(event, () => {
    status.textContent = (event === 'confirm' ? '已确认 ' : event === 'cancel' ? '已还原 ' : '') + picker.values.join(' · ');
    picker.dispatchEvent(new CustomEvent('demo-sync', { detail: { selectionOnly: true } }));
  });
}

const wheelSelection = {
  key: 'values', label: '选中值（逗号分隔或 JSON 数组）', fallback: '', validate: true, selection: true,
  snapshot: picker => picker.values,
  // Older links stored comma-separated strings. A leading '[' in a legacy ID
  // is literal, even if the ID also happens to be a valid JSON array.
  decodeSnapshot: value => typeof value === 'string' ? value.split(/[,，]/u).map(id => id.trim()) : value,
  acceptsSnapshot: value => Array.isArray(value) && value.every(item => typeof item === 'string'),
  read(picker) {
    const values = picker.values;
    return values.some(id => /[,，]|^\s|\s$|^\[/u.test(id)) ? JSON.stringify(values) : values.join(', ');
  },
  write(picker, value) {
    if (typeof value === 'string') {
      if (!value.trimStart().startsWith('[')) value = value.split(/[,，]/u).map(item => item.trim());
      else {
        try { value = JSON.parse(value); } catch { return '请输入有效的 JSON 数组'; }
      }
    }
    if (!this.acceptsSnapshot(value)) return '每列选中值应为字符串';
    picker.values = value;
  },
};

const placement = () => [toggle('fixed', '固定到屏幕'), toggle('placeholder', '固定时保留占位')];

function asyncGuard(name, label) {
  return {
    key: name, label, choices: ['直接通过', '延迟通过', '拦截'], fallback: '直接通过',
    read: target => target.dataset[name] ?? '直接通过',
    write(target, value) {
      target.dataset[name] = value;
      target[name] = value === '直接通过' ? undefined : () => new Promise(resolve => {
        setTimeout(() => resolve(value === '延迟通过'), 400);
      });
    },
  };
}

function renderActionIcons(sheet) {
  sheet.querySelectorAll('hy-icon[slot]').forEach(icon => icon.remove());
  for (const item of sheet.actions) {
    if (!item.icon) continue;
    const icon = sheet.ownerDocument.createElement('hy-icon');
    icon.slot = 'icon-' + item.value;
    icon.setAttribute('name', item.icon);
    sheet.append(icon);
  }
}

const wheelTemplate = {
  key: 'showIndex', label: '选项显示序号', fallback: false, read: picker => Boolean(picker.optionRenderer),
  write(picker, enabled) {
    picker.optionRenderer = enabled ? (option, i) => {
      const face = picker.ownerDocument.createElement('span');
      face.textContent = String(i + 1).padStart(2, '0') + ' · ' + option.label;
      return face;
    } : null;
  },
};

export const mobileDemos = {
  'nav-bar': demo('导航栏', [text('heading', '标题'), toggle('back', '显示返回按钮'),
    text('back-text', '返回按钮文字'), text('back-label', '返回无障碍标签'), toggle('back-disabled', '禁用返回'),
    text('action-text', '右侧操作文字'), toggle('action-disabled', '禁用右侧操作'), border(), toggle('sticky', '吸附顶部'), ...placement(), toggle('heading-clickable', '允许点击标题'),
    cssNumber('--hy-nav-bar-height', '导航栏高度（px）', 40, 'px', 32), cssColor('--hy-nav-bar-bg-color', '背景颜色'), toggle('safe-area-top', '顶部安全区')],
    'heading="工作台" back action-text="编辑" safe-area-top', '', [['无返回按钮', 'heading="发现"'], ['带文字', 'heading="项目" back back-text="列表" action-text="保存" action-disabled']],
    bar => {
      bar.addEventListener('heading-request', () => { bar.nextElementSibling.textContent = '已点击标题'; });
      feedback(bar, 'back-request', () => '已请求返回');
      bar.addEventListener('action-request', () => { bar.nextElementSibling.textContent = '已点击' + bar.actionText; });
    }),
  'tab-bar': demo('底部导航', [
    tabCount, { ...property('value', '选中项 value', ''), selection: true }, choice('layout', '图文排列', ['vertical', 'horizontal', 'icon']), border(), toggle('sticky', '吸附底部'), ...placement(),
    toggle('route', '模拟路由跳转'), asyncGuard('beforeChange', '切换前检查'),
    cssColor('--hy-tab-bar-active-color', '选中颜色'), cssColor('--hy-tab-bar-inactive-color', '未选中颜色'),
    property('indicator', '显示选中指示线', false),
    choice('indicator-position', '指示线位置', ['top', 'bottom']),
    property('indicatorWidth', '指示线宽度（px）', 28), property('indicatorHeight', '指示线粗细（px）', 3),
    cssNumber('--hy-tab-bar-indicator-radius', '指示线圆角（px）', 2, 'px', 0),
    text('indicator-color', '指示线颜色（留空跟随主题）'),
    property('indicatorAnimated', '滑动动画', true), property('indicatorDuration', '动画时长（ms）', 220),
    cssNumber('--hy-tab-bar-height', '导航栏高度（px）', 44, 'px', 40), disabled(), toggle('safe-area-bottom', '底部安全区'),
    optionData('items', '导航项（JSON）', renderTabIcons),
  ], 'value="home" indicator safe-area-bottom aria-label="工作台页面"', '', [
    ['2 项 · 纯文字', 'value="account" indicator indicator-position="bottom" aria-label="纯文字导航"', ''],
    ['4 项 · 底部指示线', 'value="discover" indicator indicator-position="bottom" indicator-width="40" indicator-height="4" aria-label="四项导航"'],
    ['5 项 · 徽标与圆点', 'value="saved" aria-label="五项导航"'],
  ], (bar, index) => {
    setTabCount(bar, [3, 2, 4, 5][index]);
    if (index !== 1) renderTabIcons(bar);
    bar.addEventListener('navigate', event => {
      event.preventDefault();
      bar.nextElementSibling.textContent = '跳转至 ' + event.detail.url;
    });
    feedback(bar, 'reselect', () => '再次点击 ' + bar.value);
    bar.addEventListener('value-change', () => {
      bar.nextElementSibling.textContent = '已切换到 ' + bar.value;
      bar.dispatchEvent(new Event('demo-sync'));
    });
  }),
  cell: demo('单元格', [text('label', '标题'), text('description', '说明'), text('value', '右侧文字'),
    toggle('arrow', '显示箭头'), choice('arrow-direction', '箭头方向', ['auto', 'left', 'right', 'up', 'down']),
    choice('size', '尺寸', ['default', 'large']), choice('align', '内容对齐', ['center', 'start']),
    toggle('required', '必填标识'), toggle('ellipsis', '超出省略'), border(), toggle('clickable', '可点击'), text('href', '链接地址（仅预览）'), toggle('replace', '替换当前历史记录'), disabled()],
    'label="移动工作台" description="更新导航与个人主页" value="进行中" arrow clickable', '',
    [['带图标', 'label="设置" value="管理" size="large" arrow', '<hy-icon name="settings" slot="icon"></hy-icon>'], ['基础信息', 'label="版本" value="1.0"'], ['禁用', 'label="权限管理" arrow disabled clickable']],
    row => feedback(row, 'cell-activate', event => {
      event.preventDefault();
      return row.href ? '跳转至 ' + row.href : '已选中' + row.label;
    })),
  'cell-group': demo('单元格分组', [text('heading', '分组标题'), toggle('inset', '卡片样式'), border(),
    choice('divider', '行间分隔线', ['true', 'false'])], 'heading="常用功能"', cells,
    [['卡片分组', 'inset heading="项目管理"'], ['无分隔线', 'divider="false" border="false"']],
    group => feedback(group, 'cell-activate', event => '已选择 ' + event.target.label)),
  'notice-bar': demo('通知栏', [text('message', '通知正文'), property('scrollable', '循环滚动', false),
    property('scrollSpeed', '滚动速度（px/s）', 50), property('paused', '暂停滚动', false),
    { key: 'messages', label: '多条通知（每行一条，优先于正文）', multiline: true, fallback: '',
      read: bar => bar.messages.join('\n'), write(bar, value) { bar.messages = value.split('\n'); } },
    property('interval', '多条轮播间隔（ms）', 3000), choice('transition', '多条过渡效果', ['slide', 'fade', 'none']),
    property('scrollDelay', '启动延迟（ms）', 0), property('pauseOnHover', '悬停暂停', false),
    property('wrap', '静态换行', true), text('action-label', '操作文字'),
    cssColor('--hy-notice-bar-color', '文字颜色'), cssColor('--hy-notice-bar-bg-color', '背景颜色'),
    toggle('closable', '允许关闭'), text('close-label', '关闭按钮文字'), property('hidden', '隐藏通知', false)],
    'message="周五 20:00 至 21:00 系统维护，请提前保存工作内容。" scrollable closable', '',
    [['静态通知', 'message="新版本已上线，欢迎体验。" action-label="查看"'],
      ['带图标 · 慢速滚动', 'message="周末开放日预约开始啦，点击活动页查看详情。" scrollable scroll-speed="32"', '<hy-icon slot="icon" name="info" size="15"></hy-icon>'],
      ['自定义通知 · 淡入淡出', 'scrollable interval="2500" transition="fade"', '<strong slot="message-0">提醒 · 有 3 条新消息</strong>']],
    (bar, index) => {
      if (index === 3) bar.messages = ['有 3 条新消息', '周末开放日开始预约', '项目已同步'];
      feedback(bar, 'action-request', () => '已点击通知操作');
      bar.addEventListener('dismiss', () => queueMicrotask(() => bar.dispatchEvent(new Event('demo-sync'))));
    }),
  'pull-refresh': demo('下拉刷新', [property('threshold', '下拉阈值（px）', 56), disabled(),
    property('resistance', '下拉跟随比例（0.1–1）', .55), toggle('hide-button', '隐藏刷新按钮'),
    toggle('data-error', '模拟刷新失败'), text('error-text', '失败提示'), property('errorDuration', '失败提示时长（ms）', 1200),
    text('success-text', '完成提示'), property('successDuration', '完成提示时长（ms）', 800),
    cssNumber('--hy-pull-refresh-duration', '回弹时长（ms）', 180, 'ms', 0),
    text('refresh-label', '按钮文字'), text('pull-text', '下拉提示'), text('release-text', '松开提示'),
    text('refreshing-text', '刷新中提示'), cssNumber('--hy-pull-refresh-max-height', '列表高度（px）', 186)],
    'id="tasks" success-text="刷新成功"', cells, [['自定义刷新动画', 'success-text="完成"', '<span slot="refreshing" class="refresh-sample">正在更新</span><strong slot="release">现在松手</strong>' + cells], ['自定义提示', 'threshold="90" refresh-label="同步" pull-text="下拉同步" release-text="释放同步"']],
    list => {
      feedback(list, 'cell-activate', e => '已选中' + e.target.getAttribute('label'));
      list.addEventListener('refresh', () => setTimeout(() => {
        if (!list.isConnected) return;
        const success = !list.hasAttribute('data-error');
        list.finishRefresh(success);
        list.nextElementSibling.textContent = success ? '待办列表已更新' : '刷新失败，请重试';
      }, 480));
    }),
  'swipe-cell': demo('侧滑操作', [property('swipeToDelete', '滑动删除', false),
    property('startWidth', '首侧宽度（0 自动）', 0), property('endWidth', '尾侧宽度（0 自动）', 0), asyncGuard('beforeDelete', '删除前检查'),
    property('threshold', '展开比例（0–1）', .5), property('closeOnAction', '点击操作后收起', false),
    property('closeOnOutside', '点击外部收起', true), text('start-label', '起始侧按钮标签'),
    choice('side', '展开侧', ['end', 'start']), property('open', '展开操作', false),
    actionLabel('[slot=start-actions]', '置顶按钮文字'), actionLabel('[data-read]', '已读按钮文字'),
    actionLabel('[data-swipe-delete]', '删除按钮文字'), cssColor('--hy-accent-strong-color', '操作背景颜色'),
    cssColor('--hy-danger-color', '删除背景颜色'),
    property('deleteThreshold', '删除阈值（px）', 160), text('actions-label', '更多操作按钮文字'), disabled(),
    cssNumber('--hy-swipe-cell-duration', '过渡时长（ms）', 180, 'ms', 0), text('row-key', '记录标识')],
    'row-key="resource-review" actions-label="资源审核的更多操作" swipe-to-delete close-on-action',
    '<hy-cell label="资源审核" description="右滑置顶，左滑已读或删除"></hy-cell><button slot="start-actions" class="row-action">置顶</button><button class="row-action" slot="actions" data-read>已读</button><button class="row-action danger" slot="actions" data-swipe-delete>删除</button>',
    [['仅展开操作', 'actions-label="版本快报的更多操作"', '<hy-cell label="版本快报" description="左滑显示操作按钮"></hy-cell><button class="row-action" slot="actions" data-read>已读</button>']],
    row => {
      const cell = row.querySelector('hy-cell');
      row.addEventListener('open-change', () => row.dispatchEvent(new Event('demo-sync')));
      row.querySelector('[slot=start-actions]')?.addEventListener('click', () => { cell.value = '已置顶'; });
      row.querySelector('[data-read]').addEventListener('click', () => { cell.value = '已读'; });
      const remove = row.querySelector('[data-swipe-delete]');
      if (!remove) return;
      const restore = row.ownerDocument.createElement('button');
      restore.className = 'restore-row';
      restore.textContent = '已删除 · 撤销';
      restore.hidden = true;
      row.after(restore);
      remove.addEventListener('click', () => {
        row.open = false;
        row.hidden = true;
        restore.hidden = false;
        restore.focus({ preventScroll: true });
      });
      restore.addEventListener('click', () => {
        restore.hidden = true;
        row.hidden = false;
        row.shadowRoot.querySelector('[part="toggle"]').focus({ preventScroll: true });
      });
    }),
  'number-keyboard': demo('数字键盘', [toggle('decimal', '显示小数点'), disabled(), text('confirm-label', '确认按钮文字'),
    { key: 'popup', label: '弹出键盘', fallback: false, read: pad => pad.popup, write(pad, enabled) {
      pad.popup = enabled;
      pad.dispatchEvent(new Event('demo-popup'));
    } }, property('open', '打开弹层', false), property('closeOnOutside', '点击外部关闭', true),
    property('closeOnConfirm', '确认后关闭', true),
    { key: 'value', label: '输入值', fallback: '', read: pad => pad.value, write(pad, value) {
      pad.value = value;
      pad.dispatchEvent(new Event('demo-sync'));
    } }, property('maxLength', '最大长度（0 不限）', 0), text('heading', '标题'), property('random', '随机数字顺序', false), choice('extra-key', '额外按键（优先于小数点）', ['', '00', 'X']),
    toggle('hide-confirm', '隐藏确认键'), toggle('hide-delete', '隐藏删除键'), toggle('loading', '提交中'),
    text('delete-label', '删除按钮文字'), toggle('safe-area-bottom', '底部安全区')],
    'value="" maxlength="10" decimal confirm-label="确认输入" aria-label="数字键盘"', '', [['整数键盘', 'value="" confirm-label="完成" extra-key="00"'], ['乱序键盘', 'value="" random hide-confirm'], ['弹出键盘', 'popup value=""']], setupKeyboard),
  'action-sheet': demo('操作面板', [...modal(), text('description', '面板说明'), property('closeOnSelect', '选择后关闭', true), round(),
    toggle('hide-cancel', '隐藏取消按钮'), property('cancelText', '取消按钮文字', ''), toggle('close-on-popstate', '历史回退时关闭'), optionData('actions', '操作项（JSON）', renderActionIcons)],
    'heading="页面操作"', '', [['无取消按钮', 'heading="分享" hide-cancel'], ['加载、禁用和危险操作', 'heading="文件管理" description="请选择文件操作"']], (sheet, index) => {
      sheet.actions = index === 2 ? [{ label: '同步中', value: 'sync', loading: true }, { label: '归档', value: 'archive', disabled: true },
        { label: '删除', value: 'delete', description: '移至回收站', danger: true }] : items(index ? ['复制链接', '分享给朋友'] : ['收藏', '置顶', '归档']);
      if (!index) {
        sheet.actions = sheet.actions.map((item, i) => ({ ...item, icon: ['star', 'home', 'folder'][i] }));
        renderActionIcons(sheet);
      }
      trigger(sheet, ['打开操作面板', '打开分享面板', '打开文件管理'][index], () => sheet.showModal());
      const exit = sheet.ownerDocument.createElement('button');
      exit.textContent = '返回示例';
      exit.className = 'restore-row';
      exit.addEventListener('click', () => sheet.close());
      sheet.append(exit);
      exit.dataset.demoClose = '';
      feedback(sheet, 'action-select', event => '已选择' + event.detail.value);
    }),
  'index-bar': demo('字母索引', [text('aria-label', '索引标签'), cssNumber('--hy-index-bar-height', '列表高度（px）', 300),
    choice('rail-position', '索引位置', ['end', 'start']), toggle('sticky', '固定当前分组'), toggle('hide-indicator', '隐藏拖动提示'), disabled(),
    property('stickyOffsetTop', '吸顶偏移（px）', 0), { key: 'portal', label: '提示挂载到页面', fallback: false,
      read: bar => Boolean(bar.indicatorContainer), write(bar, enabled) { bar.indicatorContainer = enabled ? bar.ownerDocument.body : null; } },
    cssColor('--hy-index-bar-highlight-color', '高亮背景颜色'),
    cssNumber('--hy-index-bar-rail-width', '索引栏宽度（px）', 44), indexGroups], 'id="directory" aria-label="联系人索引"',
    Object.entries({ A: ['安妍', '艾文'], B: ['白禾', '柏川'], L: ['林纸', '李岸'], M: ['马曦', '孟仪'], Z: ['周汀', '赵宁'] })
      .map(([letter, names]) => `<section data-index="${letter}"><h3>${letter}</h3>${names.map(name => `<hy-cell label="${name}"></hy-cell>`).join('')}</section>`).join(''),
    [['紧凑列表', 'sticky rail-position="start" style="--hy-index-bar-height:200px;--hy-index-bar-rail-width:32px"']]),
  'wheel-picker': demo('滚轮选择', [wheelSelection, disabled(), text('aria-label', '选择器标签'),
    property('inertia', '启用惯性', true), property('inertiaDuration', '惯性时长（ms）', 320),
    wheelMode, property('threeDimensional', '3D 滚轮', false), wheelTemplate, choice('visible-rows', '可见行数', ['5', '3', '7', '9', '11']), property('readOnly', '只读', false), toggle('loading', '加载中'),
    text('loading-text', '加载提示'), text('empty-text', '空数据提示'), toggle('show-toolbar', '显示工具栏'), text('heading', '标题'),
    text('confirm-label', '确认文字'), text('cancel-label', '取消文字'), cssNumber('--hy-wheel-picker-row-height', '单行高度（px）', 44),
    optionData('options', '单列选项（JSON）'), optionData('columns', '多列或级联选项（JSON）')],
    'value="10:00" aria-label="可预约时段" heading="预约时段" show-toolbar inertia-duration="320"', '',
    [['无惯性', 'value="10:00" inertia="false"'], ['禁用状态', 'value="09:00" disabled'],
      ['省市联动', 'heading="选择城市" show-toolbar visible-rows="3"'], ['独立多列', 'heading="选择日期与时段" show-toolbar visible-rows="3"'], ['3D 滚轮 · 自定义字段', 'three-dimensional value="中午"']], setupWheel),
  'bottom-panel': demo('底部面板', [
    property('minHeight', '最小高度（px）', 0), property('initialHeight', '打开高度（px）', 0), property('maxHeight', '最大高度（px）', 0),
    snapPoints(), property('snapIndex', '当前吸附索引', 0), property('closeThreshold', '下拉关闭阈值（px）', 64),
    property('dragToClose', '允许下拉关闭', true), property('resizeDisabled', '禁用拖动', false),
    property('nonModal', '非模态浮动面板', false), property('contentDraggable', '拖动内容区调整高度', false), property('magnetic', '松手吸附', true),
    property('dragHeader', '允许拖动标题', false), toggle('hide-handle', '禁用拖动时隐藏手柄'), round(),
    cssNumber('--hy-bottom-panel-handle-height', '手柄高度（px）', 24), cssNumber('--hy-bottom-panel-duration', '吸附时长（ms）', 180, 'ms', 0),
    property('closeAnimated', '关闭时收起动画', true), property('closeDuration', '收起时长（ms）', 180),
    ...modal(), property('showFooter', '显示底部操作', false), property('okText', '确认文字', ''), property('cancelText', '取消文字', ''),
  ], 'heading="预约详情" show-footer="false" min-height="260" initial-height="260" max-height="620"',
  '<button type="button" data-demo-close>返回示例</button><hy-cell label="时段" value="10:00"></hy-cell><hy-cell label="地点" value="协作间 02"></hy-cell>' + cells,
  [['无收起动画', 'heading="会议安排" initial-height="440" close-animated="false"'], ['浮动面板', 'heading="附近站点" non-modal initial-height="240" show-footer="false"']], (panel, index) => {
    panel.snapPoints = [260, 440, 620];
    panel.querySelector('button').addEventListener('click', () => panel.close());
    trigger(panel, index ? '查看会议安排' : '打开底部面板', () => panel.showModal());
  }),
  'submit-bar': demo('底部提交栏', [text('label', '摘要标题'), text('value', '摘要金额'), text('action-label', '按钮文字'),
    text('secondary-label', '次按钮文字'), toggle('use-grouping', '金额分组'), text('locale', '数字区域（如 de-DE）'),
    text('price', '最小货币单位金额（优先）'), text('currency', '货币符号'), property('decimalLength', '小数位数', 2),
    text('tip', '顶部提示'), text('suffix-label', '金额后缀'), text('loading-label', '提交中按钮文字'), toggle('round', '圆角按钮'),
    choice('text-align', '摘要对齐', ['start', 'end']), cssColor('--hy-submit-bar-value-color', '金额颜色'), cssColor('--hy-button-solid-bg-color', '按钮颜色'),
    disabled(), toggle('loading', '加载中'), toggle('sticky', '吸附底部'), toggle('safe-area-bottom', '底部安全区')],
    'label="合计" value="¥39.00" action-label="提交订单"', '', [['提交中', 'label="合计" value="¥78.00" loading'],
      ['不可提交', 'label="合计" value="¥0.00" disabled'], ['分组金额与双按钮', 'price="1280999" use-grouping locale="zh-CN" secondary-label="存草稿" action-label="结算"'], ['带提示和后缀', 'label="实付" price="1290" suffix-label=" / 月" tip="首月免配送费" round action-label="订阅"']],
    bar => {
      feedback(bar, 'submit-request', () => '已提交订单，合计 ' + bar.formattedValue);
      bar.addEventListener('secondary-request', () => { bar.nextElementSibling.textContent = '已点击 ' + bar.secondaryLabel; });
    }),
};
