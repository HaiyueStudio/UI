import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('C43-02 preserves same-name controls, files and native entry order', async ({ page }) => {
  await mount(page, '<hy-form><input name="tag" value="a"><hy-form-item name="tag"><input value="b"></hy-form-item><input name="note" value="n"><input name="tag" type="file"><input name="tag" value="c"></hy-form>');
  await page.locator('input[type=file]').setInputFiles({ name: 'same.txt', mimeType: 'text/plain', buffer: Buffer.from('test') });
  expect(await page.locator('hy-form').evaluate(form => {
    form.querySelector('hy-form-item').normalizeValue = value => [value.toUpperCase(), 'extra'];
    return [...form.formData].map(([name, value]) => [name, value instanceof File ? value.name : value]);
  })).toEqual([['tag', 'a'], ['tag', 'B'], ['tag', 'extra'], ['note', 'n'], ['tag', 'same.txt'], ['tag', 'c']]);
});

test('C43-03 restores latest text, individual checkboxes and upload queue after replacement', async ({ page }) => {
  await mount(page, '<hy-form preserve="false"><section><hy-form-item name="title"><input value="old"></hy-form-item><hy-form-item name="tag"><input type="checkbox" value="a" checked></hy-form-item><hy-form-item name="tag"><input type="checkbox" value="b"></hy-form-item><hy-form-item name="upload"><hy-upload name="upload"></hy-upload></hy-form-item></section></hy-form>');
  expect(await page.locator('hy-form').evaluate(async form => {
    form.preserve = true;
    const section = form.querySelector('section');
    const replacement = section.cloneNode(true);
    await section.querySelector('hy-upload').selectFiles([new File(['value'], 'preserved.txt')]);
    section.querySelector('input').value = 'latest';
    section.remove();
    const detached = [form.formData.get('title'), form.formData.getAll('tag'), form.formData.get('upload')?.name];
    form.formElement.append(replacement);
    const restored = [form.formData.get('title'), form.formData.getAll('tag'), replacement.querySelector('hy-upload').fileList[0]?.name];
    return [form.preserve, detached, restored];
  })).toEqual([true, ['latest', ['a'], 'preserved.txt'], ['latest', ['a'], 'preserved.txt']]);
});

test('C43-04 canceled reset is atomic and native and scoped resets release detached fields', async ({ page }) => {
  await mount(page, '<hy-form preserve><hy-form-item name="people[0].name"><input value="old"></hy-form-item><hy-form-item name="other"><input value="b"></hy-form-item></hy-form>');
  expect(await page.locator('hy-form').evaluate(async form => {
    const [item, other] = form.querySelectorAll('hy-form-item');
    item.querySelector('input').value = 'edit';
    item.remove();
    form.formElement.addEventListener('reset', event => event.preventDefault(), { once: true });
    form.reset();
    const canceled = form.formData.get('people[0].name');
    form.resetFields(['people.0.name']);
    const scoped = form.formData.get('people[0].name');
    other.remove();
    form.formElement.reset();
    await Promise.resolve();
    return [canceled, scoped, form.formData.get('other')];
  })).toEqual(['edit', null, null]);
});

test('C43-05 inline color and time commits clear server errors with the new value', async ({ page }) => {
  await mount(page, '<hy-form><hy-form-item label="Time" name="time"><hy-time-select></hy-time-select></hy-form-item><hy-form-item label="Color" name="color"><hy-color-picker-panel></hy-color-picker-panel></hy-form-item></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(element => {
    element.setFieldErrors({ color: 'Choose another color', time: 'Choose another time' });
    window.times = [];
    for (const type of ['input', 'value-change']) element.addEventListener(type, event => {
      if (event.target.matches('hy-time-select')) window.times.push([type, event.target.value, element.formData.get('time')]);
    });
  });
  await form.locator('hy-time-select select').selectOption('09:00');
  await form.locator('hy-color-picker-panel [part="presets"] button').first().click();
  expect(await form.evaluate(async form => [await form.submit(), window.times, [...form.querySelectorAll('hy-form-item')].map(item => item.error)]))
    .toEqual([true, [['value-change', '09:00', '09:00']], ['', '']]);
});

