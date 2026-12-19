import { demo, disabled, text, toggle, property, cssNumber, modal, trigger, number, choice, sizes, optionData, cssColor } from './settings.js';
import { nightMessages } from '../barrage-demo.js';

function setupIcon(icon, index) {
  if (!index) return;
  const doc = icon.ownerDocument;
  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = icon.name;
  button.addEventListener('click', () => {
    const sample = doc.querySelector('main > section:first-child hy-icon');
    sample.name = icon.name;
    sample.dispatchEvent(new Event('demo-sync'));
    doc.querySelector('main').scrollTop = 0;
  });
  icon.closest('section').querySelector('h2').replaceChildren(button);
}

const options = ['设计', '工程', '审核'].map((label, index) => ({ label, value: ['design', 'engineering', 'review'][index] }));
const choices = target => { target.options = options; };
const nested = target => { target.options = [{ label: '项目', value: 'project', children: options }]; };
const clear = () => toggle('allow-clear', '可清除');
const loading = () => toggle('loading', '加载中');
const heading = () => text('heading', '标题');
const placeholder = () => text('placeholder', '占位文字');
const direction = () => choice('direction', '方向', ['horizontal', 'vertical']);
const position = () => choice('placement', '位置', ['bottom', 'top', 'left', 'right']);
const label = () => text('label', '文字');
const rows = ['设计稿', '开发记录', '审核意见', '版本历史', '交付清单'];
const blocks = rows.slice(0, 3).map(item => `<div class="block">${item}</div>`).join('');
const avatar = '../assets/haiyue-logo.png';
const sampleImage = `src="${avatar}" alt="Haiyue" width="180" height="108"`;
const mainInput = '<hy-input name="title" aria-label="项目名称" value="移动工作台" allow-clear></hy-input>';
const formItem = `<hy-form-item label="项目名称" name="title" required>${mainInput}</hy-form-item>`;
const columns = ['名称', '状态'].map((title, index) => ({ title, key: index ? 'state' : 'name', dataIndex: index ? 'state' : 'name' }));

function output(target) {
  const status = target.ownerDocument.createElement('output');
  status.setAttribute('role', 'status');
  target.after(status);
  return status;
}

function setupQuantity(group) {
  const [decrease, increase] = group.children;
  const count = output(group);
  let value = 1;
  function update(delta) {
    value += delta;
    count.textContent = value + ' 份';
    decrease.toggleAttribute('disabled', value <= 1);
    increase.toggleAttribute('disabled', value >= 9);
  }
  decrease.addEventListener('click', () => update(-1));
  increase.addEventListener('click', () => update(1));
  update(0);
}

function rangeConstraint(name, label, fallback) {
  return {
    ...property(name, label, fallback),
    write(range, value) {
      range[name] = value;
      // Bounds and step can normalize the other values without a user drag.
      range.dispatchEvent(new Event('demo-sync'));
    },
  };
}

export function iconDemo(names) {
  const name = names.length ? choice('name', '图标名称', names) : text('name', '图标名称');
  return demo('图标', [{ ...name, selection: true }, number('size', '尺寸（px）', 36), text('color', '颜色'), number('rotate', '旋转角度', 0)],
    'name="gamepad" size="36"', '', names.map(name => [name, 'name="' + name + '" size="26"']), setupIcon);
}

