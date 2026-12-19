const field = /^[A-Za-z][\w-]{0,39}$/;
const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
function readPath(record, path) {
  if (typeof path !== 'string' || path.length > 200) throw Error('Mock API 路径无效');
  for (const key of path.split('.')) {
    if (!field.test(key) || !object(record) || !Object.hasOwn(record, key)) throw Error('Mock API 找不到字段 ' + path);
    record = record[key];
  }
  return record;
}
export function mapMock(source) {
  const api = source.mock;
  if (
    !object(api) ||
    !object(api.fields ?? {}) ||
    !object(api.params ?? {}) ||
    !Array.isArray(source.columns) ||
    JSON.stringify(api).length > 500000
  )
    throw Error('Mock API 配置无效');

  const keys = ['id', ...source.columns.map((c) => c?.key)];
  for (const key of Object.keys(api.fields ?? {})) if (!keys.includes(key)) throw Error('映射目标未定义 ' + key);
  for (const [key, value] of Object.entries(api.params ?? {})) {
    if (!keys.includes(key) || !(typeof value === 'string' || Number.isFinite(value) || typeof value === 'boolean'))
      throw Error('Mock API 请求参数无效');
  }
  // Offline deliveries carry validated, flattened rows and the filter alone.
  if (Object.hasOwn(api, 'params') && Object.keys(api).length === 1 && Array.isArray(source.rows)) return source.rows;
  const rows = api.path ? readPath(api.response, api.path) : api.response;
  if (!Array.isArray(rows) || rows.length > 200) throw Error('Mock API 响应需指向记录数组');
  return rows.map((row) => Object.fromEntries(keys.map((key) => [key, readPath(row, api.fields?.[key] ?? key)])));
}
export function matchesMock(params, row, variables) {
  return Object.entries(params ?? {}).every(([key, expr]) => {
    const value = typeof expr === 'string' && expr.startsWith('$') ? variables.get(expr.slice(1)) : expr;
    return value === '' || value == null || String(row[key]) === String(value);
  });
}
export const sampleMock = {
  columns: [
    { key: 'name', label: '名称' },
    { key: 'state', label: '状态' },
  ],
  delay: 200,
  mock: {
    params: { state: '在线' },
    path: 'data.items',
    fields: { id: 'uid', name: 'profile.label', state: 'status' },
    response: {
      data: {
        items: [
          { uid: 1, profile: { label: '设计部' }, status: '在线' },
          { uid: 2, profile: { label: '工程部' }, status: '离线' },
        ],
      },
    },
  },
};
