import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.route('**/input-r11.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body></body>',
  }));
  await page.goto('/input-r11.html');
});

test('R11-03 required multiple and range values block native submission before any edits and after reconnect', async ({ page }) => {
  const states = await page.evaluate(async () => {
    (await import('/dist/date-picker.js')).defineDatePickerComponents();
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    const states = [];
    for (const tag of ['hy-date-picker', 'hy-date-picker-panel']) {
      for (const mode of ['multiple', 'range']) {
        const form = document.body.appendChild(document.createElement('form'));
        const field = document.createElement(tag);
        field.setAttribute('name', 'times');
        field.setAttribute('required', '');
        field.picker = 'datetime';
        field[mode] = true;
        form.append(field);
        const submissions = [];
        form.addEventListener('submit', event => {
          event.preventDefault();
          submissions.push(new FormData(form).get('times'));
        });
        const firstMissing = field.validity.valueMissing;
        form.requestSubmit();
        field.remove();
        form.append(field);
        const afterReconnect = field.checkValidity();
        const key = mode === 'multiple' ? 'multipleValues' : 'values';
        field[key] = ['2026-05-06T09:30', '2026-05-06T10:00'];
        form.requestSubmit();
        field[key] = mode === 'multiple' ? [] : null;
        states.push({ firstMissing, afterReconnect, afterClear: form.checkValidity(), submissions });
        form.remove();
      }
    }
    return states;
  });
  expect(states).toEqual(Array(4).fill({
    firstMissing: true, afterReconnect: false, afterClear: false,
    submissions: ['["2026-05-06T09:30","2026-05-06T10:00"]'],
  }));
});

test('R11-04 resetting or restoring the same inline value discards staged times', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    const results = [];
    for (const initial of [[], ['2026-05-05T09:00']]) {
      const form = document.body.appendChild(document.createElement('form'));
      const field = document.createElement('hy-date-picker-panel');
      field.picker = 'datetime';
      field.multiple = field.needConfirm = true;
      field.multipleValues = initial;
      field.setAttribute('name', 'times');
      form.append(field);
      let changes = 0;
      field.addEventListener('value-change', () => changes++);
      for (const restore of [() => form.reset(), () => field.formStateRestoreCallback(JSON.stringify(initial))]) {
        field.shadowRoot.querySelector('input').value = '2026-05-06T09:30';
        field.shadowRoot.querySelector('[part=apply]').click();
        const staged = !field.shadowRoot.querySelector('[part=confirm]').disabled;
        restore();
        results.push([staged, field.shadowRoot.querySelector('[part=confirm]').disabled, field.confirmSelection(),
          new FormData(form).get('times'), changes]);
      }
      form.remove();
    }
    return results;
  });
  expect(results).toEqual(['[]', '[]', '["2026-05-05T09:00"]', '["2026-05-05T09:00"]'].map(value =>
    [true, true, false, value, 0]));
});

test('R11-05/15 active wheel rejects confirmation and a coalesced release commits its final coordinate', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
    const options = [1, 2, 3, 4].map(value => ({ value: String(value) }));
    const results = [];
    for (const multi of [false, true]) {
      for (const native of [false, true]) {
        const wheel = document.body.appendChild(document.createElement('hy-wheel-picker'));
        wheel.showToolbar = true;
        if (!native) wheel.inertia = false;
        wheel.setData(multi ? [[{ value: 'A' }], options] : options);
        const child = multi ? wheel.shadowRoot.querySelectorAll('hy-wheel-picker')[1] : wheel;
        const view = child.shadowRoot.querySelector('[role=listbox]');
        const confirms = [];
        wheel.addEventListener('confirm', e => confirms.push(e.detail.values));
        const point = (type, clientY) => view.dispatchEvent(new PointerEvent(type, {
          pointerId: 7, pointerType: 'touch', isPrimary: true, clientY, bubbles: true, composed: true,
        }));
        if (native) {
          view.dispatchEvent(new Event('touchstart'));
          view.scrollTop = 88;
        } else {
          point('pointerdown', 160);
          point('pointermove', 140);
        }
        const early = wheel.confirm();
        wheel.shadowRoot.querySelector('[part=confirm]').click();
        if (native) view.dispatchEvent(Object.assign(new Event('touchend'), { targetTouches: [] }));
        else point('pointerup', 72);
        const complete = wheel.confirm();
        view.scrollTop = 0;
        wheel.cancel();
        results.push({ early, complete, confirms, restored: wheel.values });
        wheel.remove();
      }
    }
    return results;
  });
  expect(results).toEqual([['3'], ['3'], ['A','3'], ['A','3']].map(restored => ({
    early: false, complete: true, confirms: [restored], restored,
  })));
});