test('C43-07 a new range start invalidates the previously staged confirmation', async ({ page }) => {
  await mount(page, '<hy-form><hy-date-picker name="day" view-date="2026-12-01" range need-confirm open></hy-date-picker></hy-form>');
  const picker = page.locator('hy-date-picker');
  const day = date => picker.locator(`[data-date="2026-12-${date}"]`).first();
  await day('02').click();
  await day('07').click();
  const confirm = picker.getByRole('button', { name: 'Confirm', exact: true });
  await expect(confirm).toBeEnabled();
  await day('10').click();
  await expect(confirm).toBeDisabled();
  expect(await picker.evaluate(element => element.confirmSelection())).toBe(false);
  await day('13').click();
  await confirm.click();
  expect(await page.locator('hy-form').evaluate(form => JSON.parse(form.formData.get('day')))).toEqual(['2026-12-10', '2026-12-13']);
});

test('C43-08 and C43-22 validation and submission share a snapshot and reject stale conversions', async ({ page }) => {
  await mount(page, '<hy-form><hy-form-item name="x"><input value="a"></hy-form-item><hy-form-item name="y"><input value="b"></hy-form-item></hy-form>');
  expect(await page.locator('hy-form').evaluate(async form => {
    const [x, y] = form.querySelectorAll('hy-form-item');
    x.normalizeValue = value => value.toUpperCase();
    y.rules = [{ validator: (_value, _signal, context) => context.values.x === 'A' ? undefined : 'wrong context' }];
    const direct = await y.validate();
    let release;
    x.rules = [{ validator: () => new Promise(resolve => { release = resolve; }) }];
    const submissions = [];
    form.addEventListener('form-submit', event => submissions.push(event.detail.values.x));
    const stale = form.submit();
    x.normalizeValue = null;
    release();
    const submitted = await stale;
    x.rules = [];
    x.normalizeValue = () => { throw new Error('Invalid normalizer'); };
    let invalid;
    form.addEventListener('form-invalid', event => { invalid = event.detail.errors.x; });
    return [direct, submitted, await form.submit(), invalid, submissions];
  })).toEqual([true, false, false, 'Invalid normalizer', []]);
});

test('C43-23 a replacement upload can be removed while the old hook is still pending', async ({ page }) => {
  await mount(page, '<hy-upload></hy-upload>');
  expect(await page.locator('hy-upload').evaluate(async upload => {
    await upload.selectFiles([new File(['old'], 'old.txt')]);
    const [file] = upload.fileList;
    let signal;
    upload.beforeRemove = (entry, next) => entry.name === 'old.txt' ? (signal = next, new Promise(() => {})) : true;
    void upload.requestRemoveFile(file.uid);
    upload.fileList = [{ ...file, name: 'replacement.txt' }];
    const button = upload.shadowRoot.querySelector('[aria-label="Remove replacement.txt"]');
    return [signal.aborted, button.disabled, await upload.requestRemoveFile(file.uid), upload.fileList.length];
  })).toEqual([true, false, true, 0]);
});

test('C43-24 inline Escape clears drafts and confirmation restores date focus', async ({ page }) => {
  await mount(page, '<hy-date-picker-panel need-confirm view-date="2026-12-01" value="2026-11-30"></hy-date-picker-panel><hy-date-picker-panel id="time" need-confirm picker="datetime" view-date="2026-12-01"></hy-date-picker-panel>');
  const panel = page.locator('hy-date-picker-panel').first();
  const day = panel.locator('[data-date="2026-12-18"]');
  const confirm = panel.getByRole('button', { name: 'Confirm', exact: true });
  await day.click();
  await expect(confirm).toBeEnabled();
  await day.press('Escape');
  await expect(confirm).toBeDisabled();
  await day.click();
  await confirm.click();
  await expect(day).toBeFocused();
  const time = page.locator('#time');
  const timeDay = time.locator('[data-date="2026-12-19"]');
  await timeDay.click();
  await time.locator('[part=apply]').click();
  await expect(timeDay).toHaveAttribute('aria-selected', 'true');
});

