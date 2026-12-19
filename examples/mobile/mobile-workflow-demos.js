import { demo, text, toggle, choice } from './settings.js';
import { workOrdersDemo } from './work-orders-demo.js';

const regions = [
  { label: '浙江省', value: 'zj', children: [{ label: '杭州市', value: 'hz', children: [{ label: '西湖区', value: 'xh' }] }] },
  { label: '江苏省', value: 'js', children: [{ label: '南京市', value: 'nj', children: [{ label: '鼓楼区', value: 'gl' }] }] },
];
const address = { id: 'home', recipient: '林晓', phone: '138 0000 0000', region: ['zj', 'hz', 'xh'],
  regionLabel: '浙江省 杭州市 西湖区', street: '文一路 88 号', isDefault: true };
const report = (target, event, format) => {
  const output = target.ownerDocument.createElement('output');
  output.setAttribute('role', 'status'); target.after(output);
  target.addEventListener(event, e => { output.textContent = format(e.detail); });
};

export const workflowDemos = {
  'work-orders': workOrdersDemo,
  'safe-area': demo('安全区', [text('edges', '填充边缘'), toggle('consume', '内部不重复填充')], 'edges="top bottom" consume style="--hy-safe-area-top:20px;--hy-safe-area-bottom:28px;background:var(--hy-selected-bg-color,var(--hy-surface-elevated-color))"',
    '<hy-cell label="自定义工具栏" description="示例使用 CSS 变量模拟顶部和底部安全区"></hy-cell>', [['只填充底部', 'edges="bottom" style="--hy-safe-area-bottom:28px"']]),
  'infinite-scroll': demo('滚动加载', [toggle('manual', '手动加载'), toggle('disabled', '禁用')], 'manual', '', [['自动续页', 'threshold="80"']], target => {
    const list = target.ownerDocument.createElement('ul');
    list.style.margin = '0'; target.before(list);
    let count = 0;
    target.loadMore = async () => {
      for (let i = 0; i < 4; i++) {
        const row = target.ownerDocument.createElement('li');
        row.textContent = '记录 #' + ++count; list.append(row);
      }
      return count < 12;
    };
  }),
  selector: demo('选择组', [toggle('multiple', '多选'), toggle('disabled', '禁用'), choice('columns', '列数', ['1', '2', '3'])],
    'columns="2" multiple aria-label="服务选项"', '', [['单选列表', 'columns="1"']], target => {
      target.options = [{ value: 'arrive', label: '到店', description: '选择附近门店' },
        { value: 'deliver', label: '送货', description: '送至指定地址' }, { value: 'pickup', label: '自提' }];
      target.values = ['arrive'];
      report(target, 'value-change', detail => detail.values.join('、') || '未选择');
    }),
  'filter-bar': demo('筛选栏', [{
    key: 'disableStatus', label: '禁用状态筛选', fallback: false,
    read: target => Boolean(target.items[0]?.disabled),
    write(target, disabled) { target.items = target.items.map(item => ({ ...item, disabled })); },
  }], '', '<hy-selector slot="status" multiple columns="2"></hy-selector>', [['禁用筛选', 'data-disabled']], target => {
    const editor = target.querySelector('hy-selector');
    const options = [{ label: '待处理', value: 'pending' }, { label: '已完成', value: 'complete' }];
    let values = [];
    editor.options = options;
    target.items = [{ key: 'status', label: '处理状态', disabled: target.hasAttribute('data-disabled') }];
    target.addEventListener('filter-open', () => { editor.values = values; });
    target.addEventListener('filter-reset', () => { editor.values = []; });
    target.addEventListener('filter-apply', () => {
      values = editor.values;
      target.items = [{ key: 'status', label: '处理状态', count: values.length }];
    });
  }),
  'area-picker': demo('地区选择', [toggle('disabled', '禁用'), toggle('searchable', '搜索')], 'searchable aria-label="地区"', '', [['禁用地区选择', 'disabled aria-label="地区"']],
    target => { target.options = regions; }),
  'region-wheel': {
    tag: 'wheel-picker',
    ...demo('滚轮地区联动', [choice('visible-rows', '可见行数', ['3', '5', '7'])], 'show-toolbar visible-rows="3" heading="选择地区"', '', [['五行视图', 'show-toolbar visible-rows="5" heading="选择地区"']], target => {
      target.columns = [regions];
      report(target, 'confirm', detail => detail.values.join(' / '));
    }),
  },
  'address-edit': demo('地址编辑', [toggle('disabled', '禁用'), toggle('show-delete', '允许删除'), toggle('hide-default', '隐藏默认选项')],
    'show-delete', '', [['新建地址', '']], (target, index) => {
      target.areaOptions = regions;
      if (!index) target.value = address;
      report(target, 'address-save', value => `已保存 ${value.recipient} 的地址`);
      report(target, 'address-delete', value => `请求删除 ${value.id}`);
    }),
  'address-list': demo('地址列表', [toggle('disabled', '禁用')], 'value="home"', '', [['禁用选择', 'value="office" disabled']], target => {
    target.items = [address, { ...address, id: 'office', street: '学院路 120 号', isDefault: false }];
    report(target, 'address-select', value => `已选择 ${value.street}`);
    report(target, 'address-edit', value => `编辑 ${value.street}`);
  }),
  'picker-group': demo('选择器组', [{
    key: 'time', label: '默认时段', fallback: '09:00', choices: ['09:00', '14:00'],
    read: target => target.querySelector('hy-wheel-picker').value,
    write(target, value) { target.querySelector('hy-wheel-picker').value = value; target.begin(); },
  }], '', `
    <hy-date-picker-panel slot="day" value="2026-12-16" required></hy-date-picker-panel>
    <hy-wheel-picker slot="time" visible-rows="3"></hy-wheel-picker>
  `, [['下午预约', 'data-time="14:00"']], target => {
    const time = target.querySelector('hy-wheel-picker');
    time.options = [{ label: '上午 9:00', value: '09:00' }, { label: '下午 2:00', value: '14:00' }];
    time.value = target.dataset.time ?? '09:00';
    target.tabs = [{ key: 'day', label: '日期' }, { key: 'time', label: '时段' }];
    report(target, 'picker-confirm', detail => `预约 ${detail.values.day} ${detail.values.time.join('、')}`);
  }),
  'mobile-calendar': {
    tag: 'calendar',
    ...demo('连续月份日历', [choice('months', '连续月数', ['1', '2', '3', '4', '6']), toggle('range', '范围选择')], 'months="4" range aria-label="预约日期范围"', '', [['多日期', 'multiple months="3"']],
      target => report(target, target.range ? 'range-change' : 'multiple-change', detail => detail.values.join(' ～ '))),
  },
  'mobile-upload': {
    tag: 'upload',
    ...demo('相机和照片排序', [choice('capture', '相机方向', ['', 'user', 'environment']), toggle('sortable', '照片排序'), toggle('preview-group', '连续预览')],
      'accept="image/*" multiple list-type="picture-card" sortable preview-group', '', [['后置相机', 'accept="image/*" capture="environment" list-type="picture" preview-group']], target => {
        target.fileList = ['#675fb8', '#3d817a', '#a96557'].map((color, index) => ({
          uid: String(index), name: `现场照片 ${index + 1}`, status: 'done',
          url: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="100%" height="100%" fill="${color}"/><text x="120" y="95" fill="white" text-anchor="middle" font-size="42">${index + 1}</text></svg>`),
        }));
      }),
  },
};
