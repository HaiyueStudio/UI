import { expect, test } from '@playwright/test';

async function setup(page, markup) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async html => {
    (await import('/dist/index.js')).defineHaiyueUI();
    document.body.innerHTML = html;
  }, markup);
}

async function paste(input, text) {
  await input.evaluate((element, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  }, text);
}

test('standalone business controls submit native form values and reset', async ({ page }) => {
  await setup(page, '<form><hy-color-picker name="color" alpha value="#abc"></hy-color-picker><hy-input-tag name="tag" max-count="2"></hy-input-tag><hy-input-otp name="code" length="4" mask required></hy-input-otp><hy-transfer name="member" searchable></hy-transfer><hy-calendar name="date" value="2026-04-01"></hy-calendar></form>');
  await page.evaluate(() => {
    document.querySelector('hy-transfer').options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', disabled: true }];
    document.querySelector('hy-calendar').renderCell = cell => cell.date.endsWith('-15') && !cell.outside ? ' Review' : null;
    document.querySelector('hy-input-otp').addEventListener('complete', event => { document.body.dataset.code = event.detail.value; });
  });
  const code = page.locator('hy-input-otp [part="input"]');
  await code.fill('01x');
  await expect.poll(() => code.evaluate(input => input.getRootNode().host.checkValidity())).toBe(false);
  await code.fill('01 23');
  await expect(page.locator('body')).toHaveAttribute('data-code', '0123');
  await expect(page.locator('hy-input-otp [part="digit"]').first()).toHaveText('•');
  await paste(page.locator('hy-input-tag [part="input"]'), 'ops,review;ops,extra');
  await expect(page.locator('hy-input-tag [part="tag"]')).toHaveCount(2);
  await page.getByRole('checkbox', { name: 'Alpha', exact: true }).check();
  await page.locator('hy-transfer [part="move-to-target"]').click();
  await expect(page.getByRole('checkbox', { name: 'Beta', exact: true })).toBeDisabled();
  await page.locator('hy-calendar [data-date="2026-04-15"]').click();
  await expect(page.locator('hy-calendar [data-date="2026-04-15"]')).toHaveText('15 Review');
  const color = page.locator('hy-color-picker');
  await color.locator('[part="trigger"]').click();
  await color.locator('[part="input"]').fill('rgba(32, 64, 96, .5)');
  await color.locator('[part="input"]').press('Enter');
  expect(await page.locator('form').evaluate(form => [...new FormData(form)])).toEqual([
    ['color', '#20406080'], ['tag', 'ops'], ['tag', 'review'], ['code', '0123'], ['member', 'a'], ['date', '2026-04-15'],
  ]);
  await page.locator('form').evaluate(form => form.reset());
  await expect.poll(() => color.evaluate(element => element.value)).toBe('#aabbcc');
  await expect(code).toHaveValue('');
  await expect(page.locator('hy-input-tag [part="tag"]')).toHaveCount(0);
});

test('OTP example configures the mask, length and digit width', async ({ page }) => {
  await page.goto('/examples/#input-otp');
  const demo = page.locator('#input-otp');
  const otp = demo.locator('hy-input-otp');
  const input = otp.locator('[part="input"]');
  const digits = otp.locator('[part="digit"]');
  await expect(digits).toHaveText(Array(6).fill('•'));
  await expect(input).toHaveAttribute('type', 'password');
  const defaultWidth = (await digits.first().boundingBox()).width;
  expect(defaultWidth).toBeGreaterThanOrEqual(36);

  const mask = demo.getByRole('switch', { name: '掩码（圆点）' });
  await mask.press('Space');
  await expect(input).toHaveAttribute('type', 'text');
  await expect(input).toHaveValue('012345');
  await expect(digits).toHaveText(['0', '1', '2', '3', '4', '5']);

  await demo.getByLabel('验证码位数').selectOption('8');
  await expect(digits).toHaveCount(8);
  await demo.getByLabel('输入格宽度').selectOption('52px');
  await expect(digits.first()).toHaveCSS('width', '52px');
  await demo.getByRole('switch', { name: '允许输入字母' }).press('Space');
  await input.fill('01A2B345');
  await expect(digits).toHaveText(['0', '1', 'A', '2', 'B', '3', '4', '5']);
  await mask.press('Space');
  await expect(digits).toHaveText(Array(8).fill('•'));
  await expect(input).toHaveValue('01A2B345');

  await page.setViewportSize({ width: 320, height: 700 });
  const layout = await otp.evaluate(element => {
    const { left, right } = element.getBoundingClientRect();
    const boxes = [...element.shadowRoot.querySelectorAll('[part="digit"]')].map(digit => digit.getBoundingClientRect());
    return {
      wrapped: boxes[0].top < boxes.at(-1).top,
      contained: boxes.every(box => box.left >= left - 1 && box.right <= right + 1),
    };
  });
  expect(layout).toEqual({ wrapped: true, contained: true });
});

