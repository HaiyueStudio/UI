import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { collectUpstream, upstreams } from './component-comparison-upstream.mjs';
import { inspectLocal } from './component-comparison-local.mjs';
import { families, implemented, implementedFamilies, reviewed } from '../review/component-comparison-map.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const snapshotFile = resolve(root, 'review/component-comparison-upstream.json');
const reportFile = resolve(root, 'docs/component-comparison.md');
const { values: args } = parseArgs({ options: { refresh: { type: 'boolean' }, check: { type: 'boolean' }, json: { type: 'boolean' }, ref: { type: 'string' } } });
if (args.check && (args.refresh || args.json)) throw new Error('--check cannot be combined with --refresh or --json.');

const snapshot = args.refresh ? await collectUpstream() : JSON.parse(readFileSync(snapshotFile, 'utf8'));
if (snapshot.schemaVersion !== 1 || Object.entries(upstreams).some(([id, source]) => snapshot.libraries[id]?.version !== source.version)) {
  throw new Error('Upstream snapshot does not match the configured versions. Run node scripts/component-comparison.mjs --refresh.');
}

function inspectRef(reference) {
  if (!reference) return { data: inspectLocal(root) };
  const runGit = (args, options = {}) => execFileSync('git', args, { cwd: root, ...options });
  const revision = runGit(['rev-parse', '--verify', '--end-of-options', reference + '^{commit}'], { encoding: 'utf8' }).trim();
  const artifacts = resolve(root, '.artifacts');
  mkdirSync(artifacts, { recursive: true });
  const directory = realpathSync(mkdtempSync(resolve(artifacts, 'comparison-source-')));
  if (!directory.startsWith(realpathSync(artifacts) + sep)) throw new Error('Unexpected comparison staging directory.');
  try {
    const archive = runGit(['archive', '--format=tar', revision, '--', 'src', 'package.json', 'tsconfig.json', 'tsconfig.base.json'], { maxBuffer: 64 * 1024 * 1024 });
    execFileSync('tar', ['-xf', '-', '-C', directory], { input: archive });
    return { data: inspectLocal(directory), revision };
  } finally {
    rmSync(directory, { recursive: true });
  }
}
const { data: local, revision } = inspectRef(args.ref);
const normalize = name => name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
const unpack = component => [...component.classes, ...component.shapes].flatMap(item => item.members).concat(component.functions);

function mapping(id, slug) {
  const upgraded = implementedFamilies[slug]?.[id] ?? implementedFamilies[slug];
  const rule = upgraded?.local?.every(entry => local.components[entry]) ? upgraded : families[slug]?.[id] ?? families[slug];
  if (rule) return { ...rule, local: rule.local ?? [] };
  return local.components[slug] ? { status: '对应', local: [slug] } : { status: '待映射', local: [] };
}

const catalog = {};
const used = new Set();
for (const [id, library] of Object.entries(snapshot.libraries)) {
  catalog[id] = Object.entries(library.components).map(([slug, upstream]) => {
    const mapped = mapping(id, slug);
    const names = new Set();
    for (const entry of mapped.local) {
      const component = local.components[entry];
      if (!component) throw new Error(`Unknown local mapping: ${id}/${slug} → ${entry}`);
      used.add(entry);
      for (const member of unpack(component)) names.add(normalize(member.name));
    }
    return { slug, ...upstream, ...mapped, tables: upstream.tables.map(group => ({ ...group,
      items: group.items.map(item => ({ ...item,
        sameName: !['token', 'semantic'].includes(group.kind) && names.has(normalize(item.name)),
      })),
    })) };
  });
}

const decisions = reviewed.map(([priority, component, capability, reasoning, upstream, localTarget]) => {
  const implementation = implemented[capability];
  const applied = implementation && local.components[implementation[0]] && unpack(local.components[implementation[0]]).some(member => member.name === implementation[1]);
  if (!revision && implementation && !applied) throw new Error(`Missing implementation evidence: ${implementation.slice(0, 2).join('.')}`);
  const target = applied ? implementation : localTarget;
  let external;
  if (upstream) {
    const [id, slug, name] = upstream;
    const entry = snapshot.libraries[id]?.components[slug];
    const item = entry?.tables.flatMap(group => group.items).find(item => item.name === name)
      ?? (entry?.demos.includes(name) ? { name } : undefined);
    if (!entry || entry.missingSource || name && !item) throw new Error(`Missing upstream evidence: ${id}/${slug} ${name ?? ''}`);
    external = { label: `${snapshot.libraries[id].name} ${entry.title}${name ? ` · ${name}` : ''}`,
      url: item?.line ? `${entry.source}#L${item.line}` : entry.url };
  }
  let evidence;
  if (target) {
    const [entry, name] = target;
    const candidates = local.components[entry] ? unpack(local.components[entry]).filter(member => member.name === name) : [];
    const match = candidates.find(member => !member.kind || ['property', 'method'].includes(member.kind)) ?? candidates[0];
    if (!match) throw new Error(`Missing local evidence: ${entry}.${name}`);
    evidence = { label: `${entry}.${name}`, path: match.path, line: match.line };
  }
  return { priority, component, capability, reasoning: applied ? implementation[2] : reasoning, ...(applied ? { implemented: true } : {}), external, local: evidence };
});

