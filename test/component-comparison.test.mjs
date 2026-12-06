import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogLinks, parseDocument, upstreams } from '../scripts/component-comparison-upstream.mjs';

test('comparison catalog keeps ordered unique project routes', () => {
  const html = `<a href="/components/overview/">Overview</a><a href="/components/table#api">Table</a>
    <a href="/components/table/">Also Table</a><a href="/components/table/example">Nested</a>
    <a href="https://procomponents.ant.design/components/pro-table">Other project</a>`;
  assert.deepEqual([...catalogLinks(html, upstreams.antd)], [['table', 'https://ant.design/components/table/']]);
});

test('comparison parser keeps API scope, kinds, source lines and demo slugs', () => {
  const document = [
    '# Example', '', '## Demo', ':::demo Demo', '', 'example/basic', ':::',
    '## Table API', '### Column Slots',
    '| Name | Type |', '| --- | --- |', '| `default` | A\\|B |',
    '### Column Events', '| Name | Description |', '| --- | --- |', '| ~~change~~ | Event |',
    '## Design Token', '| Token Name | Description |', '| --- | --- |', '| rowHeight | CSS |',
    '```markdown', '| Name | Description |', '| --- | --- |', '| in-example | Example |', '```',
  ].join('\n');
  const parsed = parseDocument(document, 'example');
  assert.equal(parsed.title, 'Example');
  assert.deepEqual(parsed.demos, ['example/basic']);
  assert.deepEqual(parsed.tables, [
    { name: 'Table API / Column Slots', kind: 'slot', items: [{ name: 'default', line: 12 }] },
    { name: 'Table API / Column Events', kind: 'event', items: [{ name: 'change', line: 16, deprecated: true }] },
    { name: 'Design Token', kind: 'token', items: [{ name: 'rowHeight', line: 20 }] },
  ]);
});