test('table confirms draft filters, keeps tree ancestors, and spans only available body cells', async ({ page }) => {
  await setup(page, '<hy-table tree virtual pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [
      { key: 'name', title: 'Name', renderFilter: context => {
        const input = document.createElement('input');
        input.setAttribute('aria-label', 'Custom query');
        input.value = context.values[0] ?? '';
        input.addEventListener('input', () => context.setValues([input.value]));
        return input;
      } },
      { key: 'state', title: 'State', filterMultiple: true, filterOptions: ['a', 'b', 'c'].map(value => ({ value, label: value })) },
      { key: 'description', title: 'Description' },
      { key: 'owner', title: 'Owner' },
    ];
    element.dataSource = [
      { id: 'r', name: 'Root', state: 'c', children: [{ id: 'x', name: 'First', state: 'a' }, { id: 'y', name: 'Second', state: 'b' }] },
      { id: 's', name: 'Spare', state: 'c' },
    ];
    element.spanMethod = ({ record, column }) => record.id === 'r' && column.key === 'description' ? { rowSpan: 2, colSpan: 2 } : undefined;
    element.addEventListener('table-change', event => { element.latest = event.detail; });
  });
  await table.getByText('Root', { exact: false }).first().waitFor();
  await table.getByRole('button', { name: 'Expand row r' }).click();
  await expect(table.locator('td[rowspan="2"][colspan="2"]')).toHaveCount(1);
  await expect(table.locator('[part="virtual-spacer"]')).toHaveCount(0);
  await expect(table.locator('tr[data-depth="1"]')).toHaveCount(2);
  await table.locator('[part="filter-trigger"]').nth(1).click();
  await table.getByRole('checkbox', { name: 'a', exact: true }).check();
  await table.getByRole('checkbox', { name: 'b', exact: true }).check();
  await expect(table.locator('[part="row"]')).toHaveCount(4);
  await table.getByRole('button', { name: 'Confirm' }).click();
  await expect(table.locator('[part="row"]')).toHaveCount(3);
  expect(await table.evaluate(element => element.latest.filterValues)).toEqual({ state: ['a', 'b'] });
  await table.locator('[part="filter-trigger"]').first().click();
  await table.getByRole('textbox', { name: 'Custom query' }).fill('First');
  await table.getByRole('button', { name: 'Confirm' }).click();
  await expect(table.locator('[part="row"]')).toHaveCount(2);
  await table.locator('[part="filter-trigger"]').first().click();
  await table.getByRole('button', { name: 'Reset' }).click();
  await table.getByRole('button', { name: 'Confirm' }).click();
  await expect(table.locator('[part="row"]')).toHaveCount(3);
});

test('a stale table load cannot attach children after collapse or data replacement', async ({ page }) => {
  await setup(page, '<hy-table tree pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [{ key: 'name', title: 'Name' }];
    element.dataSource = [{ id: 'a', name: 'Branch', hasChildren: true }];
    element.requests = [];
    element.loadChildren = (record, signal) => new Promise(resolve => element.requests.push({ resolve, signal }));
    element.expandedTreeKeys = ['a'];
  });
  await expect.poll(() => table.evaluate(element => element.requests.length)).toBe(1);
  await table.getByRole('button', { name: 'Collapse row a' }).click();
  await table.evaluate(element => element.requests[0].resolve([{ id: 'old', name: 'Stale' }]));
  await table.getByRole('button', { name: 'Expand row a' }).click();
  await expect.poll(() => table.evaluate(element => element.requests.length)).toBe(2);
  expect(await table.evaluate(element => element.requests[0].signal.aborted)).toBe(true);
  await table.evaluate(element => {
    element.dataSource = [{ id: 'a', name: 'New branch', hasChildren: true }];
    element.requests[1].resolve([{ id: 'old', name: 'Stale' }]);
  });
  await expect.poll(() => table.evaluate(element => element.requests.length)).toBe(3);
  await table.evaluate(element => element.requests[2].resolve([{ id: 'fresh', name: 'Fresh' }]));
  await expect(table.getByText('Fresh', { exact: true })).toBeVisible();
  await expect(table.getByText('Stale', { exact: true })).toHaveCount(0);
});