export const basics = {
  'text-ellipsis': demo('文本省略', [
    { ...property('content', '文本内容', ''), multiline: true },
    property('rows', '保留行数', 2), choice('position', '省略位置', ['end', 'start', 'middle']),
    property('dots', '省略符号', '…'), property('expandable', '允许展开', true),
    property('expandText', '展开文字', '展开'), property('collapseText', '收起文字', '收起'),
    { ...toggle('expanded', '展开状态'), selection: true },
  ], 'rows="2" expand-text="阅读全文" collapse-text="收起"',
  '沿海岸往北走，穿过松林就能看见白色的灯塔。日落前，渔船陆续回到港口，海面上映着一条金色的路。等天色完全暗下来，抬头还能看到远处山脊上的第一颗星。', [
    ['单行 · 保留末尾', 'position="start" expandable="false"', '海岸观察站 / 冬季航拍素材 / 灯塔与渔港 / 2026-12-13 现场记录'],
    ['中间省略', 'position="middle" expandable="false"', '海岸观察站_冬季航拍素材_灯塔与渔港_高分辨率原片_2026-12-13_最终剪辑.mov'],
  ], target => target.addEventListener('expand-change', () => target.dispatchEvent(new Event('demo-sync')))),
  barrage: demo('弹幕', [
    property('fontSize', '字号（px）', 18), text('color', '默认颜色'),
    { key: 'highlight', label: '“前方高能！”颜色', fallback: '', validate: true,
      read: target => target.items[1].color,
      write(target, value) {
        if (!CSS.supports('color', value)) return '请输入有效颜色';
        target.items = nightMessages(value);
      } },
    property('rows', '行数', 3), property('duration', '每轮时长（ms）', 12000), toggle('paused', '暂停滚动'),
  ], 'class="night-sky" color="#ffffff" font-size="18"', '', [
    ['单行弹幕', 'class="night-sky" rows="1" color="#c3edf8" duration="20000"'],
    ['混合字号与颜色', 'class="night-sky" rows="2" color="#ffffff"'],
  ], (target, index) => {
    target.items = index === 2
      ? ['星空直播', { text: '山顶见！', color: '#ffda84', fontSize: 26 }, '准备出发', { text: '晚风刚刚好', color: '#8ff4d9', fontSize: 20 }]
      : nightMessages();
  }),
  alert: demo('警告提示', [text('message', '提示文字'), text('description', '说明'),
    choice('type', '类型', ['info', 'success', 'warning', 'error']), toggle('show-icon', '显示图标'), toggle('closable', '允许关闭')],
    'type="info" message="项目进度仅对团队成员可见" show-icon', '',
    [['成功', 'type="success" message="项目已保存" show-icon'], ['可关闭', 'type="warning" message="存储空间不足" closable']]),
  'auto-complete': demo('自动补全', [placeholder(), clear(), loading(), disabled()], 'placeholder="输入部门名称" allow-clear', '',
    [['预填内容', 'value="设计"']], choices),
  avatar: demo('头像', [text('text', '头像文字'), choice('shape', '形状', ['circle', 'square']), number('size', '大小（px）', 44)],
    'text="林" size="44"', '', [['方形', 'text="艾" shape="square"'], ['图片', `src="${avatar}" alt="Haiyue" size="64"`]]),
  'avatar-group': demo('头像组', [property('gap', '间距（px）', -4), number('max', '最多显示', 3), toggle('separated', '显示分隔描边')],
    'gap="-4" separated max="3"', ['林', '白', '艾', '马'].map(name => `<hy-avatar text="${name}"></hy-avatar>`).join(''),
    [['留白间隔', 'gap="8"']]),
  badge: demo('徽标', [text('text', '状态文字'), choice('status', '状态', ['processing', 'success', 'warning', 'error', 'default']), toggle('dot', '圆点'),
    text('count', '数字'), number('overflow-count', '最大显示数', 99), toggle('show-zero', '显示零'), toggle('drag-removable', '拖动移除'),
    number('remove-distance', '移除距离（px）', 80), text('color', '标记颜色')],
    'status="processing" text="进行中"', '', [['数量上限', 'count="125" overflow-count="99"'], ['状态', 'status="success" text="已完成"']]),
  button: demo('按钮', [text('label', '按钮文字'), choice('variant', '外观', ['solid', 'outlined']),
    choice('icon-position', '图标位置', ['start', 'end']), { ...loading(),
      read: button => button.hasAttribute('data-configured-loading'),
      write(button, enabled) {
        button.toggleAttribute('data-configured-loading', enabled);
        button.loading = enabled || button.hasAttribute('data-saving');
      } }, disabled(), property('animated', '启用动画', true),
    property('animationDuration', '动画时长（ms）', 160), cssNumber('--hy-button-radius', '圆角（px）', 4, 'px', 0),
    cssColor('--hy-button-solid-bg-color', '实心背景色'), cssColor('--hy-button-solid-text-color', '实心文字色')],
    'label="保存项目" variant="solid"', '<hy-icon slot="icon" name="save"></hy-icon>',
    [['描边', 'label="查看详情" variant="outlined"', ''], ['加载中', 'label="正在提交" loading variant="solid"', ''], ['禁用', 'label="暂不可用" disabled', '']],
    (button, index) => {
      if (index) return;
      const result = output(button);
      button.addEventListener('click', () => {
        button.toggleAttribute('data-saving', true);
        button.loading = true;
        result.textContent = '';
        setTimeout(() => {
          button.removeAttribute('data-saving');
          button.loading = button.hasAttribute('data-configured-loading');
          result.textContent = '项目已保存';
        }, 420);
      });
    }),
  'button-group': demo('按钮组', [choice('orientation', '方向', ['horizontal', 'vertical']), property('animated', '启用动效', false), property('animationDuration', '动效时长（ms）', 160)],
    'aria-label="数量调整"', '<hy-button icon-only aria-label="减少份数"><hy-icon slot="icon" name="minus"></hy-icon></hy-button><hy-button icon-only aria-label="增加份数"><hy-icon slot="icon" name="plus"></hy-icon></hy-button>',
    [['纵向排列', 'orientation="vertical" aria-label="纵向数量调整"']], setupQuantity),
  card: demo('卡片', [text('heading', '卡片标题'), toggle('hoverable', '悬停效果'), loading(), property('bordered', '显示边框', true)],
    'heading="项目进度"', '本周已完成 6 项任务。', [['加载中', 'heading="待办事项" loading']]),
  checkbox: demo('复选框', [text('label', '选项文字'), toggle('checked', '选中'), toggle('indeterminate', '半选'), disabled()],
    'label="同时归档"', '', [['半选', 'label="全选" indeterminate'], ['禁用', 'label="已归档" checked disabled']]),
  'color-picker': demo('颜色选择', [text('value', '颜色值'), toggle('alpha', '透明度'), disabled()], 'value="#386fde"', '',
    [['含透明度', 'alpha value="#16a39399"']]),
  'color-picker-panel': demo('颜色面板', [text('value', '颜色值'), toggle('alpha', '透明度'), toggle('show-channels', '显示通道')],
    'value="#386fde" alpha', '', [['渐变', 'mode="gradient" show-channels']]),
  descriptions: demo('描述列表', [heading(), number('column', '列数', 1), toggle('bordered', '显示边框'), choice('layout', '布局', ['horizontal', 'vertical'])],
    'heading="项目信息" column="1" bordered', '', [['纵向排列', 'column="2" layout="vertical"']], target => {
      target.items = [{ key: 'name', label: '名称', value: '工作台' }, { key: 'status', label: '状态', value: '已发布' }];
    }),
  divider: demo('分隔线', [text('label', '分隔文字'), choice('text-placement', '文字位置', ['center', 'left', 'right', 'start', 'end']),
    choice('line-style', '线型', ['solid', 'dashed', 'dotted']), number('thickness', '粗细（px）', 1)],
    'label="待上传附件"', '', [['无文字', ''], ['偏左', 'label="上传中" text-placement="left" line-style="dashed"'],
      ['偏右', 'label="已完成" text-placement="right" line-style="dotted" thickness="2"']]),
  empty: demo('空状态', [text('description', '空状态说明'), choice('size', '尺寸', ['small', 'default'])],
    'description="暂无附件" size="small"', '', [['默认大小', 'description="未找到结果"']]),
  form: demo('表单', [choice('layout', '布局', ['vertical', 'horizontal', 'inline']), disabled(), text('label-width', '标签宽度')],
    'layout="vertical"', formItem, [['水平标签', 'layout="horizontal" label-width="80px"']]),
  'form-item': demo('表单项', [label(), text('help', '帮助文字'), text('error', '错误信息'), toggle('required', '必填')],
    'label="项目名称" help="便于团队搜索"', mainInput, [['校验错误', 'label="名称" required error="名称已存在"']]),
  icon: iconDemo([]),
  image: demo('图片', [choice('fit', '填充方式', ['contain', 'cover', 'fill', 'none', 'scale-down']), number('width', '宽度（px）', 180),
    number('height', '高度（px）', 108), property('preview', '允许预览', true), text('alt', '替代文字'), choice('loading', '加载方式', ['eager', 'lazy']),
    property('checkerboard', '预览时显示透明区域棋盘格', false)], sampleImage + ' fit="contain"', '',
    [['裁切覆盖', sampleImage + ' fit="cover"'], ['拉伸', sampleImage + ' fit="fill"']]),
  'image-preview': demo('图片预览', [number('initial-zoom', '初始倍率', 1), number('zoom-step', '缩放步长', .25),
    choice('toolbar-position', '工具栏位置', ['top', 'bottom']), property('loop', '循环切换', true),
    property('wheelZoom', '滚轮缩放', true), property('closeOnMask', '点击遮罩关闭', true),
    property('checkerboard', '透明区域棋盘格', false), cssNumber('--hy-image-preview-checker-size', '单格大小（px）', 10)],
    'initial-zoom="1" toolbar-position="top" checkerboard', '',
    [['底部工具栏', 'initial-zoom="1.5" toolbar-position="bottom"']], target => {
      const caption = '左右滑动切图 · 双击或双指缩放 · 放大后拖动';
      target.images = [{ src: avatar, alt: 'Haiyue', caption },
        { src: '../assets/prototype-studio.jpg', alt: '原型编辑器', caption }];
      trigger(target, '打开图片预览', () => target.show(0));
    }),
  input: demo('输入框', [{ ...property('value', '输入值', ''), share: input => input.type !== 'password',
    inputType: input => input.type === 'password' ? 'password' : 'text' }, placeholder(),
    { ...choice('type', '输入类型', ['text', 'number', 'password', 'search', 'textarea', 'color']),
      write(input, type) {
        if (input.type === 'password' && type !== 'password') input.value = '';
        input.type = type;
        input.dispatchEvent(new Event('demo-sync'));
      } },
    text('prefix', '前缀'), text('suffix', '后缀'), clear(), toggle('show-count', '显示计数'), text('maxlength', '字数上限'),
    text('pattern', '校验表达式'), toggle('required', '必填'), toggle('readonly', '只读'), disabled()],
    'id="mobile-shared-input" aria-label="项目名称" placeholder="输入项目名称" value="移动工作台" allow-clear', '',
    [['带前缀', 'prefix="https://" placeholder="example.com"'], ['只读', 'value="已归档" readonly'], ['禁用', 'value="不可编辑" disabled']]),
  search: { tag: 'input', ...demo('搜索框', [
    placeholder(), text('search-label', '搜索按钮文字'), property('value', '输入值', ''), text('prefix', '前缀'), text('maxlength', '字数上限'), clear(), toggle('readonly', '只读'), disabled(),
    choice('search-shape', '输入框形状', ['round', 'square']),
    cssColor('--hy-input-search-bar-bg', '搜索栏底色'), cssColor('--hy-input-search-field-bg', '输入框背景色'),
    cssColor('--hy-input-search-text-color', '输入文字颜色'), cssColor('--hy-input-search-color', '搜索图标颜色'),
  ], 'type="search" search-shape="round" aria-label="搜索项目" search-label="执行搜索" placeholder="名称或关键词" allow-clear', '',
    [['带初始值', 'type="search" search-shape="round" value="设计" aria-label="搜索部门" search-label="查找部门" allow-clear'],
      ['自定义底色', 'type="search" search-shape="round" style="--hy-input-search-bar-bg:var(--hy-accent-strong-color);--hy-input-search-field-bg:var(--hy-surface-elevated-color);--hy-input-search-color:var(--hy-accent-color)" placeholder="搜索文件或文件夹" aria-label="搜索文件" search-label="查找文件" allow-clear'],
      ['方角输入框', 'type="search" search-shape="square" placeholder="输入联系人姓名" aria-label="搜索联系人" search-label="查找联系人" allow-clear']], search => {
      const status = output(search);
      search.addEventListener('search', () => { status.textContent = search.value.trim() ? '已搜索「' + search.value.trim() + '」' : '请输入搜索关键词'; });
      search.addEventListener('value-change', () => { if (!search.value) status.textContent = ''; });
    }) },
  textarea: { tag: 'input', ...demo('文本域', [number('rows', '初始行数', 2), number('max-rows', '最大行数', 4), number('maxlength', '字数上限', 100),
    toggle('autosize', '自动增高'), toggle('show-count', '显示计数'), property('value', '输入值', ''), placeholder(), clear(), toggle('readonly', '只读'), disabled()],
    'type="textarea" aria-label="项目备注" placeholder="添加备注" rows="2" max-rows="4" maxlength="100" autosize show-count', '',
    [['固定高度', 'type="textarea" rows="4" placeholder="输入说明"']]) },
  'input-number': demo('数字输入', [property('min', '最小值', 1), property('max', '最大值', 12), property('step', '步长', 1), text('unit', '单位'), property('value', '当前数值', 2), text('precision', '小数位'), toggle('step-strict', '严格步长'), toggle('readonly', '只读'), disabled()],
    'aria-label="数量" value="2" min="1" max="12"', '', [['小数步长', 'value="1.5" step="0.5" precision="1" unit="kg"']]),
  'input-otp': demo('验证码', [property('length', '位数', 6), property('mask', '掩码（圆点）', false), property('alphanumeric', '允许输入字母', false),
    cssNumber('--hy-input-otp-digit-width', '输入格宽度（px）', 44), disabled()], 'length="6" aria-label="短信验证码"', '',
    [['掩码', 'length="4" value="1234" mask aria-label="四位验证码"'], ['字母与数字', 'length="5" alphanumeric value="A2B3C" aria-label="字母验证码"']]),
  'input-tag': demo('标签输入', [placeholder(), number('max-count', '上限', 5), disabled()], 'placeholder="输入后回车" max-count="5"', '',
    [['禁用', 'disabled']], target => { target.values = ['项目', '设计']; }),
  mentions: demo('提及', [text('prefix', '前缀'), placeholder(), number('rows', '行数', 2), disabled()],
    'placeholder="输入 @ 选择部门" prefix="@" rows="2"', '', [['话题', 'prefix="#" placeholder="输入 # 选择话题"']], choices),
  'qr-code': demo('二维码', [text('value', '内容'), number('size', '尺寸（px）', 144), text('color', '前景色')],
    'value="Haiyue UI" size="144" color="#172039" background-color="#fff"', '', [['小尺寸', 'value="Mobile" size="96" color="#26607c" background-color="#fff"']]),
  radio: demo('单选框', [text('label', '选项文字'), toggle('checked', '当前选中'), disabled()],
    'label="团队" checked', '', [['未选中', 'label="仅自己"'], ['禁用', 'label="公开" disabled']]),
  signature: demo('手写签名', [text('pen-color', '笔迹颜色'), property('lineWidth', '笔宽（px）', 3), text('background-color', '画布底色'),
    cssNumber('--hy-signature-height', '画布高度（px）', 200, 'px', 60), placeholder(), toggle('hide-toolbar', '隐藏工具栏'), disabled()],
    'pen-color="#233956" background-color="#ffffff" aria-label="手写签名" placeholder="请在此处签名"', '',
    [['透明背景', 'pen-color="#367fde" line-width="4" aria-label="透明背景签名"']], pad => {
      const result = pad.ownerDocument.createElement('img');
      result.alt = '签名 PNG 预览';
      result.hidden = true;
      pad.after(result);
      pad.addEventListener('signature-submit', event => {
        result.src = event.detail.dataURL;
        result.hidden = false;
      });
      pad.addEventListener('signature-change', () => {
        result.hidden = true;
        result.removeAttribute('src');
      });
    }),
  range: demo('滑块', [rangeConstraint('min', '最小值', 0), rangeConstraint('max', '最大值', 100), rangeConstraint('step', '步长', 1), toggle('show-value', '显示数值'),
    { ...property('value', '数值', 60), selection: true }, toggle('range', '区间模式'),
    { ...number('lower-value', '下限', 20), selection: true, read: range => range.lowerValue },
    { ...number('upper-value', '上限', 75), selection: true, read: range => range.upperValue }, disabled(),
    toggle('show-value-on-drag', '仅拖拽时显示数值')],
    'min="0" max="100" value="60" lower-value="20" upper-value="75" show-value aria-label="项目进度"', '', [
      ['范围选择', 'range lower-value="20" upper-value="75" show-value'],
      ['自定义拖拽按钮 · 拖动显示数值', 'class="range-grip" value="40" show-value-on-drag aria-label="自定义拖拽按钮"'],
      ['自定义轨道 · 渐变填充与斜纹底轨', 'class="range-gradient" value="64" show-value-on-drag aria-label="自定义轨道"'],
    ], (range, index) => {
      if (!index) range.addEventListener('value-change', () => range.dispatchEvent(new Event('demo-sync')));
    }),
  rate: demo('评分', [number('count', '总数', 5), number('value', '评分', 3), toggle('allow-half', '允许半星'), property('allowClear', '允许清除', true), text('character', '评分字符'), property('readOnly', '只读', false), disabled()],
    'value="3"', '', [['半星', 'allow-half value="4.5"']]),
  ribbon: demo('缎带', [text('text', '文字'), text('color', '颜色'), choice('placement', '位置', ['end', 'start'])],
    'text="精选" color="#278c86"', '<div class="block">本周推荐</div>', [['靠左', 'text="新品" placement="start"']]),
  switch: demo('开关', [text('label', '开关文字'), choice('size', '尺寸', ['default', 'small']), toggle('checked', '开启'), loading(), disabled()],
    'label="接收通知" checked', '', [['加载中', 'label="同步" loading'], ['禁用', 'label="定位" disabled']]),
  tag: demo('标签', [text('label', '标签文字'), choice('variant', '外观', ['default', 'primary', 'success', 'warning', 'error']),
    toggle('checkable', '可选中'), toggle('closable', '可关闭')], 'label="设计" variant="primary"', '',
    [['可关闭', 'label="已完成" variant="success" closable'], ['可选中', 'label="待审核" checkable']]),
  typography: demo('排版', [text('value', '正文'), toggle('copyable', '可复制'), toggle('editable', '可编辑'), number('lines', '行数', 2)],
    'value="海月工作台" editable copyable lines="2"', '', [['标题', 'value="项目概览" as="h2"']]),
  backtop: demo('回到顶部', [number('visibility-height', '显示阈值（px）', 0), choice('behavior', '滚动方式', ['smooth', 'instant']), disabled()],
    'inline visibility-height="0"', '', [['即时返回', 'inline visibility-height="0" behavior="instant"']], target => {
      const area = target.ownerDocument.createElement('div');
      area.className = 'scroll-sample';
      area.innerHTML = blocks + blocks;
      target.before(area);
      target.target = area;
      area.scrollTop = 80;
    }),
  'float-button': demo('悬浮按钮', [text('label', '无障碍标签'), disabled(), cssNumber('--hy-float-button-size', '尺寸（px）', 44)],
    'inline label="添加"', '', [['禁用', 'inline disabled', '编辑']]),
  upload: demo('上传', [label(), toggle('multiple', '多文件'), toggle('drag', '拖放'), disabled()],
    'label="选择文件" auto-upload="false"', '', [['多文件', 'multiple drag auto-upload="false" label="选择多个文件"']]),
};

