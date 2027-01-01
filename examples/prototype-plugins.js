import { validExtension } from './prototype-extensions.js';

const registry = new Map();
export function registerPrototypePlugin(plugin) {
  const { id, title, component, editor, exporter } = plugin;
  if (
    !/^[a-z][a-z0-9-]{0,49}$/.test(id) ||
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    !title.trim() ||
    title.length > 80 ||
    registry.has(id) ||
    !(component || exporter) ||
    (component && typeof component.render !== 'function') ||
    (editor && typeof editor !== 'function') ||
    (exporter && typeof exporter !== 'function')
  )
    throw Error('插件标识重复或配置无效');
  registry.set(id, plugin);
  let registered = true;
  return () => {
    if (registered && registry.get(id) === plugin) registry.delete(id);
    registered = false;
  };
}
export const prototypePlugins = () => [...registry.values()];
export function materialize(plugin, values = plugin.component.defaults ?? {}) {
  const extension = { id: plugin.id, values: structuredClone(values), view: plugin.component.render({ ...values }) };
  if (!validExtension({ type: 'extension', extension })) throw Error('插件生成的组件结构无效');
  return extension;
}
export function pluginEditor(host, block, change, report) {
  const plugin = registry.get(block.extension?.id);
  if (!plugin?.editor) return;
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = plugin.title;
  group.append(legend);
  try {
    plugin.editor(group, { ...block.extension.values }, (values) => {
      try {
        change(materialize(plugin, values));
      } catch (error) {
        report(error.message);
      }
    });
    host.append(group);
  } catch (error) {
    report(error.message);
  }
}
registerPrototypePlugin({
  id: 'goal',
  title: '目标进度卡',
  component: {
    defaults: { label: '本月目标', percent: '65' },
    render: ({ label, percent }) => ({
      tag: 'div',
      children: [
        { tag: 'strong', text: label + ' · ' + percent + '%' },
        { tag: 'div', children: [{ tag: 'progress', value: Number(percent) / 100 }] },
      ],
    }),
  },
  editor(group, values, save) {
    for (const [key, name] of [
      ['label', '目标名称'],
      ['percent', '目标百分比'],
    ]) {
      const label = document.createElement('label'),
        input = document.createElement('input');
      input.value = values[key];
      input.maxLength = 80;
      if (key === 'percent') {
        input.type = 'number';
        input.min = '0';
        input.max = '100';
        input.required = true;
      }
      input.onchange = () => {
        if (input.reportValidity()) save({ ...values, [key]: input.value });
      };
      label.append(name, input);
      group.append(label);
    }
  },
  exporter(project) {
    return new Blob(
      [
        JSON.stringify(
          project.pages.map((page) => ({
            page: page.title,
            layers: page.blocks.map(({ title, type, width, height }) => ({ title, type, width, height })),
          })),
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
  },
  extension: 'json',
});
