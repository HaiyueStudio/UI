import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('R48-01 projects successful controls before the native formdata listener', async ({ page }) => {
  await mount(page, '<hy-form><input name="phrase" dirname="tag" value="text"><hy-form-item name="tag"><input value="client"><input type="checkbox" name="tag" value="unchecked"><input type="checkbox" name="tag" value="checked" checked></hy-form-item><input name="tag" value="other"></hy-form>');
  const result = await page.locator('hy-form').evaluate(async form => {
    form.querySelector('hy-form-item').normalizeValue = value => typeof value === 'string' ? value.toUpperCase() : String(value);
    const observed = [];
    form.formElement.addEventListener('formdata', ({ formData }) => {
      observed.push(formData.getAll('tag'));
      formData.set('tag', 'server-replacement');
      formData.append('tag', 'server-extra');
    });
    let sent;
    form.addEventListener('form-submit', event => { sent = event.detail.formData.getAll('tag'); });
    const succeeded = await form.submit();
    return { succeeded, sent, observed };
  });
  expect(result).toEqual({ succeeded: true, sent: ['server-replacement', 'server-extra'], observed: [['ltr', 'CLIENT', 'true', 'other']] });
});

test('R48-02 active radio and replacement fields supersede archived values', async ({ page }) => {
  await mount(page, '<hy-form preserve><hy-form-item><input type="radio" name="choice" value="a" checked></hy-form-item><hy-form-item><input type="radio" name="choice" value="b"></hy-form-item><hy-form-item><input name="text" value="old"></hy-form-item><hy-form-item><input name="opt" value="old"></hy-form-item></hy-form>');
  const snapshots = await page.locator('hy-form').evaluate(form => {
    form.querySelector('[value=a]').closest('hy-form-item').remove();
    form.querySelector('[name=text]').closest('hy-form-item').remove();
    form.querySelector('[name=opt]').closest('hy-form-item').remove();
    const archived = Object.fromEntries(form.formData);
    form.querySelector('[value=b]').click();
    form.formElement.insertAdjacentHTML('beforeend', '<hy-form-item><textarea name="text">new</textarea></hy-form-item><hy-form-item preserve="false"><input name="opt" value="fresh"></hy-form-item>');
    return [archived, Object.fromEntries(form.formData), form.formData.getAll('choice'), form.formData.getAll('text'), form.formData.getAll('opt')];
  });
  expect(snapshots).toEqual([{ choice: 'a', text: 'old', opt: 'old' }, { choice: 'b', text: 'new', opt: 'fresh' }, ['b'], ['new'], ['fresh']]);
});

test('R48-03 and R48-07 retain the current normalizer and validation errors across detachment', async ({ page }) => {
  await mount(page, '<hy-form preserve><hy-form-item><input name="x" value="source"></hy-form-item></hy-form>');
  const result = await page.locator('hy-form').evaluate(async form => {
    const item = form.querySelector('hy-form-item');
    const events = [];
    form.addEventListener('form-invalid', () => events.push('invalid'));
    form.addEventListener('form-submit', () => events.push('submit'));
    item.normalizeValue = () => { throw new Error('cannot normalize'); };
    const mounted = await form.submit();
    item.remove();
    const detached = await form.submit();
    const omitted = form.formData.get('x');
    form.formElement.append(item);
    const remounted = await form.submit();
    item.normalizeValue = value => value.toUpperCase();
    item.remove();
    return { mounted, detached, remounted, omitted, fixed: await form.submit(), value: form.formData.get('x'), events };
  });
  expect(result).toEqual({ mounted: false, detached: false, remounted: false, omitted: null, fixed: true, value: 'SOURCE', events: ['invalid', 'invalid', 'invalid', 'submit'] });
});

test('R48-08 normalizer invalidation aborts a pending validator and permits a fresh submit', async ({ page }) => {
  await mount(page, '<hy-form><hy-form-item><input name="x" value="source"></hy-form-item></hy-form>');
  const result = await page.locator('hy-form').evaluate(async form => {
    const item = form.querySelector('hy-form-item');
    item.normalizeValue = value => value.toUpperCase();
    let obsolete;
    item.rules = [{ validator: (value, signal) => {
      if (value === 'SOURCE') { obsolete = signal; return new Promise(() => {}); }
      return '';
    } }];
    const pending = form.submit();
    item.normalizeValue = value => value.toLowerCase();
    return [await pending, obsolete?.aborted, await form.submit(), item.status, form.formData.get('x')];
  });
  expect(result).toEqual([false, true, true, 'success', 'source']);
});

