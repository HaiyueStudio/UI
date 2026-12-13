import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.route('**/mobile-feedback.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><input inputmode="none" maxlength="4" value="0012"><button>outside</button><hy-number-keyboard popup decimal></hy-number-keyboard>',
  }));
  await page.goto('/mobile-feedback.html');
  await page.evaluate(async () => {
    document.querySelector('hy-number-keyboard').target = document.querySelector('input');
    (await import('/dist/number-keyboard.js')).defineNumberKeyboardComponents();
    (await import('/dist/notice-bar.js')).defineNoticeBarComponents();
    (await import('/dist/action-sheet.js')).defineActionSheetComponents();
  });
});

test('keypad edits selected text, honors native veto, retains focus and closes on Escape and outside tap', async ({ page }) => {
  const pad = page.locator('hy-number-keyboard');
  const input = page.locator('input');
  const key = value => pad.locator('[data-key="' + value + '"]');
  await expect(pad).toBeHidden();
  await input.tap();
  await expect(pad).toBeVisible();
  await input.evaluate(target => target.setSelectionRange(1, 3));
  await key('7').tap();
  await expect(input).toHaveValue('072');
  await expect(input).toBeFocused();
  await input.evaluate(target => target.addEventListener('beforeinput', e => e.preventDefault(), { once: true }));
  await key('.').tap();
  await expect(input).toHaveValue('072');
  await key('.').tap();
  await key('9').tap();
  await expect(input).toHaveValue('07.2');
  await key('delete').tap();
  await expect(input).toHaveValue('072');
  await key('confirm').focus();
  await page.keyboard.press('Enter');
  await expect(pad).toBeHidden();
  await expect(input).toBeFocused();
  await input.tap();
  await expect(pad).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pad).toBeHidden();
  await input.tap();
  await pad.evaluate(el => { el.closeOnOutside = false; el.closeOnConfirm = false; });
  await key('confirm').tap();
  await page.getByText('outside').tap();
  await expect(pad).toBeVisible();
  await pad.evaluate(el => { el.closeOnOutside = true; });
  await page.getByText('outside').tap();
  await expect(pad).toBeHidden();
});

test('keypad does not mutate a stale input when handlers detach, replace or disable it', async ({ page }) => {
  const result = await page.evaluate(() => {
    const pad = document.querySelector('hy-number-keyboard');
    const input = document.querySelector('input');
    const next = document.body.appendChild(document.createElement('textarea'));
    const press = () => pad.shadowRoot.querySelector('[data-key="delete"]').click();
    input.focus();
    input.setSelectionRange(1, 3);
    input.addEventListener('beforeinput', () => { pad.target = next; }, { once: true });
    press();
    next.value = '1👩‍💻';
    next.readOnly = true;
    press();
    const retained = next.value;
    next.readOnly = false;
    press();
    pad.remove();
    input.focus();
    press();
    return [input.value, retained, next.value];
  });
  expect(result).toEqual(['0012', '1👩‍💻', '1']);
});

test('keypad honors a changed caret, grapheme boundaries and tighter limits after beforeinput', async ({ page }) => {
  const result = await page.evaluate(() => {
    const pad = document.querySelector('hy-number-keyboard');
    const input = pad.target;
    const press = key => pad.shadowRoot.querySelector('[data-key="' + key + '"]').click();
    input.focus();
    input.setSelectionRange(1, 3);
    input.addEventListener('beforeinput', () => input.setSelectionRange(0, 0), { once: true });
    press('delete');
    const stale = input.value;
    input.value = '8';
    input.addEventListener('beforeinput', () => { input.maxLength = 1; }, { once: true });
    press('7');
    const limit = input.value;
    input.value = '1👩‍💻2';
    input.setSelectionRange(2, 2);
    press('delete');
    return [stale, limit, input.value];
  });
  expect(result).toEqual(['0012', '8', '12']);
});

test('notice releases projected content when scrolling is disabled before mounting', async ({ page }) => {
  await page.evaluate(() => {
    const bar = document.createElement('hy-notice-bar');
    bar.innerHTML = '<strong slot="message-0">First</strong>';
    bar.scrollable = true;
    bar.messages = ['A'];
    bar.scrollable = false;
    document.body.append(bar);
  });
  await expect(page.locator('strong')).toBeVisible();
});

