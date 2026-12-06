import { expect, test } from '@playwright/test';

async function setup(page, html) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async markup => {
    (await import('/dist/index.js')).defineHaiyueUI();
    document.body.innerHTML = markup;
  }, html);
}

test('table virtualizes both axes, measures rows and retains fixed columns and semantic hooks', async ({ page }) => {
  await setup(page, '<hy-table style="width:420px;--hy-table-scroll-height:180px" virtual virtual-columns estimated-row-height="30" pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = Array.from({ length: 50 }, (_, index) => ({ key: `c${index}`, title: `Column ${index}`, width: 100, ...(index === 0 ? { fixed: 'start' } : index === 49 ? { fixed: 'end' } : {}) }));
    element.dataSource = Array.from({ length: 150 }, (_, index) => ({ id: index, c0: `Row ${index}` }));
    element.rowProps = record => ({ className: 'measured', style: { height: record.id % 2 ? '38px' : '66px' } });
    element.headerRowProps = kind => ({ attributes: { 'data-header': kind } });
    element.headerCellProps = column => ({ attributes: { 'data-header-key': column.key } });
    element.cellProps = ({ column }) => ({ attributes: { 'data-cell-key': column.key } });
    element.addEventListener('row-context-menu', event => { event.preventDefault(); element.dataset.context = String(event.detail.record.id); });
    element.addEventListener('row-double-click', event => { element.dataset.double = String(event.detail.record.id); });
  });
  await expect(table.locator('thead tr')).toHaveAttribute('data-header', 'titles');
  await expect(table.locator('tbody tr[data-index="0"]')).toHaveCSS('height', '66px');
  expect(await table.locator('thead th[data-header-key]').count()).toBeLessThan(15);
  expect(await table.locator('tbody tr[data-index]').count()).toBeLessThan(25);
  await table.locator('[part="scroller"]').evaluate(element => { element.scrollLeft = 2500; });
  await expect(table.locator('th[data-header-key="c25"]')).toBeVisible();
  await expect(table.locator('th[data-header-key="c0"]')).toBeVisible();
  await expect(table.locator('th[data-header-key="c49"]')).toBeVisible();
  await table.evaluate(element => element.scrollToRow(125));
  const row = table.locator('tr[data-index="125"]');
  await expect(row).toBeVisible();
  await row.locator('[data-cell-key="c25"]').dispatchEvent('contextmenu');
  await row.locator('[data-cell-key="c25"]').dispatchEvent('dblclick');
  await expect(table).toHaveAttribute('data-context', '125');
  await expect(table).toHaveAttribute('data-double', '125');
});

test('form debounces burst input, validates immediately on demand and restores independent disabled states', async ({ page }) => {
  await setup(page, '<hy-form><hy-form-item label="Title" name="title" validate-trigger="change" validate-debounce="120"><input></hy-form-item><hy-input name="custom" value="works"></hy-input><input name="manual" disabled></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(element => {
    const field = element.querySelector('hy-form-item');
    window.validation = [];
    field.rules = [{ validator(value) { window.validation.push(value); return 'First'; } }, { validator: () => 'Second' }];
  });
  await form.locator('input[name=title]').fill('first');
  await form.locator('input[name=title]').fill('last');
  await expect.poll(() => page.evaluate(() => window.validation)).toEqual(['last']);
  const item = form.locator('hy-form-item');
  await expect(item.locator('[part="error"]')).toHaveText('First');
  await item.evaluate(async field => { field.validateFirst = false; await field.validate(); });
  await expect(item.locator('[part="error"]')).toHaveText(/First\s+Second/u);
  await form.evaluate(element => { element.disabled = true; });
  expect(await form.evaluate(async element => ({ submitted: await element.submit(), values: [...element.formData] }))).toEqual({ submitted: false, values: [] });
  await expect(form.locator('hy-input input')).toBeDisabled();
  await form.evaluate(element => { element.disabled = false; });
  await expect(form.locator('hy-input input')).toBeEnabled();
  await expect(form.locator('input[name=manual]')).toBeDisabled();
});