const entries = rows.slice(0, 3).map((title, i) => ({ key: String(i), title }));
const triggerButton = '<button slot="trigger" class="block">点击查看</button>';
const syncDateFields = target => target.dispatchEvent(new Event('demo-sync'));
const dateFields = [
  { ...choice('picker', '日期类型', ['date', 'datetime', 'month', 'year', 'week', 'quarter']),
    write(target, value) { target.picker = value; syncDateFields(target); } },
  { key: 'mode', label: '选择模式', fallback: '单选', choices: ['单选', '范围', '多选'],
    read: target => target.range ? '范围' : target.multiple ? '多选' : '单选',
    write(target, value) { target.range = value === '范围'; target.multiple = value === '多选'; syncDateFields(target); } },
  { key: 'values', label: '选中值（多项用逗号分隔）', fallback: '', validate: true, selection: true,
    read: target => target.range ? target.values?.join(', ') ?? '' : target.multiple ? target.multipleValues.join(', ') : target.value,
    write(target, value) {
      const items = value.split(/[,，]/u).map(item => item.trim()).filter(Boolean);
      if (target.range) {
        if (items.length && items.length !== 2) return '请填写起点和终点';
        target.values = items.length ? items : null;
      } else if (target.multiple) target.multipleValues = items;
      else target.value = value;
      syncDateFields(target);
    } },
  text('min', '最早日期'), text('max', '最晚日期'), toggle('need-confirm', '需要确认'), disabled(),
];
const dateVariants = [
  ['选择月份', 'picker="month" value="2026-12"'],
  ['跨年日期范围', `range range-value='["2026-12-30","2027-01-03"]'`],
  ['多个日期', `multiple multiple-value='["2026-12-06","2026-12-15","2026-12-24"]'`],
  ['时间段', `picker="datetime" range range-value='["2026-12-31T22:00","2027-01-01T01:30"]'`],
  ['多个时间点', `picker="datetime" multiple multiple-value='["2026-12-15T09:30","2026-12-15T14:00","2026-12-18T10:00"]'`],
];
function setupDate(target, index) {
  if (!index) target.addEventListener('value-change', () => syncDateFields(target));
  const status = output(target);
  const refresh = () => {
    const values = target.range && target.localName === 'hy-date-picker-panel' ? target.values : target.multiple ? target.multipleValues : null;
    status.textContent = values?.map(value => value.replace('T', ' ')).join(target.range ? ' 至 ' : '、') ?? '';
  };
  target.addEventListener(index ? 'value-change' : 'demo-sync', refresh);
  refresh();
}
const searchable = () => toggle('searchable', '可搜索');
const multiple = () => toggle('multiple', '多选');