test('notice transitions switch slots and release all projected messages when motion is reduced', async ({ page }) => {
  await page.evaluate(() => {
    const bar = document.createElement('hy-notice-bar');
    bar.innerHTML = '<strong slot="message-0">First</strong><em slot="message-1">Second</em>';
    bar.messages = ['A', 'B'];
    bar.transition = 'fade';
    bar.scrollable = true;
    bar.paused = true;
    document.body.append(bar);
  });
  const bar = page.locator('hy-notice-bar');
  const ticker = bar.locator('[part="ticker"]');
  await expect(ticker).toHaveCSS('animation-name', 'hy-notice-fade');
  await expect(bar.locator('strong')).toBeVisible();
  await expect(bar.locator('em')).toBeHidden();
  await ticker.dispatchEvent('animationiteration');
  await expect(bar.locator('em')).toBeVisible();
  await bar.evaluate(el => { el.transition = 'none'; });
  await expect(ticker).toHaveCSS('animation-name', 'hy-notice-step');
  await expect(bar.locator('strong')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(ticker).toHaveCSS('animation-name', 'none');
  await expect(bar.locator('strong')).toBeVisible();
  await expect(bar.locator('em')).toBeVisible();
  await bar.evaluate(el => { el.messages = []; el.setAttribute('message', 'Fallback'); });
  await expect(bar.getByText('Fallback')).toBeVisible();
  await expect(bar.locator('strong')).toBeHidden();
});

test('action icons retain names and a history event cancels only the top sheet, respecting veto and control', async ({ page }) => {
  await page.evaluate(() => {
    for (const id of ['one', 'two']) {
      const sheet = document.createElement('hy-action-sheet');
      sheet.id = id;
      sheet.closeOnPopstate = true;
      sheet.actions = [{ label: 'Select', value: 'pick' }];
      sheet.innerHTML = '<span slot="icon-pick">★</span>';
      document.body.append(sheet);
      sheet.showModal();
    }
  });
  const top = page.locator('#two');
  await expect(top.getByRole('button', { name: 'Select', exact: true })).toBeVisible();
  await expect(top.locator('[slot="icon-pick"]')).toBeVisible();
  const result = await top.evaluate(sheet => {
    const back = () => window.dispatchEvent(new PopStateEvent('popstate'));
    const reasons = [];
    sheet.addEventListener('modal-cancel', event => reasons.push(event.detail.reason));
    sheet.addEventListener('modal-cancel', event => event.preventDefault(), { once: true });
    back();
    const vetoed = sheet.open;
    sheet.controlled = true;
    back();
    const controlled = sheet.open;
    sheet.controlled = false;
    back();
    const parent = document.querySelector('#one');
    const retained = parent.open;
    sheet.showModal();
    sheet.remove();
    back();
    return [vetoed, controlled, retained, parent.open, reasons];
  });
  expect(result).toEqual([true, true, true, false, ['popstate', 'popstate', 'popstate']]);
});

test('replacing the selected action with a loading row keeps the active dialog focused', async ({ page }) => {
  const result = await page.evaluate(() => {
    const sheet = document.body.appendChild(document.createElement('hy-action-sheet'));
    sheet.setAttribute('hide-cancel', '');
    sheet.closable = false;
    sheet.actions = [{ label: 'Pay', value: 'pay' }];
    sheet.showModal();
    const button = sheet.shadowRoot.querySelector('[part="action"]');
    button.focus();
    sheet.addEventListener('action-select', () => {
      sheet.actions = [{ label: 'Pay', value: 'pay', loading: true }];
    });
    button.click();
    return [sheet.open, sheet.shadowRoot.activeElement?.localName];
  });
  expect(result).toEqual([true, 'dialog']);
});

test('browser history dismisses an opted-in action sheet without pushing a new entry', async ({ page }) => {
  const len = await page.evaluate(() => {
    history.pushState(null, '', '#details');
    const sheet = document.body.appendChild(document.createElement('hy-action-sheet'));
    sheet.closeOnPopstate = true;
    sheet.showModal();
    return history.length;
  });
  await page.evaluate(() => history.back());
  await expect(page.locator('hy-action-sheet')).toHaveJSProperty('open', false);
  await expect(page).toHaveURL(/mobile-feedback\.html$/);
  expect(await page.evaluate(() => history.length)).toBe(len);
});

test('unmounting an input closes its shared keypad without touching a replacement field', async ({ page }) => {
  const pad = page.locator('hy-number-keyboard');
  await page.locator('input').focus();
  await expect(pad).toBeVisible();
  await page.locator('input').evaluate(input => input.replaceWith(input.cloneNode()));
  await expect(pad).toBeHidden();
  await expect(pad).toHaveJSProperty('target', null);
  await expect(page.locator('input')).toHaveValue('0012');
});

test('history does not dismiss a sheet underneath a different modal', async ({ page }) => {
  expect(await page.evaluate(async () => {
    (await import('/dist/modal.js')).defineModalComponents();
    const sheet = document.body.appendChild(document.createElement('hy-action-sheet'));
    const modal = document.body.appendChild(document.createElement('hy-modal'));
    sheet.closeOnPopstate = true;
    sheet.showModal();
    modal.showModal();
    window.dispatchEvent(new PopStateEvent('popstate'));
    const covered = sheet.open && modal.open;
    modal.close();
    window.dispatchEvent(new PopStateEvent('popstate'));
    return [covered, sheet.open];
  })).toEqual([true, false]);
});
