import { exposedFields, reusableSource, checkLibrary } from './prototype-presentation.js';
import { formatVersion, parseWorkspace, nextId, reservedPages, reservedMasters } from './prototype-project.js';

// Libraries contain only the source subtrees. Never carry private page siblings or data rows.
export function exportLibrary(workspace) {
  const { pages, library = [], kind } = workspace;
  const ids = new Map();
  for (const entry of library) {
    const source = reusableSource(pages, entry);
    if (!source) throw Error('请先修复不可用的母版');
    const keys = ids.get(entry.page) ?? new Set();
    for (const block of source.blocks) keys.add(block.id);
    ids.set(entry.page, keys);
  }
  if (!ids.size) throw Error('当前项目没有母版');
  const sources = pages
    .filter((p) => ids.has(p.id))
    .map((p) => {
      const keys = ids.get(p.id);
      const blocks = structuredClone(p.blocks.filter((b) => keys.has(b.id)));
      for (const block of blocks)
        if (!keys.has(block.parentId)) {
          delete block.parentId;
          delete block.region;
        }
      return { id: p.id, width: p.width, height: p.height, title: '母版 · ' + p.title.slice(0, 74), blocks };
    });
  return {
    format: 'haiyue-components',
    version: formatVersion,
    kind,
    current: sources[0].id,
    pages: sources,
    library,
  };
}
export function importLibrary(workspace, record) {
  if (record?.format !== 'haiyue-components') throw Error('请导入组件库 JSON 文件');
  const remote = parseWorkspace(structuredClone(record));
  if (
    !remote.library?.length ||
    (workspace.library?.length ?? 0) + remote.library.length > 100 ||
    workspace.pages.length + remote.pages.length > 30
  )
    throw Error('组件库为空，或导入后超过 100 个母版、30 个画板的上限');
  const pageIds = new Map(),
    refIds = new Map();
  const takenPages = reservedPages(workspace);
  const takenRefs = reservedMasters(workspace);
  for (const item of remote.pages) {
    const id = nextId(takenPages);
    pageIds.set(item.id, id);
    takenPages.push({ id });
  }
  for (const item of remote.library) {
    const id = nextId(takenRefs);
    refIds.set(item.id, id);
    takenRefs.push({ id });
  }
  const library = [
    ...(workspace.library ?? []),
    ...remote.library.map((e) => ({ ...e, id: refIds.get(e.id), page: pageIds.get(e.page) })),
  ];
  const sheet = pageIds.values().next().value;
  for (const page of remote.pages) {
    page.id = pageIds.get(page.id);
    page.sheet = sheet;
    page.kind = workspace.kind;
    for (const b of page.blocks) {
      for (const value of [b, ...Object.values(b.overrides ?? {})]) {
        if (value.ref) {
          if (!refIds.has(value.ref)) throw Error('嵌套母版缺失');
          value.ref = refIds.get(value.ref);
        }
        if (value.binding?.detailPage) {
          const page = pageIds.get(value.binding.detailPage);
          if (page) value.binding.detailPage = page;
          else delete value.binding.detailPage;
        }
      }
      if (b.action?.page) {
        if (pageIds.has(b.action.page)) b.action.page = pageIds.get(b.action.page);
        else delete b.action;
      }
      if (b.submit?.page) b.submit.page = pageIds.get(b.submit.page);
      for (const event of b.events ?? [])
        event.steps = event.steps.filter((step) => {
          if (!step.page) return true;
          step.page = pageIds.get(step.page);
          return Boolean(step.page);
        });
    }
  }
  const pages = [...workspace.pages, ...remote.pages];
  checkLibrary({ pages, library });
  return { pages, library };
}

export function libraryFields(find, { state, download, update, syncLibrary, selectedEntry }) {
  const box = find('variants'),
    status = find('library-status');
  const family = document.createElement('input');
  family.maxLength = 80;
  family.placeholder = '例如 Button';
  const label = document.createElement('label');
  label.textContent = '变体组名';
  label.append(family);
  box.append(label);
  const choices = Object.entries(exposedFields).map(([key, title]) => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    const label = document.createElement('label');
    label.textContent = '允许覆盖' + title;
    label.append(input);
    box.append(label);
    return [key, input];
  });
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = '保存变体与暴露属性';
  box.append(save);
  save.onclick = () => {
    const entry = selectedEntry();
    if (!entry) return;
    const expose = choices.filter(([, input]) => input.checked).map(([key]) => key);
    const library = state().workspace.library.map((e) =>
      e === entry ? { ...entry, family: family.value.trim(), expose } : e
    );
    update({ library }, '已保存变体与属性');
    syncLibrary(entry.id);
    status.textContent = '同组母版可以在实例属性里切换。';
  };
  find('library-download').onclick = () => {
    try {
      download(JSON.stringify(exportLibrary(state().workspace), null, 2), 'components.json', 'application/json');
    } catch (error) {
      status.textContent = error.message;
    }
  };
  find('library-file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const { workspace } = state();
    try {
      const raw = JSON.parse(await file.text());
      if (workspace !== state().workspace) return;
      const imported = importLibrary(workspace, raw);
      update(imported, '组件库已导入');
      syncLibrary(imported.library.at(-1).id);
      status.textContent = '已作为独立母版画板导入。项目数据和设计变量需在当前项目绑定。';
    } catch (error) {
      status.textContent = error.message;
    }
  };
  return (entry) => {
    box.hidden = !entry;
    family.value = entry?.family ?? '';
    for (const [key, input] of choices) input.checked = entry?.expose?.includes(key) ?? true;
  };
}