export const controls = {
  affix: demo('固钉', [number('offset-top', '顶部距离（px）', 0), disabled()], 'offset-top="0"', '<div class="block">固定标题</div>',
    [['顶部留白', 'offset-top="24"']], target => {
      const area = target.parentElement;
      area.classList.add('scroll-sample');
      target.insertAdjacentHTML('afterend', blocks + blocks);
      target.target = area;
    }),
  anchor: demo('锚点', [direction(), toggle('smooth', '平滑滚动'), number('offset-top', '顶部距离（px）', 0)],
    'direction="horizontal" smooth', '', [['垂直导航', 'direction="vertical"']], (target, index) => {
      const area = target.ownerDocument.createElement('div');
      area.className = 'scroll-sample';
      target.after(area);
      target.items = entries.map(({ key, title }) => {
        const section = target.ownerDocument.createElement('div');
        section.id = 'part-' + index + '-' + key;
        section.className = 'block';
        section.textContent = title;
        area.append(section);
        return { title, href: '#' + section.id };
      });
      target.scrollContainer = area;
      target.addEventListener('anchor-click', event => {
        event.preventDefault();
        target.scrollToAnchor(event.detail.href);
      });
    }),
  'border-beam': demo('边框流光', [number('count', '光束数量', 2), number('thickness', '粗细（px）', 2), number('speed', '速度', 1), text('color', '颜色')],
    'count="2" color="#3891ed"', '<div class="block">海月工作台</div>', [['单束流光', 'count="1" color="#dc8248" speed="2"']]),
  breadcrumb: demo('面包屑', [text('separator', '分隔符'), text('aria-label', '无障碍标签')], 'separator="/"', '',
    [['箭头分隔', 'separator="›"']], target => { target.items = entries; }),
  calendar: demo('日历', [text('value', '选中日期'), toggle('show-week', '显示周数'), number('week-start', '每周首日', 1)],
    'value="2026-12-15" week-start="1"', '', [['显示周数', 'show-week week-start="0"']]),
  carousel: demo('轮播', [direction(), toggle('autoplay', '自动播放'), number('interval', '切换间隔（ms）', 3500), toggle('show-progress', '进度条'),
    property('loop', '循环', true), property('draggable', '允许拖动', true), property('showIndicators', '显示指示器', true), property('showArrows', '显示箭头', true),
    choice('effect', '动画效果', ['slide', 'fade', 'none']), choice('indicator-style', '指示器类型', ['dot', 'line', 'number']),
    choice('indicator-position', '指示器位置', ['bottom', 'top', 'left', 'right'])],
    'interval="3500"', blocks, [['淡入切换', 'effect="fade" show-progress autoplay interval="3500"']]),
  cascader: demo('级联选择', [placeholder(), searchable(), multiple(), disabled()], 'placeholder="选择项目部门"', '',
    [['多选', 'multiple searchable placeholder="搜索并多选"']], nested),
  collapse: demo('折叠面板', [toggle('accordion', '手风琴模式'), toggle('ghost', '透明背景'), choice('icon-position', '图标位置', ['start', 'end'])],
    'icon-position="start"', '', [['手风琴', 'accordion ghost icon-position="end"']], target => {
      target.items = entries.map(item => ({ ...item, content: item.title + '已更新' }));
      target.activeKeys = ['0'];
    }),
  'config-provider': demo('全局配置', [choice('locale', '语言', ['zh-CN', 'en-US']), choice('size', '尺寸', ['small', 'medium', 'large'])],
    'locale="zh-CN" size="large"', '<hy-time-select></hy-time-select>', [['英语', 'locale="en-US" size="small"']]),
  'context-menu': demo('上下文菜单', [{
    key: 'firstLabel', label: '首项文字', fallback: '', read: menu => menu.items[0].label,
    write: (menu, value) => { menu.items = [{ ...menu.items[0], label: value }, ...menu.items.slice(1)]; },
  }], '', '', [['带禁用项', '']], (target, index) => {
    target.items = options.map((item, i) => ({ ...item, disabled: Boolean(index && i === 1) }));
    trigger(target, '打开菜单', button => {
      const rect = button.getBoundingClientRect();
      target.openAt(rect.left, rect.bottom);
    });
  }),
  countdown: demo('倒计时', [label(), text('format', '格式'), text('suffix', '后缀')], 'label="距离刷新" format="mm:ss"', '',
    [['时分秒', 'label="距离发布" format="HH:mm:ss"']], (target, index) => { target.deadline = Date.now() + (index ? 5400000 : 90000); }),
  'date-picker': demo('日期选择', [...dateFields, property('clearable', '可清除', true)], 'value="2026-12-15" locale="zh-CN" aria-label="计划日期"', '', dateVariants, setupDate),
  'date-picker-panel': demo('日期面板', dateFields, 'value="2026-12-15"', '', dateVariants, setupDate),
  dialog: demo('对话框', [heading(), toggle('dismissible', '允许轻触关闭')], 'heading="项目提示" dismissible',
    '当前文件已保存。<button slot="footer">知道了</button>', [['需要确认', 'heading="确认保存"']], target => {
      target.querySelector('button').addEventListener('click', () => target.close());
      trigger(target, '打开对话框', () => target.showModal());
    }),
  drawer: demo('抽屉', [heading(), position(), property('mask', '显示遮罩', true)], 'heading="项目详情" placement="right"',
    '项目已归档，可在历史记录中查看。', [['底部抽屉', 'heading="更多操作" placement="bottom"']], target => trigger(target, '打开抽屉', () => target.show())),
  dropdown: demo('下拉菜单', [choice('placement', '位置', ['bottom-start', 'bottom-end', 'top-start', 'top-end']), disabled()],
    'placement="bottom-start"', triggerButton, [['右侧对齐', 'placement="bottom-end"']], target => { target.items = options; }),
  'history-controls': demo('历史操作', [toggle('can-undo', '可撤销'), toggle('can-redo', '可重做'), text('undo-label', '撤销说明'), toggle('busy', '忙碌')],
    'can-undo undo-label="调整大小"', '', [['可重做', 'can-redo redo-label="移动"']]),
  menu: demo('菜单', [choice('mode', '模式', ['inline', 'vertical', 'horizontal']), choice('theme', '主题', ['light', 'dark']), multiple(), disabled()],
    'mode="inline"', '', [['水平菜单', 'mode="horizontal" theme="dark"']], target => {
      target.items = options.map(item => ({ key: item.value, label: item.label }));
      target.selectedKeys = ['design'];
    }),
  modal: demo('弹窗', [...modal(), property('showFooter', '显示底部操作', true)], 'heading="通用弹窗"',
    '确认后可关闭这条项目提示。<button data-demo-close>返回示例</button>', [['隐藏底部操作', 'heading="详情" show-footer="false"']], (target, index) => {
      trigger(target, index ? '打开详情' : '打开通用弹窗', () => target.showModal());
      target.querySelector('button').addEventListener('click', () => target.close());
    }),
  notification: demo('通知', [choice('placement', '位置', ['topRight', 'topLeft', 'bottomRight', 'bottomLeft']), number('duration', '显示时长（秒）', 4),
    toggle('show-progress', '进度条')], 'placement="topRight" duration="4" show-progress', '', [['底部通知', 'placement="bottomLeft"']],
    target => trigger(target, '显示通知', () => target.open({ message: '版本更新', description: '新版本已发布', type: 'success' }))),
  pagination: demo('分页', [number('total', '总条数', 48), number('page-size', '每页条数', 10), toggle('simple', '简洁模式'), disabled()],
    'total="48" page-size="10" simple', '', [['完整页码', 'total="28" size="small"']]),
  popconfirm: demo('气泡确认', [heading(), text('description', '说明'), text('ok-text', '确认按钮文字')], 'heading="删除文件？" ok-text="删除"',
    triggerButton, [['带说明', 'heading="确定发布？" description="发布后团队可见"']]),
  popover: demo('气泡卡片', [heading(), text('content', '正文'), position()], 'heading="快速设置" content="项目仅对团队可见" trigger="click"',
    triggerButton, [['上方显示', 'heading="说明" content="项目已保存" placement="top" trigger="click"']]),
  progress: demo('进度条', [property('percent', '进度（%）', 60), choice('type', '样式', ['line', 'circle']), toggle('indeterminate', '不定进度'),
    choice('status', '状态', ['normal', 'active', 'success', 'exception']), property('showInfo', '显示百分比', true), number('stroke-width', '粗细（px）', 6),
    number('size', '圆形直径（px）', 96), number('success-percent', '成功进度（%）', 0)],
    'percent="60" aria-label="项目进度"', '', [['环形', 'percent="80" type="circle"'], ['加载中', 'indeterminate']]),
  result: demo('结果', [heading(), text('description', '说明'), choice('status', '状态', ['success', 'info', 'warning', 'error'])],
    'heading="保存成功" status="success"', '', [['错误', 'status="error" heading="上传失败" description="请检查网络后重试"']]),
  select: demo('选择器', [multiple(), searchable(), clear(), placeholder(), disabled(), loading(),
    text('max-count', '多选上限'), number('visible-tag-count', '可见标签数', 3), toggle('allow-create', '允许创建'), toggle('virtual', '虚拟列表'), optionData('options', '候选项（JSON）')],
    'label="分类" value="design" placeholder="选择分类"', '', [['搜索多选', 'multiple searchable placeholder="选择多个部门"']], choices),
  segmented: demo('分段控件', [choice('size', '尺寸', ['small', 'medium', 'large']), toggle('block', '占满整行'), disabled()],
    'block value="design" size="medium"', '', [['小尺寸', 'size="small" value="engineering"']], choices),
  skeleton: demo('骨架屏', [property('loading', '加载中', true), toggle('active', '动效'), toggle('avatar', '显示头像'), number('rows', '行数', 3)],
    'active avatar rows="3"', '已加载内容', [['简洁样式', 'rows="2"']]),
  spin: demo('加载', [text('tip', '提示'), property('spinning', '加载中', true), choice('size', '尺寸', sizes)],
    'tip="加载中" spinning size="default"', '<div class="block">数据内容</div>', [['小尺寸', 'size="small" spinning', '']]),
  steps: demo('步骤条', [number('current', '当前步骤', 1), direction(), toggle('clickable', '可点击')], 'current="1" clickable', '',
    [['纵向', 'current="2" direction="vertical"']], target => { target.items = entries; }),
  tabs: demo('标签页', [choice('placement', '位置', ['top', 'bottom', 'start', 'end']), toggle('closable', '可关闭')],
    'value="design" placement="top"', options.map(item => `<div class="block" slot="${item.value}">${item.label}记录</div>`).join(''),
    [['底部标签', 'placement="bottom" value="review"']], choices),
  'time-picker': demo('时间选择', [text('value', '时间'), number('minute-step', '分钟步长', 5), toggle('show-seconds', '显示秒'),
    number('second-step', '秒步长', 1), text('min', '最早时间'), text('max', '最晚时间'), toggle('range', '时段模式'), toggle('editable', '允许手输'),
    property('clearable', '允许清除', true), disabled()],
    'value="09:30" minute-step="5"', '', [['精确到秒', 'show-seconds value="10:20:30"'], ['时间段', 'range editable']]),
  'time-select': demo('固定时段', [text('start', '开始'), text('end', '结束'), text('step', '间隔'), disabled()],
    'start="08:00" end="12:00" step="00:30"', '', [['每小时', 'start="09:00" end="18:00" step="01:00"']]),
  timeline: demo('时间轴', [choice('mode', '排列', ['left', 'right', 'alternate']), toggle('reverse', '倒序'), text('pending', '待处理文字')],
    'mode="left"', '', [['交替排列', 'mode="alternate" reverse']], target => { target.items = entries; }),
  toast: demo('轻提示', [property('placement', '显示位置', 'bottom', ['top', 'center', 'bottom']), property('duration', '显示时长（秒）', 2.6),
    property('maxCount', '最多显示', 4)], 'placement="bottom" duration="2.6"', '', [['顶部提示', 'placement="top"']],
    target => trigger(target, '显示提示', () => target.open({ type: 'info', message: '已复制链接', closable: true }))),
  tooltip: demo('文字提示', [label(), position(), disabled()], 'label="点击查看说明" trigger="click" placement="bottom"',
    '<button class="block">查看提示</button>', [['上方提示', 'label="已保存" trigger="click" placement="top"']]),
  tour: demo('漫游引导', [position(), toggle('close-on-mask', '点击遮罩退出'), toggle('show-step-markers', '步骤标记')],
    'placement="bottom" close-on-mask', '', [['步骤标记', 'show-step-markers']], target => {
      trigger(target, '开始引导', button => {
        target.steps = [{ title: '第一步', description: '从这里开始引导', target: button }, { title: '完成', description: '已了解操作流程' }];
        target.start();
      });
    }),
  transfer: demo('穿梭框', [searchable(), toggle('one-way', '单向'), text('source-label', '来源标题'), text('target-label', '目标标题')],
    'source-label="备选" target-label="已选"', '', [['可搜索', 'searchable one-way']], choices),
  'tree-select': demo('树选择', [placeholder(), multiple(), searchable(), disabled()],
    'placeholder="选择部门"', '', [['多选', 'multiple searchable placeholder="选择多个部门"']], nested),
  'virtual-keyboard': demo('虚拟键盘', [choice('mode', '布局', ['numeric', 'qwerty']), disabled()], 'mode="numeric"', '',
    [['字母键盘', 'mode="qwerty"']], keyboard => {
      const input = keyboard.ownerDocument.createElement('input');
      input.placeholder = '点击下方按键';
      input.inputMode = 'none';
      keyboard.before(input);
      keyboard.target = input;
    }),
  'virtual-mouse': demo('虚拟鼠标', [toggle('animated', '启用动效'), number('duration', '时长（ms）', 520)],
    'animated duration="520" x="20" y="12"', '', [['无动效', 'x="20" y="12"']], mouse => {
      mouse.parentElement.classList.add('mouse-area');
      mouse.parentElement.addEventListener('pointerdown', event => {
        const box = mouse.parentElement.getBoundingClientRect();
        mouse.moveTo(event.clientX - box.left, event.clientY - box.top);
      });
    }),
  watermark: demo('水印', [text('content', '水印内容'), number('rotate', '旋转角度', -22), number('opacity', '不透明度', .25)],
    'content="Haiyue" opacity="0.25" rotate="-22"', '<div class="block">内部文件</div>', [['水平文字', 'content="项目草稿" rotate="0"']]),
};

