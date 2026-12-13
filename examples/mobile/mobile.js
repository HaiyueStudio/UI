import { defineActionSheetComponents } from '../../dist/action-sheet.js';
import { defineCellComponents } from '../../dist/cell.js';
import { defineIconComponents } from '../../dist/icon.js';
import { defineNavBarComponents } from '../../dist/nav-bar.js';
import { defineNoticeBarComponents } from '../../dist/notice-bar.js';
import { defineNumberKeyboardComponents } from '../../dist/number-keyboard.js';
import { definePullRefreshComponents } from '../../dist/pull-refresh.js';
import { defineSwipeCellComponents } from '../../dist/swipe-cell.js';
import { defineTabBarComponents } from '../../dist/tab-bar.js';
import { defineWheelPickerComponents } from '../../dist/wheel-picker.js';
import { defineIndexBarComponents } from '../../dist/index-bar.js';
import { defineBottomPanelComponents } from '../../dist/bottom-panel.js';
import { defineSubmitBarComponents } from '../../dist/submit-bar.js';
import './shared-examples.js';

defineActionSheetComponents();
defineCellComponents();
defineIconComponents();
defineNavBarComponents();
defineNoticeBarComponents();
defineNumberKeyboardComponents();
definePullRefreshComponents();
defineSwipeCellComponents();
defineTabBarComponents();
defineWheelPickerComponents();
defineIndexBarComponents();
defineBottomPanelComponents();
defineSubmitBarComponents();

const byId = id => document.getElementById(id);
const tabs = byId('tabs');
const nav = byId('navigation');
const sheet = byId('actions');
const bookingPanel = byId('booking-panel');
const checkoutBar = byId('checkout-bar');
const pages = { home: '工作台', messages: '消息', account: '账户', contacts: '通讯录', booking: '预约', checkout: '结算', shared: '通用' };
let active = 'home';
let previous = 'home';
let unread = 2;

function syncTabs() {
  tabs.items = Object.entries(pages).map(([value, label]) => ({
    value, label, ...(value === 'messages' && unread ? { badge: String(unread) } : {}),
  }));
}

function show(page) {
  if (!Object.hasOwn(pages, page) || page === active) return;
  previous = active; active = page; tabs.value = page; nav.heading = pages[page];
  for (const key of Object.keys(pages)) byId(key).hidden = key !== page;
  checkoutBar.hidden = page !== 'checkout';
  document.querySelector('.preview-content').scrollTop = 0;
  for (const cell of document.querySelectorAll('hy-swipe-cell[open]')) cell.open = false;
}

syncTabs();
tabs.addEventListener('value-change', event => show(event.detail.value));
nav.addEventListener('back-request', () => show(previous));

sheet.actions = [
  { value: 'refresh', label: '刷新待办' },
  { value: 'notice', label: '恢复通知' },
  { value: 'theme', label: '切换主题' },
];
byId('open-actions').addEventListener('click', () => sheet.showModal());
sheet.addEventListener('action-select', event => {
  if (event.detail.value === 'refresh') { show('home'); byId('tasks').requestRefresh(); }
  if (event.detail.value === 'notice') { show('home'); byId('notice').hidden = false; }
  if (event.detail.value === 'theme') toggleTheme();
});

function toggleTheme() {
  const root = document.documentElement;
  root.dataset.hyTheme = root.dataset.hyTheme === 'dark' ? 'light' : 'dark';
}

const tasks = byId('tasks');
tasks.addEventListener('refresh', () => {
  byId('task-status').textContent = '';
  setTimeout(() => {
    tasks.refreshing = false;
    byId('task-status').textContent = '待办列表已更新';
  }, 480);
});
tasks.addEventListener('cell-activate', event => {
  byId('task-status').textContent = `已选中${event.target.getAttribute('label')}`;
});

const inbox = byId('inbox');
function read(row) {
  if (!row.hasAttribute('data-read')) {
    row.setAttribute('data-read', '');
    unread--; syncTabs();
  }
  row.open = false;
}
inbox.addEventListener('click', event => {
  const action = event.target.closest('button[data-read], button[data-remove]');
  if (!action) return;
  const row = action.closest('hy-swipe-cell');
  const removed = action.hasAttribute('data-remove');
  read(row);
  if (removed) row.remove();
  byId('message-status').textContent = removed ? '消息已移除' : '消息已设为已读';
});
inbox.addEventListener('cell-activate', event => {
  read(event.target.closest('hy-swipe-cell'));
  byId('message-status').textContent = '消息已设为已读';
});

const amount = byId('amount');
byId('keypad').addEventListener('key-input', ({ detail: { key } }) => {
  const current = amount.value;
  const status = byId('amount-status');
  if (key === 'confirm') { status.textContent = `已确认 ¥${Number(current).toFixed(2)}`; return; }
  if (key === 'delete') amount.value = current.slice(0, -1) || '0';
  else if (key === '.' && !current.includes('.')) amount.value = current + '.';
  else if (/^\d$/.test(key) && current.length < 10 && (current.split('.')[1]?.length ?? 0) < 2) {
    amount.value = current === '0' ? key : current + key;
  }
  status.textContent = '';
});

const wheel = byId('booking-time');
wheel.options = ['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00']
  .map(value => ({ value, label: value, disabled: value === '10:30' }));
wheel.addEventListener('value-change', event => {
  byId('booking-status').textContent = `已选 ${event.detail.value}`;
});
byId('directory').addEventListener('index-change', event => {
  byId('contact-index').textContent = `${event.detail.index} 组`;
});
bookingPanel.snapPoints = [260, 440, 620];
bookingPanel.addEventListener('modal-open', () => byId('booking-confirmation').setAttribute('value', wheel.value));
byId('open-booking-panel').addEventListener('click', () => bookingPanel.showModal());
for (const button of document.querySelectorAll('[data-demo-close]')) {
  button.addEventListener('click', () => button.parentElement.close());
}

const checkoutQuantity = byId('checkout-quantity');
const checkoutStatus = byId('checkout-status');
const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
let submittedQuantity = null;
function syncCheckout() {
  const count = checkoutQuantity.validity.valid ? checkoutQuantity.value : null;
  checkoutBar.value = count === null ? '—' : currency.format(count * 39);
  checkoutBar.disabled = count === null || count === submittedQuantity;
  if (count !== submittedQuantity) checkoutStatus.textContent = '';
}
checkoutQuantity.addEventListener('input', syncCheckout);
checkoutQuantity.addEventListener('value-change', syncCheckout);
checkoutBar.addEventListener('submit-request', () => {
  submittedQuantity = checkoutQuantity.value;
  const total = checkoutBar.value;
  checkoutBar.loading = true;
  checkoutQuantity.disabled = true;
  checkoutStatus.textContent = '正在提交订单…';
  setTimeout(() => {
    checkoutBar.loading = false;
    checkoutBar.disabled = true;
    checkoutQuantity.disabled = false;
    checkoutStatus.textContent = `已提交订单，合计 ${total}`;
  }, 480);
});
