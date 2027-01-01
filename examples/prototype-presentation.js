import { validWidgetSettings } from './prototype-widgets.js';
import { parseTokens, applyTokens } from './prototype-tokens.js';
import { effectiveItem, prototypeDevices } from './prototype-layout.js';
import { validDataBinding } from './prototype-data.js';

export const overlayKinds = { dialog: '弹窗', drawer: '抽屉', bottom: '底部面板' };

export const themeFields = [
  ['accent', '强调色', ['--prototype-accent']],
  ['ink', '文字颜色', ['--prototype-ink']],
  ['surface', '板块背景', ['--prototype-surface', '--hy-surface-elevated-color']],
  ['canvas', '画布背景', ['--prototype-canvas']],
  ['fontSize', '正文字号', ['--prototype-font-size', '--hy-font-size-md'], 10, 28],
  ['spacing', '基础间距', ['--hy-space-4'], 0, 32],
  ['radius', '板块圆角', ['--hy-radius-md'], 0, 32],
];

const derivedTokens = {
  fontSize: { '--hy-font-size-sm': n => n - 1, '--hy-font-size-lg': n => n + 2 },
  spacing: { '--hy-space-2': n => n / 2, '--hy-space-6': n => n * 1.5, '--hy-space-8': n => n * 2 },
  radius: { '--hy-radius-sm': n => n * .625, '--hy-radius-lg': n => n * 1.25, '--hy-radius-xl': n => n * 1.5 },
};