test('form subscriptions observe list reorder, validation and reset defaults', async ({ page }) => {
  await setup(page, '<hy-form><hy-form-item name="title"><hy-input></hy-input></hy-form-item><div id="rows"></div></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(element => {
    element.initialValues = { title: 'Initial' };
    element.list = element.createFieldList(element.querySelector('#rows'), ['members'], () => {
      const input = document.createElement('input');
      input.dataset.field = 'name';
      return input;
    }, [{ name: 'Ada' }]);
    element.log = [];
    element.subscribeField(['members', 0, 'name'], snapshot => element.log.push(snapshot.value));
    element.subscribeField('title', snapshot => { element.latest = snapshot; });
    element.list.add({ name: 'Sam' });
  });
  const second = form.locator('input[name="members[1].name"]');
  await second.focus();
  await form.evaluate(element => element.list.move(1, 0));
  await expect(form.locator('input[name="members[0].name"]')).toBeFocused();
  await expect.poll(() => form.evaluate(element => element.log)).toEqual(['Ada', 'Sam']);
  await form.evaluate(element => { element.setFieldErrors({ title: 'Duplicate' }); element.list.setError('Invalid members'); });
  await expect.poll(() => form.evaluate(element => element.latest.state.error)).toBe('Duplicate');
  expect(await form.evaluate(async element => {
    element.setFieldErrors({ title: '' });
    return element.validate();
  })).toBe(false);
  await form.evaluate(element => { element.setFieldValue('title', 'Changed'); element.formElement.reset(); });
  await expect.poll(() => form.evaluate(element => ({ values: element.values, error: element.list.error }))).toEqual({
    values: { title: 'Initial', 'members[0].name': 'Ada' }, error: '',
  });
  expect(await form.evaluate(element => element.getFieldState('title').dirty)).toBe(false);
});

test('nested configuration refreshes translated labels, size and direction in its own subtree', async ({ page }) => {
  await setup(page, '<hy-config-provider locale="zh-CN" size="large" dir="rtl"><hy-config-provider id="inner" size="small"><hy-date-picker></hy-date-picker><hy-input></hy-input></hy-config-provider></hy-config-provider><hy-input id="outside"></hy-input>');
  await expect(page.locator('hy-date-picker [part="trigger"]')).toHaveText(/选择日期/u);
  await page.locator('#inner').evaluate(element => {
    element.messages = { 'Select date': '团队日期' };
    element.componentTokens = { '--hy-input-height': '47px' };
  });
  await expect(page.locator('hy-date-picker [part="trigger"]')).toHaveText(/团队日期/u);
  expect(await page.locator('#inner hy-input').evaluate(element => [getComputedStyle(element).direction, element.getBoundingClientRect().height])).toEqual(['rtl', 47]);
  await page.locator('#inner').evaluate(element => { element.componentTokens = {}; element.size = ''; element.direction = 'ltr'; });
  expect(await page.locator('#inner hy-input').evaluate(element => [getComputedStyle(element).direction, element.getBoundingClientRect().height])).toEqual(['ltr', 44]);
  expect(await page.locator('#outside').evaluate(element => getComputedStyle(element).direction)).toBe('ltr');
});

test('batch choices keep canonical remote values and skip failed lookups and disabled tree nodes', async ({ page }) => {
  await setup(page, '<form><hy-select name="person" searchable multiple allow-create></hy-select><hy-tree-select name="node" multiple></hy-tree-select></form>');
  const select = page.locator('hy-select');
  const tree = page.locator('hy-tree-select');
  await select.evaluate(element => {
    element.tokenSeparators = [';'];
    element.searchProvider = async query => {
      if (query === 'unavailable') throw new Error('offline');
      return query.toLowerCase() === 'ada' ? [{ value: 'u-01', label: 'Ada' }] : [];
    };
    element.renderTag = option => {
      const label = document.createElement('b');
      label.textContent = option.label + ' (' + option.value + ')';
      return label;
    };
  });
  await paste(select.getByRole('combobox'), 'ada;unavailable;New');
  await expect(select.locator('[part="tag"]').first()).toContainText('Ada (u-01)');
  await expect.poll(() => select.evaluate(element => element.values)).toEqual(['u-01', 'New']);
  await tree.evaluate(element => {
    element.options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', disabled: true }, { value: 'c', label: 'Gamma', selectable: false }];
    element.renderTag = option => 'Picked ' + option.label;
  });
  await paste(tree.getByRole('combobox'), 'Alpha,Beta,Gamma,missing');
  await expect(tree.locator('[part="tag"]')).toContainText('Picked Alpha');
  expect(await page.locator('form').evaluate(element => [...new FormData(element)])).toEqual([['person', 'u-01'], ['person', 'New'], ['node', 'a']]);
});

