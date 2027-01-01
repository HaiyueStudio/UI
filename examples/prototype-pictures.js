import { fontSource } from './prototype-design.js';
import { renderPrototypePage, disposePrototypePage } from './prototype-page.js';
import { createPrototypeDataSession } from './prototype-data.js';
import { createPrototypeZip } from './prototype-zip.js';

const encode = (text) => new TextEncoder().encode(text);
export function makePdf(sheets) {
  const parts = [],
    offsets = [0];
  let size = 0;
  function write(value) {
    const bytes = typeof value === 'string' ? encode(value) : value;
    parts.push(bytes);
    size += bytes.length;
  }
  function object(id, ...body) {
    offsets[id] = size;
    write(id + ' 0 obj\n');
    body.forEach(write);
    write('\nendobj\n');
  }
  write('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    '<< /Type /Pages /Count ' +
      sheets.length +
      ' /Kids [' +
      sheets.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') +
      '] >>',
  );
  sheets.forEach(({ width, height, bytes }, i) => {
    const id = 3 + i * 3;
    const w = width * 0.75,
      h = height * 0.75;
    object(
      id,
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        w +
        ' ' +
        h +
        '] /Resources << /XObject << /PageImage ' +
        (id + 1) +
        ' 0 R >> >> /Contents ' +
        (id + 2) +
        ' 0 R >>',
    );
    object(
      id + 1,
      '<< /Type /XObject /Subtype /Image /Width ' +
        width +
        ' /Height ' +
        height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        bytes.length +
        ' >>\nstream\n',
      bytes,
      '\nendstream',
    );
    const paint = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /PageImage Do Q\n';
    object(id + 2, '<< /Length ' + paint.length + ' >>\nstream\n' + paint + 'endstream');
  });
  const start = size;
  write('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) write(String(offset).padStart(10, '0') + ' 00000 n \n');
  write('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}

const properties =
  'display position z-index box-sizing overflow-x overflow-y width height min-width max-width min-height max-height top right bottom left flex flex-direction flex-wrap justify-content align-items align-content align-self gap grid-template-columns grid-template-rows grid-column grid-row order padding margin background-color background-image background-size background-repeat background-position border-top border-right border-bottom border-left border-radius border-spacing border-collapse box-shadow opacity color font-family font-size font-style font-weight line-height text-align text-decoration text-overflow white-space overflow-wrap letter-spacing word-break vertical-align transform transform-origin rotate translate scale object-fit object-position visibility fill stroke stroke-width clip-path list-style'.split(
    ' ',
  );
// Flatten shadow trees and slots into inert, styled XHTML. Do not serialize
// handlers, hrefs, script nodes, or any external resource references.
function flatten(node) {
  if (node.nodeType === 3) return document.createTextNode(node.textContent);
  if (node.nodeType !== 1 || node.matches('script,style,link,iframe,object,embed,template')) return;
  const css = getComputedStyle(node);
  if (css.display === 'none') return;
  const slot = node instanceof HTMLSlotElement;
  const svg = node instanceof SVGElement;
  let target;
  if (svg) {
    target = document.createElementNS(node.namespaceURI, node.localName);
    for (const attr of node.attributes)
      if (
        /^(viewBox|preserveAspectRatio|vector-effect|d|x|y|x1|x2|y1|y2|cx|cy|rx|ry|r|points|fill-rule|stroke-linecap|stroke-linejoin|transform|xmlns|width|height)$/.test(
          attr.name,
        )
      )
        target.setAttribute(attr.name, attr.value);
  } else if (node instanceof HTMLCanvasElement || node instanceof HTMLImageElement) {
    target = new Image();
    const src = node instanceof HTMLCanvasElement ? node.toDataURL() : node.currentSrc || node.src;
    if (src.startsWith('data:image/')) target.src = src;
  } else
    target = document.createElement(
      slot
        ? 'span'
        : node.localName.includes('-') || node.matches('a,form,textarea,select,input,button')
          ? 'div'
          : node.localName,
    );
  for (const property of properties) {
    const value = css.getPropertyValue(property);
    if (value && !/url\((?!["']?data:image\/)/i.test(value)) target.style.setProperty(property, value);
  }
  if (css.position === 'static') {
    target.style.removeProperty('inset');
  }
  if (slot) target.style.display = 'contents';
  if (node.matches('input,textarea,select'))
    target.textContent =
      node.type === 'password' ? '••••' : (node.selectedOptions?.[0]?.textContent ?? (node.value || node.placeholder));
  else {
    const assigned = slot ? node.assignedNodes({ flatten: true }) : [];
    for (const child of assigned.length ? assigned : (node.shadowRoot ?? node).childNodes) {
      const clone = flatten(child);
      if (clone) target.append(clone);
    }
  }
  return target;
}
async function picture(project, page, format) {
  const { width, height } = page;
  if (width * height > 16000000 || height > 16384)
    throw new RangeError('画板过大，请将高度降到 16384 像素以内且面积不超过 1600 万像素');
  const board = document.createElement('div');
  const stage = document.createElement('div');
  stage.inert = true;
  Object.assign(stage.style, {
    position: 'fixed',
    top: '0',
    left: '-50000px',
    width: width + 'px',
    pointerEvents: 'none',
  });
  document.body.append(stage);
  stage.append(board);
  const session = createPrototypeDataSession(project.data, { simulate: false });
  try {
    renderPrototypePage(board, { ...page, images: project.images }, undefined, {
      snapshot: true,
      workspace: project,
      session,
    });
    board.style.width = width + 'px';
    board.style.height = height + 'px';
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await document.fonts.ready;
    const clone = flatten(board);
    clone.style.margin = '0';
    const fonts = new Set();
    for (const el of board.querySelectorAll('.prototype-textbox')) {
      const name = el.style.fontFamily;
      if (!/^hy-design-font-\d+$/.test(name)) continue;
      const url = fontSource(name);
      if (url) fonts.add('@font-face{font-family:' + name + ';src:url(' + url + ')}');
    }
    const xml =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 ' +
      width +
      ' ' +
      height +
      '"><style>' +
      [...fonts].join('') +
      '</style><foreignObject width="100%" height="100%">' +
      new XMLSerializer().serializeToString(clone) +
      '</foreignObject></svg>';
    if (format === 'svg') return encode(xml);
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(image, 0, 0);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, format === 'pdf' ? 'image/jpeg' : 'image/png', 0.94),
    );
    if (!blob) throw new RangeError('无法编码图片，请缩小画板');
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    session.dispose();
    disposePrototypePage(board);
    stage.remove();
  }
}
export async function exportPictures(project, format) {
  const files = new Map(),
    sheets = [];
  let total = 0;
  for (const [index, page] of project.pages.entries()) {
    const bytes = await picture(project, page, format);
    total += bytes.length;
    if (total > 150000000) throw new RangeError('图片总大小超过 150 MB，请分批导出');
    sheets.push({ width: page.width, height: page.height, bytes });
    files.set('board-' + (index + 1) + '-' + page.id + '.' + format, bytes);
  }
  if (format === 'pdf') return [makePdf(sheets), 'pdf'];
  if (files.size > 1) return [createPrototypeZip(files), 'zip'];
  return [new Blob([sheets[0].bytes], { type: format === 'svg' ? 'image/svg+xml' : 'image/png' }), format];
}
