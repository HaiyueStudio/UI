import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
  await page.route('**/input-r12.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>',
  }));
  await page.goto('/input-r12.html');
});

test('R12-03 late registration reflects date values and preserves form reset defaults', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const start = '2026-03-01T12:00';
    const end = '2026-03-02T14:00';
    const cases = [];
    for (const tag of ['hy-date-picker-panel', 'hy-date-picker']) {
      for (const [mode, key, value, empty] of [
        ['multiple', 'multipleValues', [start], []],
        ['range', 'values', [start, end], null],
        ['single', 'value', start, ''],
      ]) {
        const form = document.body.appendChild(document.createElement('form'));
        const field = form.appendChild(document.createElement(tag));
        field.setAttribute('name', 'date');
        field.setAttribute('required', '');
        // The value can arrive before the framework has supplied the mode.
        field[key] = value;
        if (mode !== 'single') field[mode] = true;
        field.picker = 'datetime';
        cases.push({ field, form, key, empty, value });
      }
    }
    (await import('/dist/date-picker.js')).defineDatePickerComponents();
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    return cases.map(({ field, form, key, empty, value }) => {
      const submits = [];
      form.onsubmit = event => { event.preventDefault(); submits.push(new FormData(form).get('date')); };
      const initial = new FormData(form).get('date');
      form.requestSubmit();
      field[key] = empty;
      form.requestSubmit();
      const missing = field.validity.valueMissing;
      field.remove();
      form.append(field);
      const remounted = field.validity.valueMissing;
      form.reset();
      form.requestSubmit();
      return { initial, missing, remounted, submits, restored: JSON.stringify(field[key]) === JSON.stringify(value) };
    });
  });
  const start = '2026-03-01T12:00';
  const values = [JSON.stringify([start]), JSON.stringify([start, '2026-03-02T14:00']), start];
  expect(result).toEqual([...values, ...values].map(initial => ({
    initial, missing: true, remounted: true, submits: [initial, initial], restored: true,
  })));
});

test('R12-10 native wheel waits for every contact on separate rows and columns, including cancellation', async ({ page, browserName }) => {
  await page.evaluate(async () => {
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
    const wheel = document.body.appendChild(document.createElement('hy-wheel-picker'));
    wheel.showToolbar = true;
    wheel.setData([[{ value: 1 }, { value: 2 }], [{ value: 3 }, { value: 4 }]]);
  });
  const wheel = page.locator('hy-wheel-picker').first();
  const results = await wheel.evaluate(el => {
    const results = [];
    let accepted = 0;
    el.addEventListener('confirm', () => accepted++);
    const options = [...el.shadowRoot.querySelectorAll('hy-wheel-picker')].flatMap(child => [...child.shadowRoot.querySelectorAll('[role=option]')]);
    const dispatch = (type, index, active) => {
      const contact = identifier => ({ identifier, target: options[identifier] });
      options[index].dispatchEvent(Object.assign(new Event(type, { bubbles: true }), {
        touches: active.map(contact), changedTouches: [contact(index)], targetTouches: active.filter(i => i === index).map(contact),
      }));
    };
    for (const second of [1, 2]) for (const first of [0, second]) for (const type of ['touchend', 'touchcancel']) {
      const remaining = first === 0 ? second : 0;
      dispatch('touchstart', 0, [0]);
      dispatch('touchstart', second, [0, second]);
      dispatch(type, first, [remaining]);
      const count = accepted;
      el.shadowRoot.querySelector('[part=confirm]').click();
      const interim = el.confirm();
      dispatch('touchend', remaining, []);
      results.push([interim, el.confirm(), accepted - count]);
    }
    return results;
  });
  expect(results).toEqual(Array(8).fill([false, true, 1]));
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const points = [];
    for (const id of [1, 2]) {
      const rect = await wheel.getByRole('option').nth(id - 1).boundingBox();
      points.push({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [points[0]] });
    expect(await wheel.evaluate(el => el.confirm())).toBe(false);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(await wheel.evaluate(el => el.confirm())).toBe(true);
  }
});

test('R12-11 confirm blocks from press until release and final movement counts only when committed', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
    const wheel = document.body.appendChild(document.createElement('hy-wheel-picker'));
    wheel.inertia = false;
    wheel.setData([1, 2, 3, 4].map(value => ({ value })));
    const view = wheel.shadowRoot.querySelector('[role=listbox]');
    const point = (type, clientY) => view.dispatchEvent(new PointerEvent(type, {
      pointerId: 8, clientY, isPrimary: true, pointerType: 'touch', composed: true, bubbles: true,
    }));
    const tests = [];
    for (const mid of [null, 158, 140]) for (const type of ['pointerup', 'pointercancel']) {
      wheel.value = '1';
      point('pointerdown', 160);
      if (mid) point('pointermove', mid);
      const held = wheel.confirm();
      point(type, 72);
      tests.push([held, wheel.confirm(), wheel.value, view.scrollTop]);
    }
    return tests;
  });
  expect(result).toEqual(Array(3).fill([[false, true, '3', 88], [false, true, '1', 0]]).flat());
  const wheel = page.locator('hy-wheel-picker');
  await wheel.getByRole('option', { name: '2' }).tap();
  await expect(wheel).toHaveJSProperty('value', '2');
  await wheel.getByRole('option', { name: '3' }).click();
  await expect(wheel).toHaveJSProperty('value', '3');
  await expect(wheel.getByRole('listbox')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(wheel).toHaveJSProperty('value', '4');
});

