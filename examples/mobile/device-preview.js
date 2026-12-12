const byId = id => document.getElementById(id);
const size = byId('device-size');
const rotate = byId('device-rotate');
const dimensions = byId('device-dimensions');
const fit = byId('device-fit');
const shell = byId('device-shell');
const frame = byId('device-preview');
const stage = shell.closest('.device-stage');
const theme = byId('theme');
const bezel = 18;
let landscape = false;
let ready = false;
let pendingDemo;

function fitDevice() {
  const [portraitWidth, portraitHeight] = size.value.split('x').map(Number);
  const [width, height] = landscape ? [portraitHeight, portraitWidth] : [portraitWidth, portraitHeight];
  const outerWidth = width + bezel;
  const outerHeight = height + bezel;
  const availableWidth = Math.max(1, stage.clientWidth - 16);
  const galleryTop = stage.parentElement.getBoundingClientRect().top + window.scrollY;
  const availableHeight = Math.max(420, window.innerHeight - galleryTop - 32);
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

function applyTheme(dark) {
  document.documentElement.dataset.hyTheme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  theme.setAttribute('aria-label', dark ? '切换浅色主题' : '切换深色主题');
}

size.addEventListener('change', fitDevice);
rotate.addEventListener('click', () => {
  landscape = !landscape;
  rotate.setAttribute('aria-pressed', String(landscape));
  fitDevice();
});
new ResizeObserver(fitDevice).observe(stage);
window.addEventListener('resize', fitDevice);
fitDevice();

theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.hyTheme !== 'dark';
  applyTheme(dark);
  if (ready) send('theme', dark);
});

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.source !== 'haiyue-mobile-workbench') return;
  if (event.data.type === 'theme') applyTheme(event.data.value === true);
  if (event.data.type === 'ready') {
    ready = true;
    send('theme', document.documentElement.dataset.hyTheme === 'dark');
    if (pendingDemo) send('demo', pendingDemo);
    pendingDemo = undefined;
  }
});
for (const button of document.querySelectorAll('[data-demo]')) {
  button.addEventListener('click', () => {
    if (ready) send('demo', button.dataset.demo);
    else pendingDemo = button.dataset.demo;
    if (window.innerWidth <= 720) stage.scrollIntoView({ block: 'nearest' });
  });
}
frame.addEventListener('load', () => send('request-ready'));
send('request-ready');