test('R11-16 reentrant option renderer and error recovery keep the latest rows and selection', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
    const results = [];
    for (const multi of [false, true]) {
      for (const fail of [false, true]) {
        const wheel = document.body.appendChild(document.createElement('hy-wheel-picker'));
        const replace = () => wheel.setData([{ value: '3', label: '3-new' }]);
        wheel.addEventListener('option-render-error', replace, { once: true });
        wheel.optionRenderer = option => {
          if (option.value !== '1') return option.label;
          if (fail) throw Error('first template failed');
          replace();
          return 'stale';
        };
        const options = [1, 2, 3].map(value => ({ value }));
        wheel.setData(multi ? [options, [{ value: 4 }]] : options);
        results.push([wheel.values, wheel.shadowRoot.querySelector('[part=options]').textContent,
          wheel.shadowRoot.querySelectorAll('hy-wheel-picker').length]);
        wheel.remove();
      }
    }
    return results;
  });
  expect(results).toEqual(Array(4).fill([['3'], '3-new', 0]));
});

test('R11-17 external assignments replace datetime drafts and range starts on both picker surfaces', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/date-picker.js')).defineDatePickerComponents();
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    const results = [];
    for (const tag of ['hy-date-picker', 'hy-date-picker-panel']) {
      const field = document.body.appendChild(document.createElement(tag));
      field.picker = 'datetime';
      field.viewDate = '2026-12-01';
      field.open = true;
      const pick = day => field.shadowRoot.querySelector('[data-date="2026-12-' + day + '"]').click();
      const inputs = () => [...field.shadowRoot.querySelectorAll('input')].map(input => input.value);
      pick('08');
      field.value = '2026-12-16T09:30';
      const typed = inputs();
      const highlighted = field.shadowRoot.querySelector('[aria-selected=true]').dataset.date;
      field.shadowRoot.querySelector('[part=apply]').click();
      field.range = true;
      field.open = true;
      pick('08');
      field.values = ['2026-12-12T10:00', '2026-12-13T10:00'];
      pick('15');
      const range = inputs();
      field.values = field.values;
      results.push({ typed, highlighted, value: field.value, range, restored: inputs() });
      field.remove();
    }
    return results;
  });
  expect(results).toEqual(Array(2).fill({ typed: ['2026-12-16T09:30'], highlighted: '2026-12-16', value: '2026-12-16T09:30',
    range: ['2026-12-15T10:00', '2026-12-13T10:00'], restored: ['2026-12-12T10:00', '2026-12-13T10:00'] }));
  const view = await page.evaluate(() => {
    const field = document.body.appendChild(document.createElement('hy-date-picker'));
    field.picker = 'datetime';
    field.multiple = true;
    field.viewDate = '2026-12-01';
    field.open = true;
    field.shadowRoot.querySelector('[part=next-year]').click();
    field.shadowRoot.querySelector('[data-date="2027-12-16"]').click();
    field.shadowRoot.querySelector('[part=apply]').click();
    return [field.viewDate, field.multipleValues];
  });
  expect(view).toEqual(['2027-12-01', ['2027-12-16T00:00']]);
});

test('R11-18 out-of-bounds month, quarter, week and year views keep valid choices reachable', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    const results = [];
    for (const picker of ['month', 'quarter', 'week', 'year']) {
      const field = document.createElement('hy-date-picker-panel');
      field.picker = picker;
      field.min = '2024-05-01';
      field.max = '2027-04-30';
      document.body.append(field);
      for (const value of ['2010-05-01', '2040-05-01']) {
        field.viewDate = value;
        const selected = field.shadowRoot.querySelector('.day:not(:disabled)');
        if (picker !== 'year') field.shadowRoot.querySelector('[part=month-label]').click();
        results.push([!!selected, [...field.shadowRoot.querySelectorAll('.day:not(:disabled)')].map(x => x.textContent)]);
      }
      field.remove();
    }
    return results;
  });
  expect(results).toEqual(Array(8).fill([true, ['2024', '2025', '2026', '2027']]));
});