function setupDrop(target) {
  const status = output(target);
  target.addEventListener('data-drop', event => { status.textContent = '已接收 ' + event.detail.data; });
}
function setupScroll(list) {
  let loaded = 0;
  list.loadMore = async signal => {
    await new Promise(resolve => setTimeout(resolve, 360));
    signal.throwIfAborted();
    for (let i = 0; i < 3; i++) {
      const row = list.ownerDocument.createElement('div');
      row.className = 'block';
      row.textContent = '归档记录 ' + ++loaded;
      list.append(row);
    }
    return { done: loaded >= 6 };
  };
}
const geometry = [number('width', '宽度（px）', 180), number('height', '高度（px）', 120)];
const scrollRows = rows.map(item => `<div class="block">${item}</div>`).join('');
const source = '<hy-drag-source type="asset" value="设计稿"><div class="block">拖动设计稿</div></hy-drag-source>';

const libraryFiles = [
  ['设计', 'image', '首页视觉稿', '今天 10:30'],
  ['文档', 'file-text', '交互说明', '今天 09:15'],
  ['开发', 'code', '导航组件', '昨天 17:40'],
  ['设计', 'image', '应用图标', '昨天 15:20'],
  ['文档', 'file-text', '迭代计划', '周三 14:00'],
  ['开发', 'code', '主题配置', '周二 16:10'],
  ['设计', 'image', '启动页插画', '周二 11:20'],
  ['文档', 'file-text', '发布清单', '周一 10:00'],
];
const libraryLayout = `
  <div slot="header"><hy-icon name="folder-open"></hy-icon>项目资源库</div>
  <nav slot="aside" aria-label="资源分类">
    ${['全部', '设计', '文档', '开发'].map(name => `<button type="button">${name}</button>`).join('')}
  </nav>
  <ul>${libraryFiles.map(([group, icon, name, time]) => `
    <li data-group="${group}"><hy-icon name="${icon}"></hy-icon><div>${name}<small>${time}</small></div></li>`).join('')}
  </ul>
  <div slot="footer" role="status"></div>`;

