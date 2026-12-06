export async function mount(page, html) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async markup => {
    (await import('/dist/index.js')).defineHaiyueUI();
    document.body.innerHTML = markup;
  }, html);
}