test('C43-25 disallowed times clear consistently and stay cleared when bounds widen', async ({ page }) => {
  await mount(page, '<hy-form><hy-time-select name="time" value="09:00" required></hy-time-select></hy-form>');
  expect(await page.locator('hy-time-select').evaluate(element => {
    element.minTime = '10:00';
    const invalid = [element.value, element.shadowRoot.querySelector('select').value, element.closest('hy-form').formData.get('time'), element.checkValidity()];
    element.minTime = '08:00';
    return [invalid, element.value];
  })).toEqual([['', '', '', false], '']);
});

test('C43-26 commits a full typed hex draft to the selected gradient stop', async ({ page }) => {
  await mount(page, '<hy-color-picker-panel mode="gradient" display-channels></hy-color-picker-panel>');
  const panel = page.locator('hy-color-picker-panel');
  const input = panel.getByRole('textbox', { name: 'Color value' });
  await input.fill('');
  await input.pressSequentially('#aabbcc');
  await expect(input).toHaveValue('#aabbcc');
  await input.press('Enter');
  expect(await panel.evaluate(element => element.gradientStops[0].color)).toBe('rgb(170, 187, 204)');
});

test('C43-27 and C43-28 keep focus on usable calendar and transfer controls', async ({ page }) => {
  await mount(page, '<hy-calendar mode="year" view-date="2026-12-01"></hy-calendar><hy-transfer page-size="2" searchable></hy-transfer>');
  const calendar = page.locator('hy-calendar');
  await calendar.locator('[data-month="11"]').focus();
  await calendar.evaluate(element => { element.validRange = ['2026-08-02', '2026-09-10']; });
  await expect(calendar.locator('[data-month="8"][tabindex="0"]')).toBeFocused();
  const transfer = page.locator('hy-transfer');
  await transfer.evaluate(element => { element.options = [1, 2, 3].map(id => ({ value: String(id), label: String(id) })); });
  const next = transfer.getByRole('button', { name: 'Next page' }).first();
  await next.focus();
  await next.press('Enter');
  await expect(transfer.getByRole('button', { name: 'Previous page' }).first()).toBeFocused();
});

test('C43-46 and C43-47 native formdata fires once and slotted help is accessible', async ({ page }) => {
  await mount(page, '<hy-form preserve><hy-form-item name="slug" label="Slug"><input value="short" aria-description="Unique."><small slot="help">Use a short name.</small></hy-form-item></hy-form>');
  await expect(page.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription('Unique. Use a short name.');
  expect(await page.locator('hy-form').evaluate(async form => {
    const item = form.querySelector('hy-form-item');
    let calls = 0;
    let seen;
    let submitted;
    form.formElement.addEventListener('formdata', event => event.formData.set('token', String(++calls)));
    form.addEventListener('form-submit', event => { submitted = event.detail.values.token; });
    const direct = await item.validate();
    item.rules = [{ validator: (_value, _signal, { values }) => { seen = values.token; } }];
    return [direct, await form.submit(), calls, seen, submitted];
  })).toEqual([true, true, 1, '1', '1']);
});

test('C43-48 directory drops keep files that do not expose a directory entry', async ({ page }) => {
  await mount(page, '<hy-upload directory drag></hy-upload>');
  const upload = page.locator('hy-upload');
  await upload.evaluate(element => {
    const nested = new File(['one'], 'nested.txt');
    const separate = new File(['two'], 'separate.txt');
    const child = { isFile: true, fullPath: '/folder/nested.txt', file: resolve => resolve(nested) };
    const folder = { isDirectory: true, createReader() { let used = false; return { readEntries(resolve) { resolve(used ? [] : [child]); used = true; } }; } };
    const drop = new Event('drop', { cancelable: true, bubbles: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { types: ['Files'], items: [{ webkitGetAsEntry: () => folder }, { webkitGetAsEntry: () => null }], files: [nested, separate] } });
    element.shadowRoot.querySelector('[part=dropzone]').dispatchEvent(drop);
  });
  await expect.poll(() => upload.evaluate(element => element.fileList.map(({ name, relativePath }) => [name, relativePath ?? '']))).toEqual([
    ['nested.txt', 'folder/nested.txt'], ['separate.txt', ''],
  ]);
});
