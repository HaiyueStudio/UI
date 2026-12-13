import { defineAlertComponents } from '../../dist/alert.js';
import { defineAvatarComponents } from '../../dist/avatar.js';
import { defineAvatarGroupComponents } from '../../dist/avatar-group.js';
import { defineBadgeComponents } from '../../dist/badge.js';
import { defineButtonComponents } from '../../dist/button.js';
import { defineButtonGroupComponents } from '../../dist/button-group.js';
import { defineCardComponents } from '../../dist/card.js';
import { defineCheckboxComponents } from '../../dist/checkbox.js';
import { defineDatePickerComponents } from '../../dist/date-picker.js';
import { defineDividerComponents } from '../../dist/divider.js';
import { defineEmptyComponents } from '../../dist/empty.js';
import { defineInputComponents } from '../../dist/input.js';
import { defineInputNumberComponents } from '../../dist/input-number.js';
import { defineInputOTPComponents } from '../../dist/input-otp.js';
import { defineModalComponents } from '../../dist/modal.js';
import { defineProgressComponents } from '../../dist/progress.js';
import { defineRadioComponents } from '../../dist/radio.js';
import { defineRangeComponents } from '../../dist/range.js';
import { defineScrollbarComponents } from '../../dist/scrollbar.js';
import { defineSegmentedComponents } from '../../dist/segmented.js';
import { defineSelectComponents } from '../../dist/select.js';
import { defineSwitchComponents } from '../../dist/switch.js';
import { defineTagComponents } from '../../dist/tag.js';
import { defineToastComponents } from '../../dist/toast.js';

defineAlertComponents();
defineAvatarComponents();
defineAvatarGroupComponents();
defineBadgeComponents();
defineButtonComponents();
defineButtonGroupComponents();
defineCardComponents();
defineCheckboxComponents();
defineDatePickerComponents();
defineDividerComponents();
defineEmptyComponents();
defineInputComponents();
defineInputNumberComponents();
defineInputOTPComponents();
defineModalComponents();
defineProgressComponents();
defineRadioComponents();
defineRangeComponents();
defineScrollbarComponents();
defineSegmentedComponents();
defineSelectComponents();
defineSwitchComponents();
defineTagComponents();
defineToastComponents();

const byId = id => document.getElementById(id);
const toast = byId('mobile-shared-toast');
const save = byId('mobile-shared-save');
save.addEventListener('click', () => {
  save.loading = true;
  setTimeout(() => {
    save.loading = false;
    toast.open({ type: 'success', message: '项目已保存' });
  }, 420);
});

const decrease = byId('mobile-button-decrease');
const increase = byId('mobile-button-increase');
const count = byId('mobile-button-count');
let quantity = 1;
function syncQuantity() {
  count.textContent = `${quantity} 份`;
  decrease.toggleAttribute('disabled', quantity <= 1);
  increase.toggleAttribute('disabled', quantity >= 9);
}
decrease.addEventListener('click', () => { quantity--; syncQuantity(); });
increase.addEventListener('click', () => { quantity++; syncQuantity(); });
syncQuantity();

const search = byId('mobile-shared-search');
const searchStatus = byId('mobile-search-status');
search.addEventListener('search', ({ detail: { value } }) => {
  searchStatus.textContent = value.trim() ? `已搜索「${value.trim()}」` : '请输入搜索关键词';
});
search.addEventListener('value-change', () => {
  if (!search.value) searchStatus.textContent = '';
});
const otp = byId('mobile-shared-otp');
byId('mobile-shared-otp-mask').addEventListener('checked-change', ({ detail }) => { otp.mask = detail.checked; });
byId('mobile-shared-segmented').options = [
  { value: 'all', label: '全部' },
  { value: 'mine', label: '我负责的' },
  { value: 'archived', label: '已归档' },
];
byId('mobile-shared-select').options = [
  { value: 'design', label: '设计' },
  { value: 'engineering', label: '工程' },
  { value: 'review', label: '审核' },
];
const range = byId('mobile-shared-range');
const progress = byId('mobile-shared-progress');
for (const event of ['value-input', 'value-change', 'value-cancel']) {
  range.addEventListener(event, () => { progress.percent = range.value; });
}
byId('mobile-shared-toast-open').addEventListener('click', () => {
  toast.open({ type: 'info', message: '可在项目设置中修改可见范围' });
});
byId('mobile-shared-open').addEventListener('click', () => byId('mobile-shared-modal').showModal());

const activity = byId('mobile-shared-list');
const archivedActivity = ['归档项目资料', '同步组件库文档', '完成设计走查', '补充移动端样式', '录入回归结果', '记录版本计划'];
let loaded = 0;
activity.loadMore = async signal => {
  await new Promise(resolve => setTimeout(resolve, 360));
  signal.throwIfAborted();
  const batch = archivedActivity.slice(loaded, loaded + 3);
  activity.append(...batch.map(label => {
    const cell = document.createElement('hy-cell');
    cell.setAttribute('label', label);
    cell.setAttribute('value', '上周');
    return cell;
  }));
  loaded += batch.length;
  return { done: loaded >= archivedActivity.length };
};
