import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

for (const location of ['form', 'ancestor', 'shadow']) {
  test(`R7-01 ${location} capture listeners own their final FormData edits`, async ({ page }) => {
    await mount(page, '<div id="owner"></div>');
    const result = await page.evaluate(async location => {
      const owner = document.querySelector('#owner');
      const root = location === 'shadow' ? owner.attachShadow({ mode: 'open' }) : owner;
      root.innerHTML = '<hy-form><hy-form-item name="tag"><input value="client"></hy-form-item><input name="tag" value="second"><input type="file" name="file"></hy-form>';
      const form = root.querySelector('hy-form');
      form.querySelector('hy-form-item').normalizeValue = value => value.toUpperCase();
      const transfer = new DataTransfer(); transfer.items.add(new File(['body'], 'example.txt'));
      form.querySelector('[type=file]').files = transfer.files;
      let events = 0;
      let observed;
      let retained;
      (location === 'form' ? form.formElement : root).addEventListener('formdata', event => {
        if (event.target !== form.formElement) return;
        events++;
        retained = event.formData;
        observed = [...retained].map(([name, value]) => [name, typeof value === 'string' ? value : value.name]);
        retained.delete('tag'); retained.append('tag', 'server-second'); retained.append('tag', 'server-first');
      }, true);
      let sent;
      form.addEventListener('form-submit', event => { sent = event.detail.formData; });
      const succeeded = await form.submit();
      return { succeeded, events, observed, tags: sent.getAll('tag'), sameFile: sent.get('file') === retained.get('file'), retained: retained.getAll('tag') };
    }, location);
    expect(result).toEqual({ succeeded: true, events: 1, observed: [['tag', 'CLIENT'], ['tag', 'second'], ['file', 'example.txt']], tags: ['server-second', 'server-first'], sameFile: true, retained: ['server-second', 'server-first'] });
  });
}

test('R7-01 even a root listener installed before the form keeps ownership of replaced entries', async ({ page }) => {
  await mount(page, '<main></main>');
  const result = await page.evaluate(async () => {
    const listeners = new AbortController();
    window.addEventListener('formdata', event => {
      event.formData.delete('tag'); event.formData.append('tag', 'second'); event.formData.append('tag', 'first');
    }, { capture: true, signal: listeners.signal });
    const form = document.createElement('hy-form');
    form.innerHTML = '<hy-form-item name="tag"><input value="first"></hy-form-item><input name="tag" value="second">';
    document.querySelector('main').append(form);
    form.querySelector('hy-form-item').normalizeValue = value => value.toUpperCase();
    let sent;
    form.addEventListener('form-submit', event => { sent = event.detail.formData.getAll('tag'); });
    const succeeded = await form.submit();
    listeners.abort();
    return { succeeded, sent };
  });
  expect(result).toEqual({ succeeded: true, sent: ['second', 'first'] });
});

