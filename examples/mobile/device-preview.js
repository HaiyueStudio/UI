import { demos } from './catalog.js';
import { renderSamples } from './render-samples.js';
import { previewURL, qrCapacity } from './preview-state.js';
import { field } from './settings.js';

export function initializeDevicePreview(gallery, themes) {
  const size = gallery.querySelector('#device-size');
  const rotate = gallery.querySelector('#device-rotate');
  const dimensions = gallery.querySelector('#device-dimensions');
  const fit = gallery.querySelector('#device-fit');
  const shell = gallery.querySelector('#device-shell');
  const frame = gallery.querySelector('#device-preview');
  const share = gallery.querySelector('#device-qr');
  const code = share.querySelector('hy-qr-code');
  let qrExtent = 0;
  code.addEventListener('qr-render', event => { qrExtent = event.detail.moduleCount + code.margin * 2; });
  const link = share.querySelector('a');
  const status = share.querySelector('small');
  const edits = new Map();
  const selections = new Map();
  let shareRevision = 0;
  let sample;
  const stage = shell.closest('.device-stage');
  const bezel = 18;
  let landscape = false;
  const fields = gallery.querySelector('#device-fields');
  let selected;
  let renderedDocument;
  let themeTokens = [];

  async function updateShare() {
    const revision = ++shareRevision;
    if (!share.open || !selected) return;
    const demo = demos.get(selected);
    const values = [...edits].filter(([index, value]) => !selections.has(index) && value !== undefined);
    const excluded = [...edits.values()].includes(undefined);
    // A user can also change the selection inside the example. Apply it after replacing its data.
    for (const [index, initial] of selections) {
      const field = demo.fields[index];
      const current = field.read(sample);
      // A replacement data set can have a different first item even when the user
      // returns to the original selection. Capture it after the data on replay.
      if (current !== initial || edits.has(index) || (field.snapshot && edits.size)) {
        values.push([index, field.snapshot?.(sample) ?? current]);
      }
    }
    code.hidden = true;
    link.removeAttribute('href');
    status.textContent = '正在生成二维码…';
    share.querySelector('.device-qr-card > span').hidden = !/^(?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1?\])$/i.test(location.hostname);
    try {
      const theme = themes.previewTheme();
      const href = await previewURL(frame.src, selected, values, theme);
      if (revision !== shareRevision) return;
      const compressed = href.includes('#z1.');
      const portable = compressed ? await previewURL(frame.src, selected, values, theme, false) : href;
      if (revision !== shareRevision) return;
      link.href = portable;
      link.textContent = compressed ? '打开未压缩链接' : '打开' + demo.label + '示例';
      if (href.length > qrCapacity) {
        status.textContent = '配置超出二维码容量，请复制下方链接或精简参数。';
        return;
      }
      code.value = href;
      // Keep dense codes aligned to whole CSS pixels where the viewport permits.
      const size = href.length > 500 ? Math.max(352, qrExtent * 3) : href.length > 170 ? 256 : 184;
      share.style.setProperty('--hy-popover-width', (size + 34) + 'px');
      code.size = size;
      code.hidden = false;
      status.textContent = [excluded ? '已排除密码值' : values.length ? '已包含当前参数' : '',
        compressed ? '不支持解压的手机请复制下方链接' : ''].filter(Boolean).join('，');
    } catch {
      if (revision === shareRevision) status.textContent = '无法生成预览链接，请精简参数后重试。';
    }
  }
  share.addEventListener('open-change', updateShare);
  share.querySelector('button').addEventListener('click', () => share.show());
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && share.open) share.hide();
  });

  function fitDevice() {
    if (!stage.clientWidth) return;
    const [portraitWidth, portraitHeight] = size.value.split('x').map(Number);
    const [width, height] = landscape ? [portraitHeight, portraitWidth] : [portraitWidth, portraitHeight];
    const outerWidth = width + bezel;
    const outerHeight = height + bezel;
    const style = getComputedStyle(stage);
    const availableWidth = Math.max(1, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const availableHeight = Math.max(1, stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    const scale = Math.min(1, availableWidth / outerWidth, availableHeight / outerHeight);
    fit.style.setProperty('--preview-width', `${outerWidth * scale}px`);
    fit.style.setProperty('--preview-height', `${outerHeight * scale}px`);
    shell.style.setProperty('--device-width', `${outerWidth}px`);
    shell.style.setProperty('--device-height', `${outerHeight}px`);
    shell.style.setProperty('--device-scale', String(scale));
    shell.toggleAttribute('data-tablet', portraitWidth >= 744);
    frame.width = String(width);
    frame.height = String(height);
    dimensions.textContent = `${width} × ${height} CSS px`;
  }

  size.addEventListener('change', fitDevice);
  rotate.addEventListener('click', () => {
    landscape = !landscape;
    rotate.setAttribute('aria-pressed', String(landscape));
    fitDevice();
  });
  const resize = new ResizeObserver(fitDevice);
  resize.observe(stage);

  function syncTheme() {
    const root = renderedDocument?.documentElement;
    if (!root) return;
    const { theme, tokens = {} } = themes.previewTheme();
    root.dataset.hyTheme = theme;
    for (const name of themeTokens) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, value);
    themeTokens = Object.keys(tokens);
  }

  function render(resetFirst = false) {
    const doc = frame.contentDocument;
    const demo = demos.get(selected);
    if (!demo || !doc?.defaultView.customElements.get('hy-button')) return;
    renderedDocument = doc;
    syncTheme();
    edits.clear();
    selections.clear();
    sample = renderSamples(doc.querySelector('main'), selected, demo, { resetFirst });
    demo.fields.forEach((config, index) => {
      if (config.selection) selections.set(index, config.read(sample));
    });
    if (selections.size) sample.addEventListener('demo-sync', updateShare);
    fields.replaceChildren(...demo.fields.map((config, index) => field(sample, config, value => {
      // Replay the last successful edit per field in order (e.g. options before selection).
      edits.delete(index);
      edits.set(index, value);
      // Only a safe fallback may replace a suppressed field when it becomes shareable again.
      demo.fields.forEach((field, key) => {
        if (!field.share) return;
        if (!field.share(sample)) edits.set(key, undefined);
        else if (edits.has(key) && edits.get(key) === undefined) edits.set(key, field.fallback);
      });
      updateShare();
    })));
    fields.closest('aside').scrollTop = 0;
    updateShare();
  }

  document.documentElement.addEventListener('gallery-theme-change', () => {
    syncTheme();
    updateShare();
  });
  gallery.querySelector('#device-reset').addEventListener('click', () => render(true));
  frame.addEventListener('load', () => {
    if (frame.contentDocument !== renderedDocument) render();
  });

  return {
    show(key) {
      if (key === selected) return;
      selected = key;
      render();
    },
    reveal() { stage.scrollIntoView({ block: 'nearest' }); },
  };
}
