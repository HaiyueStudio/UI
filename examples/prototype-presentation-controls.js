import { libraryFields } from './prototype-library.js';
import { tokenEditor } from './prototype-tokens.js';
import { reusableSource, startPrototypePage, themeFields } from './prototype-presentation.js';

export function initializePrototypePresentation(root, { state, board, update, changePage, locate, insert, report, download, allocateReference }) {
  const find = id => root.querySelector('#prototype-' + id);
  const editTheme = find('edit-theme');
  const editLibrary = find('edit-library');
  const pageKind = find('page-kind');
  const setStart = find('set-start');
  const themeDialog = find('theme-dialog');
  const tokens=tokenEditor(find('tokens'),download);
  const libraryDialog = find('library-dialog');
  const name = find('library-name');
  const list = find('library-list');
  const save = find('library-save');
  const go = find('library-source');
  const add = find('library-insert');
  const remove = find('library-remove');
  const selectedEntry = () => state().workspace.library?.find(entry => entry.id === Number(list.value));

  editTheme.addEventListener('click', () => {
    const { workspace, isEditing } = state();
    if (!isEditing) return;
    const computed = getComputedStyle(board);
    find('theme-fields').replaceChildren(...themeFields.map(([key, title, [token], min, max]) => {
      const label = document.createElement('label');
      label.textContent = title;
      const field = document.createElement('input');
      field.name = key;
      if (min === undefined) {
        field.pattern = '#[A-Fa-f0-9]{6}';
        field.maxLength = 7;
        field.placeholder = '#RRGGBB';
        if (globalThis.CSS?.supports('color', computed.getPropertyValue(token).trim())) {
          field.style.setProperty('--prototype-theme-swatch', computed.getPropertyValue(token).trim());
        }
      } else {
        field.type = 'number';
        field.min = min;
        field.max = max;
        field.placeholder = String(parseFloat(computed.getPropertyValue(token)) || 0);
      }
      field.value = workspace.theme?.[key] ?? '';
      label.append(field);
      return label;
    }));
    tokens.open(workspace.theme?.tokens);
    themeDialog.showModal();
  });
  find('theme-form').addEventListener('submit', event => {
    event.preventDefault();
    const theme = {};
    const data = new FormData(event.currentTarget);
    for (const [name, , , min] of themeFields) {
      const value = data.get(name);
      if (value !== '') theme[name] = min === undefined ? value : Number(value);
    }
    try { theme.tokens=tokens.read(); }
    catch(error) { find('tokens').querySelector('output').textContent=error.message;return; }
    themeDialog.close();
    update({ theme }, '已保存项目主题');
  });
  find('theme-reset').addEventListener('click', () => {
    themeDialog.close();
    update({ theme: undefined }, '已恢复默认主题');
  });
  find('theme-cancel').addEventListener('click', () => themeDialog.close());

  const syncVariant=libraryFields(find,{state,download,update,syncLibrary,selectedEntry});
  function syncLibrary(preferred = list.value) {
    const { workspace, project, selected, family } = state();
    const entries = workspace.library ?? [];
    list.replaceChildren(...entries.map(entry => {
      const source = reusableSource(workspace.pages, entry);
      const available = source && source.root.type !== 'instance';
      return new Option(entry.name + (available ? '' : ' · 来源不可用'), entry.id);
    }));
    if (entries.some(entry => entry.id === Number(preferred))) list.value = preferred;
    const entry = selectedEntry();
    const source = reusableSource(workspace.pages, entry);
    go.disabled = !source;
    add.disabled = !source || source.root.type === 'instance';
    syncVariant(entry);
    remove.disabled = !entry;
    const existing = entries.find(item => item.page === project.id && item.block === selected?.id);
    name.disabled = !selected || selected.type==='instance';
    save.disabled = name.disabled || (!existing && entries.length >= 100);
    save.textContent = existing ? '更新母版名称' : '将所选板块保存为母版';
  }

  editLibrary.addEventListener('click', () => {
    const { workspace, project, selected, isEditing } = state();
    if (!isEditing) return;
    const existing = workspace.library?.find(item => item.page === project.id && item.block === selected?.id);
    name.value = existing?.name ?? selected?.title ?? '';
    syncLibrary(existing?.id);
    find('library-status').textContent = '';
    libraryDialog.showModal();
  });
  list.addEventListener('change', () => syncLibrary());
  find('library-form').addEventListener('submit', event => {
    event.preventDefault();
    const { workspace, project, selected } = state();
    if (save.disabled || !name.value.trim()) return;
    const entries = workspace.library ?? [];
    const existing = entries.find(item => item.page === project.id && item.block === selected.id);
    const entry = { ...existing, id: existing?.id ?? allocateReference(), name: name.value.trim(), page: project.id, block: selected.id };
    try { update({ library: existing ? entries.map(item => item === existing ? entry : item) : [...entries, entry] },
      existing ? '已更新母版名称' : '已保存母版'); }
    catch(error){find('library-status').textContent=error.message;return;}
    syncLibrary(entry.id);
  });
  go.addEventListener('click', () => {
    const entry = selectedEntry();
    libraryDialog.close();
    locate(entry.page, entry.block);
  });
  add.addEventListener('click', () => {
    const entry = selectedEntry();
    const source = reusableSource(state().workspace.pages, entry);
    if (source && insert(entry, source.root)) libraryDialog.close();
    else find('library-status').textContent = '页面已达到板块上限。';
  });
  remove.addEventListener('click', () => {
    const entry = selectedEntry();
    const { workspace } = state();
    update({ library: workspace.library.filter(item => item !== entry) }, '已移出复用区块库');
    syncLibrary();
  });
  find('library-close').addEventListener('click', () => libraryDialog.close());

  pageKind.addEventListener('change', () => {
    const { workspace, project } = state();
    const overlay = pageKind.value || undefined;
    if (overlay && !workspace.pages.some(page => page !== project && !page.overlay)) {
      pageKind.value = '';
      report('项目至少需要一个普通页面');
      return;
    }
    changePage(overlay);
  });
  setStart.addEventListener('click', () => {
    const { project } = state();
    if (!project.overlay) update({ start: project.id }, '已设为起始页');
  });

  return {
    sync() {
      const { workspace, project, isEditing } = state();
      editTheme.hidden = editLibrary.hidden = !isEditing;
      pageKind.value = project.overlay ?? '';
      setStart.disabled = Boolean(project.overlay) || startPrototypePage(workspace) === project;
      setStart.textContent = startPrototypePage(workspace) === project ? '当前为起始页' : '设为起始页';
    },
  };
}