test('R12-12 changing bounds preserves an in-range datetime draft and clamps an excluded view', async ({ page }) => {
  const results = await page.evaluate(async () => {
    (await import('/dist/date-picker.js')).defineDatePickerComponents();
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    return ['hy-date-picker', 'hy-date-picker-panel'].map(tag => {
      const picker = document.body.appendChild(document.createElement(tag));
      picker.picker = 'datetime';
      picker.value = '2026-01-15T07:00';
      picker.open = true;
      const root = picker.shadowRoot;
      root.querySelector('[part=next-year]').click();
      root.querySelector('[data-date="2027-01-16"]').click();
      const state = () => [picker.viewDate, root.querySelector('input').value, root.querySelector('[aria-selected=true]')?.dataset.date];
      picker.min = '2025-01-01';
      const first = state();
      picker.max = '2027-01-20';
      const second = state();
      picker.max = '2028-02-20';
      const third = state();
      picker.max = '2026-03-01';
      const bounded = picker.viewDate;
      picker.remove();
      return [first, second, third, bounded];
    });
  });
  const state = ['2027-01-01', '2027-01-16T07:00', '2027-01-16'];
  expect(results).toEqual(Array(2).fill([state, state, state, '2026-03-01']));
});

test('R12-13 an open keyboard tracks a pre-bound input as soon as it joins and activates', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/number-keyboard.js')).defineNumberKeyboardComponents();
    const keyboard = document.body.appendChild(document.createElement('hy-number-keyboard'));
    keyboard.popup = true;
    const reasons = [];
    keyboard.addEventListener('open-change', event => reasons.push(event.detail.reason));
    for (const activation of ['focus', 'click']) {
      keyboard.open = true;
      const input = document.createElement('input');
      keyboard.target = input;
      document.body.append(input);
      input[activation]();
      input.remove();
      await Promise.resolve();
      if (keyboard.open || keyboard.target) throw new Error('Detached input retained after ' + activation);
    }
    return reasons;
  });
  expect(result).toEqual(['target-removed', 'target-removed']);
});

test('R12-25 a renderer changing the selection keeps ARIA and the visible option in sync', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
    const picker = document.body.appendChild(document.createElement('hy-wheel-picker'));
    picker.setData([1, 2, 3, 4].map(value => ({ value })));
    picker.optionRenderer = item => {
      if (item.value === '1') picker.value = '3';
      return item.label;
    };
    const view = picker.shadowRoot.querySelector('[role=listbox]');
    return [picker.value, view.getAttribute('aria-activedescendant'),
      [...view.querySelectorAll('[aria-selected=true]')].map(option => option.id), view.scrollTop];
  });
  expect(result).toEqual(['3', 'option-2', ['option-2'], 88]);
});

test('R12-26 disabling the date panel or its fieldset discards pending times', async ({ page }) => {
  const states = await page.evaluate(async () => {
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    document.body.innerHTML = '<form><fieldset><hy-date-picker-panel name="date" picker="datetime" multiple need-confirm></hy-date-picker-panel></fieldset></form>';
    const field = document.querySelector('hy-date-picker-panel');
    const form = document.querySelector('form');
    const root = field.shadowRoot;
    return [field, document.querySelector('fieldset')].map(target => {
      root.querySelector('input').value = '2026-03-01T12:00';
      root.querySelector('[part=apply]').click();
      const pending = !root.querySelector('[part=confirm]').disabled;
      target.disabled = true;
      const omitted = !new FormData(form).has('date');
      target.disabled = false;
      return [pending, omitted, root.querySelector('[part=confirm]').disabled, field.confirmSelection(), new FormData(form).get('date')];
    });
  });
  expect(states).toEqual(Array(2).fill([true, true, true, false, '[]']));
});

test('R12-27 final year page never wraps to 1000, including an independent right panel', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/date-picker-panel.js')).defineDatePickerPanelComponents();
    const panel = document.body.appendChild(document.createElement('hy-date-picker-panel'));
    panel.picker = 'year';
    panel.max = '9999-12-31';
    panel.viewDate = '9999-01-01';
    const root = panel.shadowRoot;
    const years = base => [...base.querySelectorAll('[part=period]')].map(button => button.textContent);
    const first = years(root);
    [...root.querySelectorAll('[part=period]')].at(-1).click();
    panel.range = panel.dualPanel = panel.unlinkPanels = true;
    panel.viewDate = '9984-01-01';
    const right = root.querySelectorAll('[part=calendar]')[1];
    const last = years(right);
    const stopped = right.querySelector('[part=end-next]').disabled;
    panel.viewDate = '9999-01-01';
    return [first, panel.value, last, stopped, years(root.querySelectorAll('[part=calendar]')[1])];
  });
  const years = ['9996', '9997', '9998', '9999'];
  expect(result).toEqual([years, '9999', years, true, years]);
});