test('R11-19 tapping a wrapped OTP selects just that digit for replacement, including masked RTL', async ({ page }) => {
  await page.evaluate(async () => {
    (await import('/dist/input-otp.js')).defineInputOTPComponents();
    document.body.innerHTML = '<hy-input-otp value="123456" style="width:250px;--hy-input-otp-digit-width:44px"></hy-input-otp>';
  });
  const host = page.locator('hy-input-otp');
  const digits = host.locator('[part=digit]');
  const input = host.locator('input');
  expect((await digits.last().boundingBox()).y).toBeGreaterThan((await digits.first().boundingBox()).y);
  for (const [index, text, result] of [[1,'8','183456'], [5,'9','183459']]) {
    if (index === 5) await host.evaluate(el => { el.mask = true; el.dir = 'rtl'; });
    const box = await digits.nth(index).boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(input).toBeFocused();
    await expect.poll(() => input.evaluate(el => [el.selectionStart, el.selectionEnd])).toEqual([index, index + 1]);
    await page.keyboard.insertText(text);
    await expect(input).toHaveValue(result);
  }
});

test('R11-20/R10-33 a moved keypad target stays tracked and read-only targets allow closing only', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/number-keyboard.js')).defineNumberKeyboardComponents();
    document.body.innerHTML = '<input value="17"><section></section><hy-number-keyboard popup></hy-number-keyboard>';
    const input = document.querySelector('input');
    const pad = document.querySelector('hy-number-keyboard');
    const press = key => pad.shadowRoot.querySelector('[data-key="' + key + '"]').click();
    pad.target = input;
    const states = [];
    for (const key of ['disabled','readOnly']) {
      pad.open = true;
      input[key] = true;
      press('delete');
      pad.closeOnConfirm = false;
      press('confirm');
      states.push(pad.open);
      pad.closeOnConfirm = true;
      press('confirm');
      states.push(pad.open);
      input[key] = false;
    }
    pad.open = true;
    const shadow = document.querySelector('section').attachShadow({ mode: 'open' });
    shadow.append(input);
    await Promise.resolve();
    const moved = pad.open && pad.target === input;
    input.remove();
    await Promise.resolve();
    return { states, value: input.value, moved, closed: !pad.open && !pad.target };
  });
  expect(result).toEqual({ states: [true, false, true, false], value: '17', moved: true, closed: true });
});

test('R10-31 root loads without Intl.Segmenter or structuredClone and preserves common clusters and nested options', async ({ page }) => {
  const result = await page.evaluate(async () => {
    Intl.Segmenter = undefined;
    window.structuredClone = undefined;
    (await import('/dist/index.js')).defineHaiyueUI();
    document.body.innerHTML = '<input><hy-number-keyboard></hy-number-keyboard><hy-virtual-keyboard></hy-virtual-keyboard><hy-wheel-picker></hy-wheel-picker>';
    const pad = document.querySelector('hy-number-keyboard');
    const virtual = document.querySelector('hy-virtual-keyboard');
    const input = document.querySelector('input');
    virtual.target = input;
    const edits = [];
    for (const cluster of ['e\u0301', '👩🏽‍💻', '🇨🇳', '👨‍👩‍👧‍👦', '1️⃣']) {
      pad.value = '1' + cluster;
      pad.shadowRoot.querySelector('[data-key=delete]').click();
      input.value = '1' + cluster;
      await virtual.tap('Backspace', { holdDuration: 0 });
      edits.push([pad.value, input.value]);
    }
    const wheel = document.querySelector('hy-wheel-picker');
    const columns = [[{ value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] }]];
    wheel.columns = columns;
    columns[0][0].children[0].label = 'changed';
    wheel.columns[0][0].children[0].value = 'changed';
    return { edits, values: wheel.values, child: wheel.columns[0][0].children[0] };
  });
  expect(result).toEqual({ edits: Array(5).fill(['1','1']), values: ['a','b'], child: { value: 'b', label: 'B' } });
});
