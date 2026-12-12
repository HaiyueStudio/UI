export function initializeDevicePreview(gallery, themes) {
  const size = gallery.querySelector('#device-size');
  const rotate = gallery.querySelector('#device-rotate');
  const dimensions = gallery.querySelector('#device-dimensions');
  const fit = gallery.querySelector('#device-fit');
  const shell = gallery.querySelector('#device-shell');
  const frame = gallery.querySelector('#device-preview');
  const stage = shell.closest('.device-stage');
  const viewport = gallery.closest('#gallery-shell');
  const bezel = 18;
  let landscape = false;
  let ready = false;
  let pendingDemo;

  function fitDevice() {
    if (!stage.clientWidth) return;
    const [portraitWidth, portraitHeight] = size.value.split('x').map(Number);
    const [width, height] = landscape ? [portraitHeight, portraitWidth] : [portraitWidth, portraitHeight];
    const outerWidth = width + bezel;
    const outerHeight = height + bezel;
    const style = getComputedStyle(stage);
    const availableWidth = Math.max(1, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const offset = stage.getBoundingClientRect().top - gallery.getBoundingClientRect().top;
    const availableHeight = Math.max(420, viewport.clientHeight - offset - 32);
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

  function send(type, value) {
    frame.contentWindow?.postMessage({ source: 'haiyue-mobile-gallery', type, value }, location.origin);
  }

  function syncTheme() {
    if (ready) send('theme', themes.previewTheme());
  }

  size.addEventListener('change', fitDevice);
  rotate.addEventListener('click', () => {
    landscape = !landscape;
    rotate.setAttribute('aria-pressed', String(landscape));
    fitDevice();
  });
  const resize = new ResizeObserver(fitDevice);
  resize.observe(stage);
  resize.observe(viewport);

  document.documentElement.addEventListener('gallery-theme-change', syncTheme);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.source !== 'haiyue-mobile-workbench') return;
    if (event.data.type === 'theme') themes.chooseSkin(event.data.value === true ? 'dark' : 'light');
    if (event.data.type === 'ready') {
      ready = true;
      syncTheme();
      if (pendingDemo) send('demo', pendingDemo);
      pendingDemo = undefined;
    }
  });
  frame.addEventListener('load', () => send('request-ready'));
  send('request-ready');

  return {
    show(demo) {
      if (ready) send('demo', demo);
      else pendingDemo = demo;
    },
    reveal() { stage.scrollIntoView({ block: 'nearest' }); },
  };
}
