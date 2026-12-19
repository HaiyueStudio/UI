import { deliveryDocument, inspectDelivery } from './prototype-delivery.js';
import { pageLabel, startPrototypePage } from './prototype-presentation.js';

export function initializeDeliveryControls(root, { active, verify, deliver }) {
  const find = id => root.querySelector('#prototype-delivery-' + id);
  const dialog = find('dialog');
  const form = find('form');
  const format = find('format');
  const start = find('start');
  const all = find('all');
  const list = find('pages');
  const schema = find('schema');
  const dataOptions = find('data');
  const check = find('check');
  const download = find('download');
  const close = find('close');
  const result = find('result');
  const issues = find('issues');
  let busy = false;
  let inspection;

  const checkboxes = () => [...list.querySelectorAll('input')];
  function report(messages, checked = false) {
    issues.replaceChildren(...messages.map(message => {
      const item = document.createElement('li');
      item.textContent = message;
      return item;
    }));
    if (!inspection) {
      result.textContent = '请至少选择一个普通页面';
      return;
    }
    const { document: snapshot, summary } = inspection;
    const assetCheck = checked ? '素材检查完成' : summary.images.size || summary.artwork ? '可检查图片可用性' : '无需检查图片';
    const recordCount = Object.values(snapshot.data?.sources ?? {}).reduce((n, source) => n + source.rows.length, 0);
    const dataSummary = snapshot.data ? ' · ' + (schema.checked ? '仅数据结构' : recordCount + ' 条数据源记录') : '';
    result.textContent = snapshot.pages.length + ' 个画布 · ' + messages.length + ' 项提示 · ' + assetCheck + dataSummary;
  }

  const picture=()=>['png','svg','pdf'].includes(format.value);
  schema.addEventListener('change', () => sync());
  format.addEventListener('change',()=>sync());
  function sync(preferred = Number(start.value)) {
    const scoped = checkboxes().filter(input => input.checked);
    all.checked = scoped.length === checkboxes().length;
    all.indeterminate = scoped.length > 0 && !all.checked;
    const pageIds = new Set(scoped.map(input => Number(input.value)));
    const workspace = active();
    const entries = workspace.pages.filter(page => !page.overlay && pageIds.has(page.id));
    const entry = entries.find(page => page.id === preferred) ?? entries.find(page => page === startPrototypePage(workspace)) ?? entries[0];
    start.replaceChildren(...entries.map(page => new Option(page.title, page.id)));
    if (entry) start.value = String(entry.id);
    start.disabled = picture() || !entry;
    const canExport=entry||picture()&&pageIds.size;
    check.disabled = download.disabled = !canExport;
    dataOptions.hidden = !workspace.data;
    const document = canExport && deliveryDocument(workspace, {
      pageIds, startId: entry?.id, picture: picture(), schemaOnly: schema.checked,
    });
    inspection = document && { document, summary: inspectDelivery(document) };
    report(inspection?.summary.issues ?? []);
  }

  function setBusy(value) {
    busy = value;
    for (const input of [format, schema, all, start, ...checkboxes(), close, check, download]) input.disabled = value;
    if (!value) {start.disabled=picture()||!inspection; check.disabled = download.disabled = !inspection;}
    form.setAttribute('aria-busy', String(value));
  }

  find('settings').addEventListener('click', () => {
    const workspace = active();
    if (!workspace.data) schema.checked = false;
    list.replaceChildren(...workspace.pages.map(page => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = true;
      input.value = String(page.id);
      label.append(input, pageLabel(page));
      return label;
    }));
    sync(startPrototypePage(workspace).id);
    dialog.showModal();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  all.addEventListener('change', () => {
    for (const input of checkboxes()) input.checked = all.checked;
    sync();
  });
  list.addEventListener('change', () => sync());
  start.addEventListener('change', () => sync());
  check.addEventListener('click', () => run(false));
  form.addEventListener('submit', event => { event.preventDefault(); void run(true); });

  async function run(exporting) {
    if (busy || !inspection) return;
    setBusy(true);
    const { document, summary } = inspection;
    const mode = format.value;
    result.textContent = '正在检查交付内容…';
    try {
      const verified = await verify(document, summary);
      report(verified.issues, true);
      if (exporting && verified.ready) {
        await deliver(document, mode, verified.issues.length);
        result.textContent += ' · 已下载';
      }
    } catch (error) {
      const message = error instanceof RangeError ? error.message : '生成文件失败，请重试';
      report([...summary.issues, message], true);
    } finally {
      setBusy(false);
    }
  }
}