test('R7-02 archived fields retain their successful-control status at removal', async ({ page }) => {
  await mount(page, '<main></main>');
  const result = await page.evaluate(async () => {
    const results = [];
    for (const custom of [false, true]) for (const scenario of ['disabled', 'same-turn', 'whole-fieldset', 'first-legend', 'second-legend', 'enable-after-removal', 'disable-after-removal']) {
      const form = document.createElement('hy-form'); form.preserve = true;
      const tag = custom ? 'hy-input' : 'input';
      const item = `<hy-form-item><${tag} name="x" value="secret"></${tag}></hy-form-item>`;
      const legend = scenario === 'first-legend' || scenario === 'second-legend';
      form.innerHTML = `<fieldset ${['same-turn', 'disable-after-removal'].includes(scenario) ? '' : 'disabled'}>${legend ? `<legend>${scenario === 'first-legend' ? item : 'First'}</legend><legend>${scenario === 'second-legend' ? item : 'Second'}</legend>` : item}</fieldset><input name="y" value="public">`;
      document.querySelector('main').append(form);
      const fieldset = form.querySelector('fieldset');
      const field = form.querySelector('hy-form-item');
      void form.formData; // Establish preservation even when disabled on initial mount.
      if (scenario === 'same-turn') fieldset.disabled = true;
      if (scenario === 'whole-fieldset') fieldset.remove(); else field.remove();
      if (scenario === 'enable-after-removal') fieldset.disabled = false;
      if (scenario === 'disable-after-removal') fieldset.disabled = true;
      const detached = form.formData.getAll('x');
      let submitted;
      form.addEventListener('form-submit', event => { submitted = event.detail.formData.getAll('x'); });
      const succeeded = await form.submit();
      form.formElement.append(field);
      const remounted = form.formData.getAll('x');
      results.push({ custom, scenario, detached, submitted, succeeded, remounted });
      form.remove();
    }
    return results;
  });
  for (const row of result) {
    const expected = ['first-legend', 'disable-after-removal'].includes(row.scenario) ? ['secret'] : [];
    expect(row, JSON.stringify(row)).toMatchObject({ detached: expected, submitted: expected, succeeded: true, remounted: ['secret'] });
  }
});

test('R7-02 a same-turn legend reorder uses the exemption that existed at removal', async ({ page }) => {
  await mount(page, '<hy-form preserve><fieldset disabled><legend id="first">First</legend><legend id="second"><hy-form-item><input name="x" value="secret"></hy-form-item></legend></fieldset></hy-form>');
  const result = await page.locator('hy-form').evaluate(async form => {
    const item = form.querySelector('hy-form-item');
    const fieldset = form.querySelector('fieldset');
    const second = form.querySelector('#second');
    fieldset.prepend(second); // The field becomes successful in the first legend.
    item.remove();
    fieldset.append(second); // Later mutations must not change archived eligibility.
    await new Promise(resolve => setTimeout(resolve, 0));
    return form.formData.getAll('x');
  });
  expect(result).toEqual(['secret']);
});

for (const invalidation of ['edit', 'dependency', 'rules', 'replacement', 'disconnect', 'normalizer', 'new-run']) {
  test(`R7-03 silent validation settles on ${invalidation} without publishing feedback`, async ({ page }) => {
    await mount(page, '<hy-form><hy-form-item name="x" dependencies="y" validate-trigger="submit"><input value="source"></hy-form-item><input name="y" value="dependency"></hy-form>');
    const result = await page.locator('hy-form').evaluate(async (form, invalidation) => {
      const item = form.querySelector('hy-form-item');
      const signals = [];
      item.rules = [{ validator: (_value, signal) => { signals.push(signal); return new Promise(() => {}); } }];
      item.error = 'Existing feedback';
      const state = () => [item.touched, item.status, item.error];
      const before = state();
      const pending = form.validateFields(['x'], { validateOnly: true });
      const during = state();
      let next;
      if (invalidation === 'edit' || invalidation === 'dependency') {
        const input = form.querySelector(invalidation === 'edit' ? 'hy-form-item input' : '[name=y]');
        input.value = 'edited'; input.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (invalidation === 'rules') item.rules = [];
      else if (invalidation === 'replacement') item.querySelector('input').replaceWith(document.createElement('input'));
      else if (invalidation === 'disconnect') form.remove();
      else if (invalidation === 'normalizer') item.normalizeValue = value => value;
      else next = form.validateFields(['x'], { validateOnly: true });
      const settled = await Promise.race([pending, new Promise(resolve => setTimeout(() => resolve('timeout'), 300))]);
      const aborted = signals[0].aborted;
      const after = state();
      if (next) { form.remove(); await next; }
      form.remove();
      return { before, during, after, settled, aborted };
    }, invalidation);
    expect(result.during).toEqual(result.before);
    expect(result.settled).toBe(false);
    expect(result.aborted).toBe(true);
    if (['replacement', 'disconnect', 'normalizer', 'new-run'].includes(invalidation)) expect(result.after).toEqual(result.before);
  });
}