test('select end-reached deduplicates a page and aborts it when a new search starts', async ({ page }) => {
  await setup(page, '<hy-select virtual searchable></hy-select>');
  const select = page.locator('hy-select');
  await select.evaluate(element => {
    element.options = Array.from({ length: 24 }, (_, index) => ({ value: String(index), label: `Item ${index}` }));
    window.pages = [];
    element.addEventListener('end-reached', event => window.pages.push(event.detail));
  });
  await select.getByRole('combobox').click();
  const panel = select.getByRole('listbox');
  await panel.evaluate(element => { element.scrollTop = element.scrollHeight; element.dispatchEvent(new Event('scroll')); });
  await panel.dispatchEvent('scroll');
  expect(await page.evaluate(() => window.pages.map(page => page.count))).toEqual([24]);
  await select.getByRole('combobox').fill('Item 1');
  expect(await page.evaluate(() => window.pages[0].signal.aborted)).toBe(true);
});

test('tree renders nodes with accessible keyboard state and inline color panel registers in isolation', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const registered = await page.evaluate(async () => {
    (await import('/dist/color-picker-panel.js')).defineColorPickerPanelComponents();
    (await import('/dist/tree.js')).defineTreeComponents();
    return Boolean(customElements.get('hy-color-picker'));
  });
  expect(registered).toBe(false);
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-color-picker-panel name="color" alpha></hy-color-picker-panel></form><hy-tree style="height:120px"></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = Array.from({ length: 250 }, (_, index) => ({ id: String(index), label: `Node ${index}` }));
    tree.renderTitle = ({ node }) => `[${node.label}]`;
    tree.renderIcon = () => '•';
  });
  const panel = page.locator('hy-color-picker-panel');
  await panel.getByRole('textbox', { name: 'Color value' }).fill('#c00c');
  expect(await panel.evaluate(element => new FormData(element.form).get('color'))).toBe('#cc0000cc');
  await panel.getByRole('textbox', { name: 'Color value' }).press('Enter');
  await expect(panel.getByRole('textbox', { name: 'Color value' })).toBeVisible();
  const tree = page.locator('hy-tree');
  await tree.focus();
  await page.keyboard.press('End');
  await expect(tree.getByRole('treeitem', { name: '[Node 249]' })).toBeVisible();
  expect(await tree.getByRole('treeitem').count()).toBeLessThan(40);
});

test('upload consumes only enabled file pastes and passes picker directory paths through to transport', async ({ page }) => {
  await setup(page, '<hy-upload directory pastable auto-upload="false"></hy-upload>');
  const upload = page.locator('hy-upload');
  await expect(upload.locator('input[type=file]')).toHaveAttribute('webkitdirectory', '');
  expect(await upload.evaluate(async element => {
    const transfer = new DataTransfer();
    const file = new File(['hello'], 'item.txt', { type: 'text/plain' });
    Object.defineProperty(file, 'webkitRelativePath', { value: 'folder/nested/item.txt' });
    transfer.items.add(file);
    const paste = () => element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
    element.disabled = true;
    const ignored = paste();
    element.disabled = false;
    const consumed = !paste();
    let path;
    element.request = async options => { path = options.relativePath; };
    await element.upload();
    return { ignored, consumed, path, count: element.fileList.length };
  })).toEqual({ ignored: true, consumed: true, path: 'folder/nested/item.txt', count: 1 });
});