test('R48-04 date inputs, staged range and dynamic bounds use the same confirmation state', async ({ page }) => {
  await mount(page, `<hy-form>
    <hy-date-picker-panel id="single" name="date" editable need-confirm value="2026-10-01" view-date="2026-10-01"></hy-date-picker-panel>
    <hy-date-picker-panel id="range" name="range" editable range need-confirm range-value='["2026-10-01","2026-10-02"]' view-date="2026-10-01"></hy-date-picker-panel>
    <hy-date-picker-panel id="multi" name="multi" multiple need-confirm view-date="2026-10-01"></hy-date-picker-panel>
  </hy-form>`);
  const editors = id => page.locator(`#${id} [part=edit-values] input`);
  const part = (id, name) => page.locator(`#${id} [part=${name}]`);
  await editors('single').fill('2026-10-05');
  await part('single', 'apply').click();
  await editors('single').fill('2026-10-20');
  await expect(part('single', 'confirm')).toBeDisabled();
  await expect(page.locator('#single')).toHaveJSProperty('value', '2026-10-01');
  await part('single', 'apply').click();
  await part('single', 'confirm').click();
  await editors('range').nth(0).fill('2026-10-12');
  await editors('range').nth(1).fill('2026-10-18');
  await part('range', 'apply').click();
  await expect(editors('range').nth(0)).toHaveValue('2026-10-12');
  await expect(editors('range').nth(1)).toHaveValue('2026-10-18');
  await part('range', 'confirm').click();
  await page.locator('#multi [data-date="2026-10-07"]').click();
  expect(await page.locator('#multi').evaluate(picker => {
    picker.min = '2026-11-01';
    return picker.confirmSelection();
  })).toBe(false);
  await expect(part('multi', 'confirm')).toBeDisabled();
  const entries = await page.locator('hy-form').evaluate(form => [...form.formData]);
  expect(entries).toEqual([['date', '2026-10-20'], ['range', '["2026-10-12","2026-10-18"]'], ['multi', '[]']]);
});

test('R48-09 TimeSelect preserves seconds, including steps shorter than a minute', async ({ page }) => {
  await mount(page, '<hy-form><hy-time-select name="x" start="09:00:10" end="09:01:20" min-time="09:00:20" max-time="09:01:10" step="00:00:25"></hy-time-select></hy-form>');
  const editor = page.locator('hy-time-select select');
  expect(await editor.evaluate(select => [...select.options].slice(1).map(option => [option.value, option.disabled]))).toEqual([
    ['09:00:10', true], ['09:00:35', false], ['09:01', false],
  ]);
  await editor.selectOption('09:00:35');
  expect(await page.locator('hy-form').evaluate(form => form.formData.get('x'))).toBe('09:00:35');
});

test('R48-10 synchronous removal aborts exactly the pending request for that UID', async ({ page }) => {
  await mount(page, '<hy-upload multiple></hy-upload>');
  const result = await page.locator('hy-upload').evaluate(async upload => {
    await upload.selectFiles([new File(['old'], 'old.txt')]);
    const [original] = upload.fileList;
    let signal;
    upload.beforeRemove = (_, current) => {
      signal = current;
      return new Promise(resolve => current.addEventListener('abort', () => resolve(true), { once: true }));
    };
    const pending = upload.requestRemoveFile(original.uid);
    const removed = upload.removeFile(original.uid);
    upload.fileList = [{ ...original, name: 'replacement' }];
    return [removed, signal.aborted, await pending, upload.fileList.map(file => file.name)];
  });
  expect(result).toEqual([true, true, false, ['replacement']]);
});

test('R48-11 directory drop keeps an independent File with matching metadata', async ({ page }) => {
  await mount(page, '<hy-upload multiple directory drag></hy-upload>');
  const result = await page.locator('hy-upload').evaluate(async upload => {
    const file = text => new File([text], 'same.txt', { type: 'text/plain', lastModified: 1 });
    const directory = file('a');
    const ordinary = file('b');
    const clone = file('a');
    const entry = { isFile: true, fullPath: '/folder/same.txt', file: receive => receive(directory) };
    const drop = new Event('drop', { cancelable: true, bubbles: true });
    Object.defineProperty(drop, 'dataTransfer', { value: {
      types: ['Files'], files: [ordinary, directory],
      items: [{ webkitGetAsEntry: () => entry, getAsFile: () => clone }, { webkitGetAsEntry: () => null, getAsFile: () => ordinary }],
    } });
    const selected = new Promise(resolve => upload.addEventListener('upload-change', resolve, { once: true }));
    upload.shadowRoot.querySelector('[part=dropzone]').dispatchEvent(drop);
    await selected;
    return Promise.all(upload.fileList.map(async item => [item.relativePath ?? '', await item.file.text()]));
  });
  expect(result).toEqual([['folder/same.txt', 'a'], ['', 'b']]);
});
