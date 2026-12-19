const column = (padding = 8) => ({ mode: 'column', gap: 10, padding });
const stretch = { widthMode: 'fill', heightMode: 'hug' };
const filterBinding = {
  source: 'orders', searchVariable: 'query', filterVariable: 'status', filterField: 'status',
  selectionVariable: 'orderId', detailPage: 2,
};

export const workOrdersTemplate = {
  title: '工单管理', width: 1040, height: 630,
  data: {
    variables: { query: '', status: '', orderId: '' },
    sources: {
      orders: {
        columns: [
          { key: 'title', label: '工单' },
          { key: 'status', label: '状态', options: ['待处理', '处理中', '已完成'] },
          { key: 'owner', label: '负责人' },
        ],
        rows: [
          { id: 'W-101', title: '巡检办公设备', status: '待处理', owner: '林青' },
          { id: 'W-102', title: '修复会议室投影', status: '处理中', owner: '周宁' },
          { id: 'W-103', title: '替换仓库标签', status: '已完成', owner: '江鸣' },
        ],
        state: 'ready', delay: 250,
      },
    },
  },
  pages: [
    {
      id: 1, title: '工单列表', width: 1040, height: 630, layout: column(16),
      breakpoints: { mobile: { layout: { padding: 10, gap: 8 } } },
      blocks: [
        { id: 1, type: 'header', title: '工单管理', text: '维护与处理', width: 320, height: 58, x: 0, y: 0 },
        { id: 2, type: 'metrics', title: '匹配工单', text: '', width: 320, height: 115, x: 0, y: 0, binding: filterBinding },
        { id: 3, type: 'card', title: '筛选工单', text: '', width: 340, height: 110, x: 0, y: 0, size: stretch,
          layout: { mode: 'row', gap: 10, padding: 10, align: 'center' },
          breakpoints: { mobile: { layout: { mode: 'column', align: 'stretch' } } } },
        { id: 4, type: 'input', title: '搜索工单', text: '输入工单标题或负责人', width: 220, height: 44, x: 0, y: 0,
          parentId: 3, region: 'body', binding: { variable: 'query' } },
        { id: 5, type: 'data-filter', title: '状态筛选', text: '', width: 150, height: 44, x: 0, y: 0,
          parentId: 3, region: 'body', binding: { source: 'orders', filterField: 'status', variable: 'status' } },
        { id: 6, type: 'table', title: '工单列表', text: '', width: 480, height: 300, x: 0, y: 0, binding: filterBinding,
          size: stretch, breakpoints: { mobile: { hidden: true } } },
        { id: 7, type: 'data-list', title: '工单卡片', text: '', width: 320, height: 270, x: 0, y: 0,
          binding: filterBinding, size: stretch, hidden: true, breakpoints: { mobile: { hidden: false } } },
      ],
    },
    {
      id: 2, title: '工单详情', width: 1040, height: 470, layout: column(16),
      breakpoints: { mobile: { layout: { padding: 10, gap: 8 } } },
      blocks: [
        { id: 1, type: 'button', title: '返回工单列表', text: '', x: 0, y: 0, width: 160, height: 44,
          size: { widthMode: 'fixed' }, action: { type: 'back', label: '返回工单列表' } },
        { id: 2, type: 'data-form', title: '处理工单', text: '', x: 0, y: 0, width: 340, height: 290, size: stretch,
          binding: { source: 'orders', selectionVariable: 'orderId' } },
      ],
    },
  ],
};