test('table recomputes responsive columns and current row stays independent of selection', async ({ page }) => {
  await setup(page, '<hy-table style="width:600px" highlight-current-row selectable pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [{ key: 'name', title: 'Name' }, { key: 'secondary', title: 'Secondary', responsive: 500 }, { key: 'hidden', title: 'Hidden', hidden: true }];
    element.columnWidths = { secondary: 175 };
    element.dataSource = [{ id: 0, name: 'First' }, { id: 1, name: 'Second' }];
  });
  await expect(table.getByRole('columnheader', { name: 'Secondary' })).toBeVisible();
  await table.getByText('First').click();
  await expect(table.locator('tr[data-index="0"]')).toHaveAttribute('data-current', '');
  expect(await table.evaluate(element => [element.currentRowKey, element.selectedRowKeys])).toEqual([0, []]);
  await table.evaluate(element => { element.style.width = '320px'; });
  await expect(table.getByRole('columnheader', { name: 'Secondary' })).toHaveCount(0);
  await table.evaluate(element => { element.style.width = '620px'; element.hiddenColumnKeys = ['name']; });
  await expect(table.getByRole('columnheader', { name: 'Secondary' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Name', exact: true })).toHaveCount(0);
  expect(await table.evaluate(element => element.columnWidths.secondary)).toBe(175);
});

test('normalized form values survive field removal and restore into a replacement field', async ({ page }) => {
  await setup(page, '<hy-form layout="horizontal" preserve label-width="80px" label-align="end" required-mark="false"><hy-form-item label="Project" name="project" required><input><small slot="help">Use a short name</small></hy-form-item></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(element => { element.querySelector('hy-form-item').normalizeValue = value => value.trim().toUpperCase(); });
  await expect(form.getByText('Use a short name')).toBeVisible();
  await form.locator('input').fill(' alpha ');
  const state = await form.evaluate(async element => {
    const live = element.values.project;
    element.querySelector('hy-form-item').remove();
    const unmounted = element.values.project;
    const replacement = document.createElement('hy-form-item');
    replacement.name = 'project';
    replacement.normalizeValue = value => value.trim().toUpperCase();
    replacement.append(document.createElement('input'));
    element.formElement.append(replacement);
    await Promise.resolve();
    return { live, unmounted, restored: replacement.value, submitted: element.values.project };
  });
  expect(state).toEqual({ live: 'ALPHA', unmounted: 'ALPHA', restored: ' alpha ', submitted: 'ALPHA' });
});

test('controlled tree keys apply before data and virtual tree search reveals distant results', async ({ page }) => {
  await setup(page, '<hy-tree></hy-tree><hy-tree-select searchable virtual></hy-tree-select>');
  const tree = page.locator('hy-tree');
  await tree.evaluate(element => {
    element.expandedKeys = ['parent'];
    element.data = [{ id: 'parent', label: 'Parent', children: [{ id: 'child', label: 'Child' }] }];
  });
  await expect(tree.getByRole('treeitem', { name: 'Child' })).toBeVisible();
  await tree.evaluate(element => element.collapseAll());
  await expect(tree.getByRole('treeitem', { name: 'Child' })).toHaveCount(0);
  const select = page.locator('hy-tree-select');
  await select.evaluate(element => {
    element.options = [{ value: 'directory', label: 'Directory', expanded: true, children: Array.from({ length: 220 }, (_, index) => ({ value: String(index), label: `File ${index}` })) }];
  });
  const input = select.getByRole('combobox');
  await input.click();
  expect(await select.getByRole('treeitem').count()).toBeLessThan(30);
  await input.press('End');
  const last = select.getByRole('treeitem', { name: 'File 219', exact: true });
  await expect(last).toBeVisible();
  await expect(input).toHaveAttribute('aria-activedescendant', await last.getAttribute('id'));
  await input.fill('File 218');
  expect(await select.evaluate(element => element.reveal('218'))).toBe(true);
  await input.press('Enter');
  expect(await select.evaluate(element => element.value)).toBe('218');
});

test('external Select search preserves sorting and duplicate searches can reset it', async ({ page }) => {
  await setup(page, '<hy-select virtual searchable search-value="ap"></hy-select>');
  const select = page.locator('hy-select');
  await select.evaluate(element => {
    element.options = [{ value: 'a', label: 'Apple' }, { value: 'b', label: 'Apricot' }, { value: 'c', label: 'Cherry' }];
    element.filterSort = (left, right) => right.label.localeCompare(left.label);
  });
  await select.getByRole('combobox').click();
  await expect(select.getByRole('option')).toHaveText(['Apricot', 'Apple']);
  await select.getByRole('combobox').fill('ch');
  await expect(select.getByRole('option')).toHaveText(['Cherry']);
  await select.evaluate(element => { element.searchValue = 'ap'; });
  await expect(select.getByRole('option')).toHaveText(['Apricot', 'Apple']);
});

test('date confirmation separates drafts, time slots respect disabled bounds and page layouts reorder controls', async ({ page }) => {
  await setup(page, '<hy-date-picker need-confirm view-date="2026-12-01" value="2026-11-30"></hy-date-picker><hy-time-select start="09:00" end="10:00" step="20" min-time="09:20"></hy-time-select><hy-pagination layout="sizes next pages total" pager-count="5" total="1000" page="50"></hy-pagination>');
  const date = page.locator('hy-date-picker');
  await date.evaluate(element => { element.renderCell = ({ text }) => `•${text}`; });
  await date.locator('[part="trigger"]').click();
  const day = date.locator('[data-date="2026-12-18"]');
  await expect(day).toHaveText('•18');
  await day.click();
  expect(await date.evaluate(element => element.value)).toBe('2026-11-30');
  await date.locator('[part="cancel"]').click();
  expect(await date.evaluate(element => element.value)).toBe('2026-11-30');
  await date.locator('[part="trigger"]').click();
  await day.click();
  await date.locator('[part="confirm"]').click();
  expect(await date.evaluate(element => element.value)).toBe('2026-12-18');
  const time = page.locator('hy-time-select');
  await expect(time.locator('option[value="09:00"]')).toBeDisabled();
  await time.locator('select').selectOption('09:40');
  expect(await time.evaluate(element => element.value)).toBe('09:40');
  const pagination = page.locator('hy-pagination');
  await expect(pagination.locator('[part="pages"] button')).toHaveCount(5);
  expect(await pagination.locator('nav').evaluate(nav => [...nav.children].map(node => node.getAttribute('part')))).toEqual(['page-size', 'next', 'pages', 'total']);
  await pagination.evaluate(element => { element.hideOnSinglePage = true; element.total = 1; });
  await expect(pagination.locator('nav')).toBeHidden();
});

test('async upload confirmation deduplicates and cannot remove a replacement with the same uid', async ({ page }) => {
  await setup(page, '<hy-upload></hy-upload>');
  expect(await page.locator('hy-upload').evaluate(async element => {
    const file = { uid: 'same', name: 'First', status: 'done' };
    element.fileList = [file];
    let finish, signal;
    element.beforeRemove = (_file, abort) => { signal = abort; return new Promise(resolve => { finish = resolve; }); };
    const first = element.requestRemoveFile(file.uid);
    const duplicate = await element.requestRemoveFile(file.uid);
    element.fileList = [{ ...file, name: 'Replacement' }];
    finish(true);
    return [await first, duplicate, signal.aborted, element.fileList[0].name];
  })).toEqual([false, false, true, 'Replacement']);
});

test('scoped prompt mounts in its container and stale validation cannot submit edited input', async ({ page }) => {
  await setup(page, '<div id="scope"><hy-config-provider popup-z-index="2200"><button id="launch">Start</button></hy-config-provider></div>');
  await page.evaluate(() => {
    const provider = document.querySelector('hy-config-provider');
    provider.popupContainer = document.querySelector('#scope');
    document.querySelector('#launch').addEventListener('click', () => {
      window.answer = provider.feedback.prompt({ inputLabel: 'Name', validate: (_value, signal) => new Promise(resolve => { window.validators ??= []; window.validators.push({ resolve, signal }); }) });
    });
  });
  await page.getByText('Start').click();
  const modal = page.locator('#scope hy-modal');
  await expect(modal).toHaveCount(1);
  const input = modal.getByRole('textbox', { name: 'Name' });
  await input.fill('old');
  await modal.getByRole('button', { name: 'OK' }).click();
  await input.fill('new');
  expect(await page.evaluate(() => window.validators[0].signal.aborted)).toBe(true);
  await page.evaluate(() => window.validators[0].resolve());
  await expect(modal).toHaveAttribute('open');
  await input.press('Enter');
  await page.evaluate(() => window.validators[1].resolve());
  expect(await page.evaluate(() => window.answer)).toEqual({ accepted: true, value: 'new' });
  await expect(modal).toHaveCount(0);
});

test('context dropdown keyboard selection can retain the menu and tooltip obeys controlled state', async ({ page }) => {
  await setup(page, '<hy-dropdown trigger="contextmenu"><button slot="trigger">Actions</button></hy-dropdown><hy-tooltip controlled trigger="click" delay="0" label="Hint"><button>Show hint</button></hy-tooltip>');
  await page.locator('hy-dropdown').evaluate(element => { element.items = [{ value: 'disabled', label: 'Disabled', disabled: true }, { value: 'pin', label: 'Pin', keepOpen: true }, { value: 'close', label: 'Close' }]; });
  const trigger = page.getByRole('button', { name: 'Actions' });
  await trigger.press('Shift+F10');
  const pin = page.getByRole('menuitem', { name: 'Pin' });
  await expect(pin).toBeFocused();
  await pin.press('Enter');
  await expect(pin).toBeVisible();
  await pin.press('Escape');
  await expect(trigger).toBeFocused();
  const tooltip = page.locator('hy-tooltip');
  await tooltip.evaluate(element => { element.addEventListener('open-change', event => { element.dataset.request = String(event.detail.open); }); });
  await page.getByRole('button', { name: 'Show hint' }).click();
  await expect(tooltip).toHaveAttribute('data-request', 'true');
  await expect(tooltip.getByRole('tooltip')).toHaveCount(0);
  await tooltip.evaluate(element => { element.open = true; });
  await expect(tooltip.getByRole('tooltip')).toBeVisible();
});

test('multisplitter clamps adjacent keyboard movement and restores collapsed pane sizes', async ({ page }) => {
  await setup(page, '<hy-splitter style="width:450px;height:120px"><div min-size="100">A</div><div min-size="80">B</div><div min-size="100" collapsible>C</div></hy-splitter>');
  const split = page.locator('hy-splitter');
  const divider = split.getByRole('separator').first();
  await divider.press('Home');
  const sizes = await split.evaluate(element => element.sizes);
  expect(sizes[0]).toBeCloseTo(100);
  expect(sizes.reduce((sum, value) => sum + value, 0)).toBeCloseTo(434);
  await split.evaluate(element => element.collapse(2));
  expect(await split.evaluate(element => [element.sizes[2], element.collapsedPanels])).toEqual([0, [2]]);
  await split.getByRole('separator').last().press('Enter');
  expect(await split.evaluate(element => element.sizes[2])).toBeGreaterThanOrEqual(100);
});

test('Listy virtualizes selected groups and countdown resumes from frozen remaining time', async ({ page }) => {
  await setup(page, '<hy-listy multiple style="--hy-listy-height:128px"></hy-listy><hy-countdown></hy-countdown>');
  const list = page.locator('hy-listy');
  await list.evaluate(element => { element.items = Array.from({ length: 180 }, (_, index) => ({ key: String(index), label: `Row ${index}`, group: index < 90 ? 'A' : 'B' })); });
  const control = list.getByRole('listbox');
  await control.press('End');
  await control.press('Space');
  expect(await list.evaluate(element => element.selectedKeys)).toEqual(['179']);
  expect(await list.getByRole('option').count()).toBeLessThan(30);
  await page.clock.install();
  const countdown = page.locator('hy-countdown');
  await countdown.evaluate(element => { element.deadline = Date.now() + 3000; window.finishes = 0; element.addEventListener('finish', () => window.finishes++); element.pause(); });
  const frozen = await countdown.evaluate(element => element.remaining);
  await page.clock.runFor(5000);
  expect(frozen).toBeGreaterThan(2900);
  expect(await countdown.evaluate(element => [element.paused, element.remaining, window.finishes])).toEqual([true, frozen, 0]);
  await countdown.evaluate(element => element.resume());
  await page.clock.runFor(3100);
  expect(await page.evaluate(() => window.finishes)).toBe(1);
});

test('gradient stops round trip through form data and disabled color controls cannot edit a stop', async ({ page }) => {
  await setup(page, '<form><hy-color-picker-panel mode="gradient" show-channels alpha name="paint"></hy-color-picker-panel></form>');
  const panel = page.locator('hy-color-picker-panel');
  await panel.evaluate(element => { element.gradientStops = [{ color: '#000', position: 0 }, { color: 'hsv(240, 100%, 100%, 0.4)', position: 100 }]; });
  await expect(panel.getByRole('combobox', { name: 'Gradient stop' }).locator('option')).toHaveCount(2);
  await panel.getByRole('button', { name: 'Add stop' }).click();
  await panel.getByRole('spinbutton', { name: 'Stop position' }).fill('25');
  await panel.getByRole('spinbutton', { name: 'Stop position' }).press('Tab');
  expect(await panel.evaluate(element => element.gradientStops.map(stop => stop.position))).toEqual([0, 25, 100]);
  expect(await panel.evaluate(element => new FormData(element.form).get('paint'))).toMatch(/rgba\(0, 0, 255, 0\.4\) 100%/);
  await panel.evaluate(element => { element.disabled = true; });
  await expect(panel.getByRole('spinbutton', { name: 'Hue' })).toBeDisabled();
});

test('calendar bounds include partial months and Transfer retains off-page checked keys', async ({ page }) => {
  await setup(page, '<hy-calendar show-week min="2026-12-12" max="2027-01-04" view-date="2026-12-01"></hy-calendar><hy-transfer one-way page-size="2"></hy-transfer>');
  const calendar = page.locator('hy-calendar');
  await expect(calendar.getByRole('rowheader')).toHaveCount(6);
  await expect(calendar.locator('[data-date="2026-12-11"]')).toBeDisabled();
  await expect(calendar.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  await calendar.getByRole('button', { name: 'Next month' }).click();
  await expect(calendar.getByRole('button', { name: 'Next month' })).toBeDisabled();
  await expect(calendar.locator('[data-date="2027-01-04"]')).toBeEnabled();
  const transfer = page.locator('hy-transfer');
  await transfer.evaluate(element => { element.options = Array.from({ length: 5 }, (_, index) => ({ value: String(index), label: `Item ${index}` })); });
  await transfer.getByRole('checkbox', { name: 'Item 0' }).check();
  await transfer.getByRole('button', { name: 'Next page' }).click();
  await transfer.getByRole('checkbox', { name: 'Item 2' }).check();
  await transfer.getByRole('button', { name: 'Move to selected' }).click();
  expect(await transfer.evaluate(element => element.values)).toEqual(['0', '2']);
  await expect(transfer.getByRole('button', { name: 'Move to available' })).toHaveCount(0);
  await transfer.getByRole('button', { name: 'Remove Item 2' }).click();
  expect(await transfer.evaluate(element => element.values)).toEqual(['0']);
});

test('typography edits safely, rich badge stays visible and Backtop scrolls only its target', async ({ page }) => {
  await setup(page, '<hy-typography style="width:120px" as="h2" lines="2" editable>Long sample text repeated many times for wrapping and expansion.</hy-typography><hy-badge count="0"><strong slot="badge">New</strong></hy-badge><div id="scroller" style="height:60px;overflow:auto"><div style="height:300px"></div></div><hy-backtop inline target="#scroller" visibility-height="5" behavior="instant"></hy-backtop>');
  const typography = page.locator('hy-typography');
  await expect(typography.getByRole('heading', { level: 2 })).toBeVisible();
  await typography.getByRole('button', { name: 'Expand' }).click();
  await expect(typography.getByRole('button', { name: 'Collapse' })).toBeVisible();
  await typography.getByRole('button', { name: 'Edit', exact: true }).click();
  await typography.getByRole('textbox').fill('<script>Plain text</script>');
  await typography.getByRole('button', { name: 'Save' }).click();
  await expect(typography.getByRole('heading')).toHaveText('<script>Plain text</script>');
  await expect(page.getByText('New', { exact: true })).toBeVisible();
  const back = page.getByRole('button', { name: 'Back to top' });
  await expect(back).toHaveCount(0);
  await page.locator('#scroller').evaluate(element => { element.scrollTop = 150; });
  await back.click();
  await expect.poll(() => page.locator('#scroller').evaluate(element => element.scrollTop)).toBe(0);
});

test('progress clips segments, tour keeps step button semantics and gallery initializes all priority examples', async ({ page }) => {
  await setup(page, '<hy-progress percent="50" success-percent="30" target="80"></hy-progress><hy-tour show-step-markers></hy-tour>');
  const progress = page.locator('hy-progress');
  await progress.evaluate(element => { element.segments = [{ percent: 30, color: 'orange' }, { percent: 25, color: 'red' }]; });
  await expect(progress.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  expect(await progress.locator('[part="segment"]').evaluateAll(items => items.map(item => item.style.width))).toEqual(['30%', '20%']);
  await expect(progress.locator('[part="target"]')).toHaveCount(1);
  const tour = page.locator('hy-tour');
  await tour.evaluate(element => { element.steps = [{ title: 'Step one', nextDisabled: true, marker: 'A' }, { title: 'Step two', marker: 'B' }]; element.indicatorsRenderer = (index, total) => `${index + 1} of ${total}`; element.start(); });
  await expect(tour.getByRole('button', { name: '1. Step one' })).toHaveAttribute('aria-current', 'step');
  await tour.getByRole('button', { name: '2. Step two' }).click();
  await expect(tour.getByRole('button', { name: 'Finish' })).toBeEnabled();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/examples/');
  await expect(page.locator('#comparison-table tr[data-index]').first()).toBeVisible();
  await expect(page.locator('#comparison-medium hy-time-select option').first()).toHaveText(/Select time|选择时间/u);
  await expect(page.locator('#comparison-low hy-color-picker-panel input[aria-label="Color value"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('modal stays within viewport and preview stops navigation at the selected boundary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page, '<hy-modal open draggable width="460" max-width="300" height="220" heading="Dialog"></hy-modal><hy-image-preview initial-zoom="1.5" zoom-step="0.25" loop="false" toolbar-position="bottom"></hy-image-preview>');
  const modal = page.locator('hy-modal');
  const header = modal.locator('[part="header"]');
  const dialog = modal.getByRole('dialog');
  await expect(dialog).toHaveCSS('width', '300px');
  const start = await dialog.boundingBox();
  await header.press('Shift+ArrowRight');
  await expect.poll(async () => (await dialog.boundingBox()).x).toBeGreaterThan(start.x);
  await modal.evaluate(element => element.resetPosition());
  await expect.poll(async () => Math.round((await dialog.boundingBox()).x)).toBe(Math.round(start.x));
  await modal.evaluate(element => element.close());
  const preview = page.locator('hy-image-preview');
  await preview.evaluate(element => {
    const src = '/examples/assets/haiyue-logo.png';
    element.images = [{ src, alt: 'First' }, { src, alt: 'Second' }];
    element.show(0);
  });
  await expect(preview.getByRole('button', { name: 'Previous image' })).toBeDisabled();
  await expect(preview.locator('[part="toolbar"]')).toHaveCSS('order', '1');
  await expect(preview.getByRole('img', { name: 'First' })).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
  await preview.getByRole('button', { name: 'Zoom in' }).click();
  await expect(preview.getByRole('img', { name: 'First' })).toHaveCSS('transform', 'matrix(1.75, 0, 0, 1.75, 0, 0)');
  await preview.getByRole('button', { name: 'Next image' }).click();
  await expect(preview.getByRole('button', { name: 'Next image' })).toBeDisabled();
});

test('description row spans and semantic properties reflow, and tab icon is decorative', async ({ page }) => {
  await setup(page, '<hy-descriptions column="2" responsive="false"></hy-descriptions><hy-tabs><small slot="bar-end">Actions</small></hy-tabs>');
  const description = page.locator('hy-descriptions');
  await description.evaluate(element => {
    element.items = [{ key: 'span', label: 'Owner', value: 'Ai', rowSpan: 2, valueAttrs: { title: 'Full name', 'data-owner': 'ai' } }, { key: 'a', label: 'State', value: 'Ready' }, { key: 'b', label: 'Type', value: 'Image' }];
  });
  await expect(description.locator('[data-key="span"]')).toHaveCSS('grid-row-end', 'span 2');
  await expect(description.locator('[data-owner="ai"]')).toHaveAttribute('title', 'Full name');
  await expect(description.locator('[data-key="b"]')).toHaveCSS('grid-column-start', '2');
  await description.evaluate(element => { element.column = 1; element.items = element.items.map(({ valueAttrs, ...item }) => item); });
  await expect(description.locator('[data-owner="ai"]')).toHaveCount(0);
  await expect(description.locator('[data-key="b"]')).toHaveCSS('grid-column-start', '1');
  const tabs = page.locator('hy-tabs');
  await tabs.evaluate(element => { element.options = [{ value: 'a', label: 'Summary', icon: '★' }, { value: 'b', label: 'History', disabled: true }]; });
  await expect(tabs.getByRole('tab', { name: 'Summary', exact: true }).locator('[part="icon"]')).toBeVisible();
  await expect(tabs.getByRole('tab', { name: 'History' })).toBeDisabled();
  await expect(tabs.getByText('Actions')).toBeVisible();
});