function record(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function id(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 1_000_000_000;
}

function text(value, max) {
  return typeof value === 'string' && value.length <= max;
}

export function parsePrototypeTheme(value) {
  if (value === undefined) return;
  if (!record(value)) throw new Error('项目主题无效');
  const fields = {};
  for (const [key, , , min, max] of themeFields) {
    const input = value[key];
    if (input === undefined) continue;
    const valid = min === undefined ? typeof input === 'string' && /^#[a-f0-9]{6}$/i.test(input)
      : Number.isInteger(input) && input >= min && input <= max;
    if (!valid) throw new Error('项目主题令牌无效');
    fields[key] = input;
  }
  if (value.tokens) fields.tokens=parseTokens(value.tokens);
  return fields;
}

export function applyPrototypeTheme(element, theme, inheritTokens = false) {
  if (!inheritTokens) applyTokens(element,theme?.tokens);
  for (const [key, , names, min] of themeFields) {
    const value = theme?.[key];
    for (const name of names) {
      if (value === undefined) element.style.removeProperty(name);
      else element.style.setProperty(name, min === undefined ? value : value + 'px');
    }
    for (const [name, derive] of Object.entries(derivedTokens[key] ?? {})) {
      if (value === undefined) element.style.removeProperty(name);
      else element.style.setProperty(name, derive(value) + 'px');
    }
  }
}

export const exposedFields={title:'标题',text:'正文',background:'背景色',source:'图片',widget:'组件参数和图标',ref:'内容插槽',binding:'数据绑定'};
export function parsePrototypeLibrary(value) {
  if (value === undefined) return;
  if (!Array.isArray(value) || value.length > 100) throw new Error('复用区块列表无效');
  const refs = new Set();
  return value.map(entry => {
    if (!record(entry) || !id(entry.id) || refs.has(entry.id) || !id(entry.page) || !id(entry.block)
        || !text(entry.name, 80) || !entry.name.trim()) throw new Error('复用区块无效');
    refs.add(entry.id);
    const { id: ref, name, page, block } = entry;
    if (entry.family!==undefined && !text(entry.family,80) || entry.expose!==undefined &&
        (!Array.isArray(entry.expose)||entry.expose.length>7||entry.expose.some(k=>!Object.hasOwn(exposedFields,k)))) throw Error('母版属性配置无效');
    return { id: ref, name, page, block, ...(entry.family&&{family:entry.family}), ...(entry.expose&&{expose:entry.expose}) };
  });
}

export function validPrototypeInstance(block,validImage) {
  if (block.type !== 'instance') return block.overrides === undefined && block.ref === undefined;
  if (!id(block.ref)) return false;
  if (block.overrides === undefined) return true;
  return record(block.overrides) && Object.keys(block.overrides).length <= 500 &&
    Object.entries(block.overrides).every(([key, value]) => String(Number(key)) === key && id(Number(key)) &&
      record(value) && (value.title === undefined || text(value.title, 80)) &&
      (value.text === undefined || text(value.text, 250)) &&
      (value.background===undefined || typeof value.background==='string' && /^#[0-9a-f]{6}$/i.test(value.background)) &&
      (value.source===undefined || validImage?.(value.source,Infinity)) &&
      (value.ref===undefined || id(value.ref)) &&
      (value.widget===undefined || typeof value.widgetType==='string' && validWidgetSettings(value.widgetType,value.widget)) &&
      (value.binding === null || validDataBinding(value.binding)));
}

export function reusableSource(pages, entry) {
  const page = entry && pages.find(page => page.id === entry.page);
  const root = page?.blocks.find(block => block.id === entry.block);
  if (!root) return;
  const children = new Map();
  for (const block of page.blocks) {
    if (block.parentId === undefined) continue;
    if (!children.has(block.parentId)) children.set(block.parentId, []);
    children.get(block.parentId).push(block);
  }
  const blocks = [];
  function visit(block) {
    blocks.push(block);
    for (const child of children.get(block.id) ?? []) visit(child);
  }
  visit(root);
  return { page, root, blocks };
}

const devices = Object.keys(prototypeDevices);

function blockVisibility(blocks) {
  const byId = new Map(blocks.map(block => [block.id, block]));
  const visibility = new Map();
  function visibleDevices(block) {
    if (!block) return devices;
    if (visibility.has(block.id)) return visibility.get(block.id);
    const active = visibleDevices(byId.get(block.parentId)).filter(device => !effectiveItem(block, device).hidden);
    visibility.set(block.id, active);
    return active;
  }
  for (const block of blocks) visibleDevices(block);
  return { byId, visibility };
}

export function* visiblePrototypeBlocks(workspace, pages = workspace.pages) {
  for (const page of pages) {
    const local = blockVisibility(page.blocks);
    for (const block of page.blocks) {
      const activeOn = local.visibility.get(block.id);
      if (!activeOn.length) continue;
      if (block.type !== 'instance') {
        yield { page, block, source: block, local, tabPage: page.id, activeOn };
        continue;
      }
      const instance = resolveInstance(block, workspace);
      if (!instance) {
        yield { page, block, source: block, activeOn };
        continue;
      }
      yield { page, block, source: block, local, tabPage: page.id, activeOn };
      yield* instanceMembers(instance,page,block,activeOn,workspace,1);
    }
  }
}

function* instanceMembers(instance,page,source,parentDevices,workspace,depth) {
  const projected=blockVisibility(instance.blocks);
  for (const member of instance.blocks) {
    const activeOn=parentDevices.filter(device=>projected.visibility.get(member.id).includes(device));
    if (!activeOn.length) continue;
    if (member.type!=='instance') {
      yield {page,block:member,source,local:projected,tabPage:instance.page.id,activeOn};
      continue;
    }
    const nested=depth<10 && resolveInstance(member,workspace);
    if (nested) {
      yield { page, block:member, source, local:projected, tabPage:instance.page.id, activeOn };
      yield* instanceMembers(nested,page,source,activeOn,workspace,depth+1);
    }
    else yield {page,block:member,source,activeOn};
  }
}

export function instanceRefs(blocks) {
  return blocks.flatMap(b=>b.type==='instance'?[b.ref,...Object.values(b.overrides??{}).map(row=>row.ref).filter(Boolean)]:[]);
}

export function checkLibrary({pages,library=[]}) {
  const definitions=new Map(library.map(entry=>[entry.id,reusableSource(pages,entry)?.blocks??[]]));
  const seen=new Set(),cache=new Map();
  function cost(ref) {
    if (seen.has(ref)) throw Error('母版不能直接或间接引用自身');
    if (cache.has(ref)) return cache.get(ref);
    seen.add(ref);
    const blocks=definitions.get(ref)??[];
    let count=blocks.length,depth=1;
    for (const key of instanceRefs(blocks)) {
      const child=cost(key);
      count+=child.count;
      depth=Math.max(depth,child.depth+1);
    }
    seen.delete(ref);
    if (depth>10 || count>5000) throw Error('母版嵌套超过 10 层或展开后超过 5000 个组件');
    const result={count,depth};cache.set(ref,result);return result;
  }
  for (const key of definitions.keys()) cost(key);
  for (const page of pages) {
    const total=instanceRefs(page.blocks).reduce((n,ref)=>n+cost(ref).count,0);
    if (total>10000) throw Error('画板展开后实例数量过多');
  }
}

export function resolveInstance(item, workspace) {
  const entry = workspace?.library?.find(entry => entry.id === item.ref);
  const source = reusableSource(workspace?.pages ?? [], entry) ?? reusableSource(workspace?.sourcePages ?? [], entry);
  if (!source || source.root.type==='instance') return;
  return { page: source.page, root: source.root, blocks: source.blocks.map(block => {
    const raw=item.overrides?.[block.id]??{};
    const override=entry.expose ? Object.fromEntries(entry.expose.map(key=>[key,raw[key]])) : raw;
    const replacement=override.ref && block!==source.root && !source.blocks.some(child=>child.parentId===block.id);
    const widget=override.widget && raw.widgetType===block.type ? override.widget : null;
    // Keep placement and appearance without carrying type-specific state into a new instance.
    if (replacement) {
      const { id, parentId, region, x, y, width, height, size, breakpoints, fill, locked, hidden,
        design, texture, tokens, motion, events, pinX, pinY, aspect } = block;
      return { id, parentId, region, x, y, width, height, size, breakpoints, fill, locked, hidden,
        design, texture, tokens, motion, events, pinX, pinY, aspect, type: 'instance', ref: override.ref,
        title: override.title ?? block.title, text: '', background: override.background ?? block.background };
    }
    const props = {
      ...block,
      ...(override.background && {background:override.background,tokens:Object.fromEntries(Object.entries(block.tokens??{}).filter(([key])=>key!=='background'))}),
      ...(override.source && {source:override.source}),
      ...(widget && {props:{...block.props,widget:{...block.props?.widget,...widget}}}),
      title: override?.title ?? block.title,
      text: override?.text ?? block.text,
      binding: override?.binding === null ? undefined : override?.binding ?? block.binding,
      action: block.action && override?.text !== undefined ? { ...block.action, label: override.text } : block.action,
    };
    if (block === source.root) return {
      ...props, parentId: undefined, region: undefined, x: 0, y: 0, fill: true,
    };
    return props;
  }) };
}

export function canAddInstance(page,parentId,workspace,items) {
  if (!workspace.library?.length || !instanceRefs(items).length) return true;
  const refs=instanceRefs(items);
  const ancestors=new Set();
  for (let id=parentId;id;id=page.blocks.find(b=>b.id===id)?.parentId) ancestors.add(id);
  const forbidden=new Set(workspace.library.filter(e=>e.page===page.id&&ancestors.has(e.block)).map(e=>e.id));
  const visited=new Set();
  for (const ref of refs) {
    if (forbidden.has(ref)) return false;
    if (visited.has(ref)) continue;
    visited.add(ref);
    const entry=workspace.library.find(e=>e.id===ref);
    refs.push(...instanceRefs(reusableSource(workspace.pages,entry)?.blocks??[]));
  }
  return true;
}

export function startPrototypePage(workspace) {
  return workspace.pages.find(page => page.id === workspace.start && !page.overlay)
    ?? workspace.pages.find(page => !page.overlay);
}

export function pageLabel(page) {
  return page.overlay ? page.title + ' · ' + overlayKinds[page.overlay] : page.title;
}