function setupLibraryLayout(layout, index) {
  const buttons = [...layout.querySelectorAll('button')];
  const files = layout.querySelectorAll('li');
  function select(active) {
    layout.setAttribute('main-label', `${active.textContent}资源列表`);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
    let count = 0;
    for (const file of files) {
      file.hidden = active !== buttons[0] && file.dataset.group !== active.textContent;
      if (!file.hidden) count++;
    }
    layout.querySelector('[slot="footer"]').textContent = `${active.textContent} · ${count} 个文件`;
    layout.parentElement.scrollTop = 0;
  }
  for (const button of buttons) button.addEventListener('click', () => select(button));
  select(buttons[index]);
}

export const layouts = {
  'drag-source': demo('拖拽源', [choice('preview', '预览', ['clone', 'text', 'move']), text('value', '内容'), disabled()],
    'type="asset" value="设计稿" preview="clone"', '<div class="block">拖到下方区域</div>', [['移动预览', 'type="asset" value="文档" preview="move"']], target => {
      target.insertAdjacentHTML('afterend', '<hy-dropzone accept="asset">放置到这里</hy-dropzone>');
      setupDrop(target.nextElementSibling);
    }),
  draggable: demo('拖动容器', [choice('axis', '方向', ['both', 'x', 'y']), number('grid', '网格间距', 8), disabled()],
    'bounds="parent" grid="8" x="12" y="12"', '<div class="block">拖动我</div>', [['水平拖动', 'axis="x" bounds="parent" x="12" y="12"']]),
  dropzone: demo('放置区', [text('accept', '接收类型'), disabled()], 'accept="asset"', '拖到这里', [['禁用', 'disabled']], target => {
    target.insertAdjacentHTML('beforebegin', source);
    setupDrop(target);
  }),
  expandable: demo('展开容器', [text('expanded-width', '展开宽度'), text('expanded-height', '展开高度')],
    'expanded-width="90vw" expanded-height="70dvh"', '<div class="block">放大预览</div>', [['全屏', 'expanded-width="100vw" expanded-height="100dvh"']]),
  grid: demo('栅格', [number('columns', '列数', 2), number('gap', '间距（px）', 8)], 'columns="2" gap="8"',
    rows.map(item => `<hy-grid-item class="block">${item}</hy-grid-item>`).join(''), [['三列', 'columns="3" gap="4"']]),
  space: demo('间距', [choice('direction', '方向', ['row', 'column']), number('gap', '间距（px）', 8), toggle('wrap', '换行')],
    'gap="8" wrap', blocks, [['垂直方向', 'direction="column" gap="12"']]),
  statistic: demo('统计', [label(), number('value', '数值', 128), text('suffix', '后缀'), number('precision', '小数位数', 0)],
    'value="128" label="项目数量" suffix="项"', '', [['百分比', 'label="完成率" value="82.5" precision="1" suffix="%"']]),
  header: demo('页头', [property('bordered', '显示边框', true), toggle('sticky', '吸顶')], 'sticky',
    '<b slot="brand">素材库</b><span slot="actions">我的项目</span>', [['无边框', 'bordered="false"']]),
  layout: demo('页面布局', [
    { label: '侧栏宽度（px）', fallback: 92, read: layout => parseFloat(layout.asideWidth),
      write(layout, value) { layout.asideWidth = Math.max(56, value); } },
    choice('aside-position', '侧栏位置', ['start', 'end']), toggle('sticky-header', '页头吸顶'),
    toggle('data-hide-footer', '隐藏页脚'),
  ], 'responsive="false" aside-width="92px" sticky-header', libraryLayout,
  [['右侧栏 · 112px', 'responsive="false" aside-position="end" aside-width="112px"'],
    ['自适应 · 窄屏时上下排列', 'aside-width="112px"']], setupLibraryLayout),
  'page-header': demo('页面标题', [heading(), text('subtitle', '副标题'), toggle('hide-back', '隐藏返回')],
    'heading="资源管理" subtitle="项目目录"', '', [['隐藏返回', 'heading="工作台" hide-back']]),
  splitter: demo('多面板分隔', [toggle('vertical', '纵向排列'), number('bar-size', '分隔条宽度（px）', 6)], 'bar-size="6"',
    '<div class="block">目录</div><div class="block">预览</div><div class="block">详情</div>', [['纵向分隔', 'vertical']]),
  listy: demo('分组列表', [multiple(), toggle('selection', '可选择'), number('row-height', '行高（px）', 44)],
    'selection row-height="44"', '', [['多选', 'multiple']], target => {
      target.items = rows.map((label, i) => ({ label, key: String(i), group: i < 2 ? '进行中' : '已完成' }));
    }),
  masonry: demo('瀑布流', [number('columns', '列数', 2), number('gap', '间距（px）', 8)], 'columns="2" gap="8"',
    rows.map((item, i) => `<div class="block" style="height:${i % 2 ? 90 : 56}px">${item}</div>`).join(''), [['三列', 'columns="3" gap="4"']]),
  resizable: demo('调整大小', [...geometry, number('grid', '网格间距', 8), disabled()], 'width="180" height="120" x="24" y="24" grid="8" bounds="parent"',
    '<div class="block">拖动边缘调整大小</div>', [['禁用', 'width="150" height="90" x="24" y="24" disabled']]),
  scrollbar: demo('滚动与触底加载', [number('height', '列表高度（px）', 192), property('distance', '触底距离（px）', 16),
    property('loading', '加载中', false), property('finished', '加载完成', false)],
    'height="192" distance="16" aria-label="最近活动"', scrollRows, [['内容已加载', 'height="144" finished']], setupScroll),
  'selection-box': demo('框选', [choice('mode', '选中方式', ['intersect', 'contain']), disabled()], 'mode="intersect"',
    rows.slice(0, 3).map(item => `<button data-selection-key="${item}">${item}</button>`).join(''), [['完全包含', 'mode="contain"']], target => {
      function select(keys) {
        for (const item of target.children) item.setAttribute('aria-pressed', String(keys.includes(item.dataset.selectionKey)));
      }
      target.addEventListener('selection-preview', event => select(event.detail.keys));
      target.addEventListener('selection-end', event => {
        if (!event.detail.cancelled) target.selectedKeys = event.detail.keys;
        select(target.selectedKeys);
      });
    }),
  sortable: demo('拖动排序', [choice('direction', '方向', ['vertical', 'horizontal', 'grid']), number('animation', '动画时长（ms）', 250), disabled()],
    'direction="vertical" animation="250"', blocks, [['水平排序', 'direction="horizontal"']]),
  split: demo('分栏', [direction(), number('ratio', '比例', .4), number('bar-size', '分隔条宽度（px）', 8), disabled()],
    'ratio="0.4" bar-size="8"', '<div class="block" slot="first">目录</div><div class="block" slot="second">内容</div>',
    [['纵向分栏', 'direction="vertical" ratio="0.5"']]),
  table: demo('表格', [toggle('selectable', '可选行'), toggle('sticky-header', '固定表头'), loading()],
    'pagination="false" selectable', '', [['普通表格', 'pagination="false"']], table => {
      table.columns = columns;
      table.dataSource = rows.map((name, id) => ({ id, name, state: id ? '待处理' : '已完成' }));
    }),
  tree: demo('树', [toggle('checkable', '可勾选'), toggle('check-linked', '联动勾选'), text('filter-text', '筛选文字')],
    'checkable', '', [['纯展示', '']], tree => {
      tree.data = [{ id: 'project', label: '项目', expanded: true, children: options.map(({ value, label }) => ({ id: value, label })) }];
    }),
  'virtual-list': demo('虚拟列表', [number('height', '高度（px）', 204), number('item-height', '行高（px）', 44),
    cssNumber('--hy-virtual-list-item-padding-inline', '行内左右边距（px）', 12, 'px', 0), number('overscan', '预渲染行数', 3)],
    'height="204" item-height="44" overscan="3"', '', [['紧凑行高', 'height="160" item-height="32"']], list => {
      list.renderItem = item => item;
      list.items = Array.from({ length: 1000 }, (_, i) => '资源 ' + (i + 1));
    }),
};