test('date modes round-trip canonical values and range panels navigate independently', async ({ page }) => {
  await setup(page, '<form><hy-date-picker id="week" name="week" picker="week" value="2020-W53"></hy-date-picker><hy-date-picker id="quarter" picker="quarter" name="quarter" value="2026-Q1"></hy-date-picker><hy-date-picker id="multiple" name="days" multiple multiple-value=\'["2026-06-12"]\'></hy-date-picker><hy-date-picker id="range" range dual-panel unlink-panels range-value=\'["2026-02-01","2026-07-01"]\'></hy-date-picker></form>');
  await expect(page.locator('#week [part="trigger"]')).toContainText('2020-W53');
  await page.locator('#quarter [part="trigger"]').click();
  await page.locator('#quarter [part="period"]').filter({ hasText: 'Q2' }).click();
  await page.locator('#multiple [part="trigger"]').click();
  await page.locator('#multiple [data-date="2026-06-18"]').click();
  await expect(page.locator('#multiple')).toHaveAttribute('open', '');
  await page.locator('#multiple [part="done"]').click();
  expect(await page.locator('form').evaluate(form => [...new FormData(form)])).toEqual([
    ['week', '2020-W53'], ['quarter', '2026-Q2'], ['days', '["2026-06-12","2026-06-18"]'],
  ]);
  const range = page.locator('#range');
  await range.locator('[part="trigger"]').click();
  const start = await range.locator('[part="month-label"]').textContent();
  const end = await range.locator('[part="end-month-label"]').textContent();
  await range.locator('[part="end-next"]').click();
  await expect(range.locator('[part="month-label"]')).toHaveText(start);
  await expect(range.locator('[part="end-month-label"]')).not.toHaveText(end);
  await range.evaluate(element => {
    element.open = false;
    element.picker = 'quarter';
    element.values = ['2026-Q1', '2027-Q3'];
    element.open = true;
  });
  await range.locator('[part="end-next"]').click();
  await expect(range.locator('[part="month-label"]')).toHaveText('2026');
  await expect(range.locator('[part="end-month-label"]')).toHaveText('2028');
});

test('drawer gates close actions and ignores stale async approval', async ({ page }) => {
  await setup(page, '<hy-drawer heading="Guarded" open></hy-drawer>');
  const drawer = page.locator('hy-drawer');
  await drawer.evaluate(element => {
    element.pending = [];
    element.beforeClose = (reason, signal) => new Promise(resolve => element.pending.push({ reason, signal, resolve }));
    element.addEventListener('drawer-close', event => { element.reason = event.detail.reason; });
  });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  expect(await drawer.evaluate(element => element.pending.map(item => item.reason))).toEqual(['escape']);
  await drawer.evaluate(element => element.pending[0].resolve(false));
  await expect(drawer).toHaveAttribute('open', '');
  await drawer.getByRole('button', { name: /close/i }).click();
  await drawer.evaluate(element => { element.open = false; element.open = true; element.pending[1].resolve(true); });
  expect(await drawer.evaluate(element => element.pending[1].signal.aborted)).toBe(true);
  await expect(drawer).toHaveAttribute('open', '');
  await drawer.evaluate(element => { element.close('mask'); element.pending[2].resolve(true); });
  await expect.poll(() => drawer.evaluate(element => [element.open, element.reason])).toEqual([false, 'mask']);
});

test('Escape dismisses a nested editor before requesting a drawer close', async ({ page }) => {
  await setup(page, '<hy-drawer id="lower" open></hy-drawer><hy-drawer id="upper" open><hy-color-picker value="#f80"></hy-color-picker></hy-drawer>');
  const drawer = page.locator('#upper');
  const picker = drawer.locator('hy-color-picker');
  await picker.locator('[part="trigger"]').click();
  await expect(picker).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(picker).not.toHaveAttribute('open');
  await expect(drawer).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(drawer).not.toHaveAttribute('open');
  await expect(page.locator('#lower')).toHaveAttribute('open', '');
});