const localOnly = Object.keys(local.components).filter(slug => !used.has(slug));
const report = { upstream: Object.fromEntries(Object.entries(snapshot.libraries).map(([id, { name, version, catalog }]) => [id, { name, version, catalog }])),
  catalog, local, localOnly, decisions, ...(revision ? { revision } : {}) };

const cell = value => String(value).replaceAll('|', '&#124;').replaceAll('\r', '').replaceAll('\n', ' ');
const code = value => '`' + cell(value).replaceAll('`', '&#96;') + '`';
const link = (label, url) => `[${cell(label)}](${url})`;
const localLink = ({ path, line }, label = path) => link(label, `../${path}${line ? `#L${line}` : ''}`);
const kinds = { property: '属性', method: '方法', event: '事件', slot: '插槽', part: 'CSS part', token: '设计变量', semantic: '语义节点', attribute: '属性字面量' };
const table = (headings, rows) => [`| ${headings.join(' | ')} |`, `| ${headings.map(() => '---').join(' | ')} |`, ...rows.map(row => `| ${row.join(' | ')} |`)];

function listSurface(records) {
  return Object.entries(kinds).flatMap(([kind, title]) => {
    const own = records.filter(member => member.kind === kind);
    return own.length ? [`- **${title}** ${own.map(member => localLink(member, code(member.name))).join('、')}`] : [];
  });
}

function render() {
  const lines = [
    '# 组件能力对照', '',
    '组件目录采自官方总览，API 和示例索引来自版本固定的官方 Markdown。Haiyue UI 的清单由脚本直接扫描包入口与 TypeScript 源码。', '',
    ...(revision ? [`Haiyue UI 基线提交为 ` + code(revision) + '。本地源码链接以此提交的行号为准。', ''] : []),
    '## 重新生成', '',
    '`npm run compare:components` 使用当前工作树以及仓库中的上游快照，可离线执行。给命令加 `-- --refresh` 重新采集两套官方文档，加 `-- --json` 输出完整结构化数据，加 `-- --check` 检查报告是否与输入一致。可直接执行 `node scripts/component-comparison.mjs --ref HEAD` 从指定 Git 提交提取本地 API。', '',
    '## 覆盖范围', '',
  ];
  lines.push(...table(['库', '范围', 'API 表条目', '示例索引', '来源缺失'], [
    ...Object.entries(catalog).map(([id, components]) => {
      const info = report.upstream[id];
      return [`${info.name} ${info.version}`, `${components.length} 份目录条目`,
        components.reduce((count, entry) => count + entry.tables.reduce((sum, group) => sum + group.items.length, 0), 0),
        components.reduce((count, entry) => count + entry.demos.length, 0),
        components.filter(entry => entry.missingSource).length];
    }),
    [`${local.package} ${local.version}`, `${Object.keys(local.components).length} 个 Web 组件子入口`, '见本地清单', '—', '—'],
  ]), '');
  lines.push(`官方目录 ${Object.values(report.upstream).map(info => link(info.name, info.catalog)).join(' · ')}`, '',
    '同名标记只表示 API 名称归一化后相同。表格保留属性、事件、方法、插槽、语义区块和设计变量的文档分组。示例索引保留官方示例标识，本地插槽、事件和 CSS part 列出可静态识别的字面量，动态名称需读对应源码。', '',
    '## 已核对的补充项', '', `原优先级清单共 ${decisions.filter(row => row.priority !== '已有').length} 项。本次基线有 ${decisions.filter(row => row.implemented).length} 项关联到实现。`, '');
  for (const [priority, title] of [['P1','P1 高优先级'], ['P2','P2 中优先级'], ['P3','P3 低优先级'], ['已有','原有的关键能力']]) {
    lines.push(`### ${title}`, '', ...table(['组件', '能力', '状态', '说明', '依据'], decisions.filter(row => row.priority === priority)
      .map(row => [row.component, row.capability, row.implemented || priority === '已有' ? '已支持' : '待补', row.reasoning, [
        row.external && link(row.external.label, row.external.url), row.local && localLink(row.local, row.local.label),
      ].filter(Boolean).join(' · ') || '—'])), '');
  }
  lines.push('## 逐组件目录', '', '对应表示已有主要用途相近的入口。部分表示有对应实现但仍有能力差异。组合表示能用现有组件、HTML 或 CSS 组合。参考和样式项保留在目录中。', '');
  for (const [id, components] of Object.entries(catalog)) {
    lines.push(`### ${report.upstream[id].name}`, '', ...table(['文档项', 'Haiyue UI 入口', '判断', 'API / 示例数', '说明'],
      components.map(entry => [link(entry.title, entry.url), entry.local.map(name => code(`hy-${name}`)).join('、') || '—', entry.status,
        `${entry.tables.reduce((sum, group) => sum + group.items.length, 0)} / ${entry.demos.length}`, entry.note ?? '—'])), '');
  }
  lines.push('### Haiyue UI 其余入口', '', localOnly.map(slug => localLink(local.components[slug], code(`hy-${slug}`))).join('、'), '',
    '## 上游能力全量清单', '');
  for (const [id, components] of Object.entries(catalog)) {
    lines.push(`### ${report.upstream[id].name} ${report.upstream[id].version}`, '');
    for (const entry of components) {
      const same = entry.tables.reduce((sum, group) => sum + group.items.filter(item => item.sameName).length, 0);
      lines.push(`#### ${entry.title} · ${entry.slug}`, '',
        `${link('官方文档', entry.url)}${entry.missingSource ? '' : ` · ${link('版本固定的来源', entry.source)}`} · 同名项 ${same}`, '');
      if (entry.missingSource) lines.push('该目录项在固定版本中无对应源文件。', '');
      if (entry.tables.length) lines.push(...table(['分组', '类型', 'API 名称'], entry.tables.map(group => [
        cell(group.name), kinds[group.kind], group.items.map(item => {
          const text = item.deprecated ? `~~${code(item.name)}~~` : code(item.name);
          return item.sameName ? `**${text}**` : text;
        }).join('、'),
      ])), '');
      else if (!entry.missingSource) lines.push('该文档没有可提取的结构化 API 表。', '');
      if (entry.demos.length) lines.push(`示例 ${entry.demos.map(code).join('、')}`, '');
    }
  }
  lines.push('## Haiyue UI 公开能力全量清单', '');
  for (const [slug, entry] of Object.entries(local.components)) {
    lines.push(`### ${slug}`, '', localLink(entry, code(`@haiyue/ui/${slug}`)), '');
    for (const item of [...entry.classes, ...entry.shapes]) {
      if (!item.members.length) continue;
      lines.push(`**${localLink(item, code(item.name))}**${item.tags?.length ? ' · ' + item.tags.map(code).join('、') : ''}`, '',
        ...listSurface(item.members), '');
    }
    if (entry.functions.length) lines.push(`公开函数 ${entry.functions.map(item => localLink(item, code(item.name))).join('、')}`, '');
  }
  return lines.join('\n');
}

if (args.refresh) {
  const libraries = Object.entries(snapshot.libraries).map(([id, { components, ...meta }]) =>
    `    ${JSON.stringify(id)}: {\n      "name": ${JSON.stringify(meta.name)},\n      "version": ${JSON.stringify(meta.version)},\n      "catalog": ${JSON.stringify(meta.catalog)},\n      "components": {\n${Object.entries(components).map(([slug, entry]) => `        ${JSON.stringify(slug)}: ${JSON.stringify(entry)}`).join(',\n')}\n      }\n    }`);
  writeFileSync(snapshotFile, `{\n  "schemaVersion": 1,\n  "libraries": {\n${libraries.join(',\n')}\n  }\n}\n`);
}
if (args.json) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} else {
  const markdown = render();
  if (args.check) {
    if (readFileSync(reportFile, 'utf8').replaceAll('\r\n', '\n') !== markdown) throw new Error('Component comparison report is stale.');
    console.log('Component comparison report is current.');
  } else {
    writeFileSync(reportFile, markdown, 'utf8');
    console.log(`Wrote ${reportFile} (${Object.values(catalog).flat().length} upstream entries, ${decisions.length} reviewed comparisons)`);
  }
}
