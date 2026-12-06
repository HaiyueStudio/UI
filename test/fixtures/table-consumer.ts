import type { HYDatePickerDisabledDate, HYTableChangeDetail, HYTableChangeDetailWithFilterValues, HYTableRowClickDetail } from '../../dist/index.js';
import type { HYTableDataProvider } from '@haiyue/ui/table';
import type { HYFeedback } from '@haiyue/ui/config-provider';
import type { HYDatePickerPanel } from '@haiyue/ui/date-picker-panel';
import type { HYGridSpans } from '@haiyue/ui/grid';
import type { HYScrollbarLoadMore } from '@haiyue/ui/scrollbar';

type Row = { id: number };

const legacy: HYTableChangeDetail<Row> = {
  reason: 'filter',
  page: 1,
  pageSize: 10,
  pageCount: 1,
  total: 1,
  filteredTotal: 1,
  sort: null,
  sorts: [],
  filters: { id: '1' },
  visibleData: [{ id: 1 }],
};
const detail: HYTableChangeDetailWithFilterValues<Row> = { ...legacy, filterValues: { id: ['1'] } };
const compatible: HYTableChangeDetail<Row> = detail;
const path: HYTableRowClickDetail<Row> = { index: 3, record: { id: 2 }, rowPath: [3, 0] };
const provider: HYTableDataProvider<Row> = async (query, signal) => {
  signal.throwIfAborted();
  return { rows: [{ id: query.page }], total: 1 };
};
const legacyDisabledDate = (date: string) => date.startsWith('2026-');
const disabledDate: HYDatePickerDisabledDate = legacyDisabledDate;
const configureDates = (panel: HYDatePickerPanel) => {
  panel.disabledDate = (date, { from }) => Boolean(from && date.slice(0, 7) !== from.slice(0, 7));
};
const confirmation = (feedback: HYFeedback, signal: AbortSignal): Promise<boolean> => feedback.confirm({ content: 'Confirm?', signal });
const responsive: HYGridSpans = { xs: 12, lg: 4 };
const loadMore: HYScrollbarLoadMore = async signal => { signal.throwIfAborted(); return { done: true }; };
export { compatible, detail, path, provider, disabledDate, configureDates, confirmation, responsive, loadMore };
