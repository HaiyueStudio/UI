import { hyText, watchLocale } from './internal/locale.js';
import { calculateMeasuredRange, calculateVirtualListRange, measureVirtualOffsets } from './internal/virtual-range.js';
import { HYAnchoredPopup } from './internal/anchored-popup.js';
import { finiteNumber } from './internal/numbers.js';
import { HYPaginationControls, HY_PAGINATION_STYLES } from './internal/pagination.js';
import { HY_DRAG_CANCEL, dragTargetAllowed, dragViewportGeometry } from './internal/pointer-drag.js';
import { expandTableRange, HYTableRangeDrag, sameTableRange, type TableRangeBounds, type TableRangePoint } from './internal/table-range.js';

export type HYTableAlign = 'left' | 'center' | 'right';
export type HYTableSortDirection = 'asc' | 'desc';
export type HYTableChangeReason = 'paginate' | 'sort' | 'filter';
export type HYTableRowKey = string | number;
export interface HYTableQuery {
  readonly page: number;
  readonly pageSize: number;
  readonly pagination: boolean;
  readonly sorts: readonly HYTableSortState[];
  readonly filterValues: HYTableFilterValues;
}
export interface HYTablePage<T extends object> { readonly rows: readonly T[]; readonly total: number; }
export type HYTableDataProvider<T extends object> = (query: HYTableQuery, signal: AbortSignal) => Promise<HYTablePage<T>>;
export interface HYTableDataErrorDetail { readonly query: HYTableQuery; readonly error: unknown; }
export interface HYTableColumnResizeDetail {
  readonly key: string;
  readonly width: number;
  readonly widths: Readonly<Record<string, number>>;
}
export interface HYTableSelectionChangeDetail {
  readonly selectedRowKeys: readonly HYTableRowKey[];
}
export type HYTableRangeSelectionMode = 'row' | 'column' | 'cell';
export interface HYTableRangeSelection {
  readonly mode: HYTableRangeSelectionMode;
  /** Zero-based data row positions in the current view, excluding expanded detail rows. */
  readonly rowIndices: readonly number[];
  readonly rowKeys: readonly HYTableRowKey[];
  readonly columnKeys: readonly string[];
}
export interface HYTableRangeSelectionChangeDetail { readonly selection: HYTableRangeSelection | null; }

export interface HYTableFilterOption {
  readonly label: string;
  readonly value: string;
}
export type HYTableFilterValues = Readonly<Record<string, readonly string[]>>;
export interface HYTableFilterContext {
  readonly values: readonly string[];
  setValues(values: readonly string[]): void;
  confirm(): void;
  reset(): void;
}
export interface HYTableCellSpan { readonly rowSpan?: number; readonly colSpan?: number; }
export interface HYTableSpanContext<T extends object> {
  readonly record: T;
  readonly column: HYTableColumn<T>;
  readonly rowIndex: number;
  readonly columnIndex: number;
}
export type HYTableSpanMethod<T extends object> = (context: HYTableSpanContext<T>) => HYTableCellSpan | void;
export type HYTableLoadChildren<T extends object> = (record: T, signal: AbortSignal) => Promise<readonly T[]>;
export interface HYTableTreeExpandDetail { readonly expandedTreeKeys: readonly HYTableRowKey[]; }

export interface HYTableElementProps {
  readonly className?: string;
  readonly style?: Readonly<Partial<CSSStyleDeclaration>>;
  readonly attributes?: Readonly<Record<string, string | number | boolean>>;
  readonly events?: Readonly<Record<string, EventListener>>;
}
export interface HYTableRowEventDetail<T extends object> extends HYTableRowClickDetail<T> {
  readonly originalEvent: MouseEvent;
}

function applyTableProps(element: HTMLElement, props?: HYTableElementProps): void {
  if (!props) return;
  if (props.className) element.classList.add(...props.className.split(/\s+/).filter(Boolean));
  if (props.style) Object.assign(element.style, props.style);
  for (const [key, value] of Object.entries(props.attributes ?? {})) {
    if (key !== 'data-column-index' && /^(aria-|data-)[a-z][a-z0-9_.:-]*$/u.test(key)) element.setAttribute(key, String(value));
  }
  for (const [event, listener] of Object.entries(props.events ?? {})) element.addEventListener(event, listener);
}

export interface HYTableColumn<T extends object = Record<string, unknown>> {
  readonly key: string;
  readonly title: string;
  readonly group?: string;
  readonly dataIndex?: string;
  readonly width?: string | number;
  readonly resizable?: boolean;
  readonly minWidth?: number;
  /** Minimum scroller width, in CSS pixels, at which the column is shown. */
  readonly responsive?: number;
  readonly hidden?: boolean;
  readonly overflowTooltip?: boolean | 'header' | 'body';
  readonly align?: HYTableAlign;
  readonly fixed?: 'start' | 'end';
  readonly sortable?: boolean;
  readonly sorter?: (left: T, right: T) => number;
  readonly filterable?: boolean;
  /** Show this column's funnel control. Filtering APIs remain available when hidden. */
  readonly showFilter?: boolean;
  readonly filterOptions?: readonly HYTableFilterOption[];
  readonly filterMultiple?: boolean;
  readonly renderFilter?: (context: HYTableFilterContext) => Node;
  readonly filterPlaceholder?: string;
  readonly filter?: (filterValue: string, record: T) => boolean;
  readonly render?: (value: unknown, record: T, index: number) => Node | string | number | null | undefined;
}

export interface HYTableSortState {
  readonly key: string;
  readonly direction: HYTableSortDirection;
}

export type HYTableFilterState = Readonly<Record<string, string>>;

export interface HYTableChangeDetail<T extends object = Record<string, unknown>> {
  readonly reason: HYTableChangeReason;
  readonly page: number;
  readonly pageSize: number;
  readonly pageCount: number;
  readonly total: number;
  readonly filteredTotal: number;
  readonly sort: HYTableSortState | null;
  readonly sorts: readonly HYTableSortState[];
  readonly filters: HYTableFilterState;
  readonly filterValues?: HYTableFilterValues;
  readonly visibleData: readonly T[];
}

export interface HYTableChangeDetailWithFilterValues<T extends object = Record<string, unknown>> extends HYTableChangeDetail<T> {
  readonly filterValues: HYTableFilterValues;
}

export interface HYTableRowClickDetail<T extends object = Record<string, unknown>> {
  readonly record: T;
  readonly index: number;
  readonly rowPath?: readonly number[];
}

interface IndexedRecord<T extends object> {
  readonly record: T;
  readonly index: number;
  readonly depth?: number;
  readonly branch?: boolean;
  readonly forcedOpen?: boolean;
  readonly key?: HYTableRowKey | undefined;
  readonly rowPath?: readonly number[];
}
interface TreeRecord<T extends object> extends IndexedRecord<T> {
  readonly key: HYTableRowKey | undefined;
  readonly rowPath: readonly number[];
  readonly lazy: boolean;
  readonly children: readonly TreeRecord<T>[];
}

interface TableView<T extends object> {
  readonly rows: readonly IndexedRecord<T>[];
  readonly total: number;
  readonly pageCount: number;
}

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;
const TABLE_TEXT_SELECTION_TARGETS = 'input, textarea, [contenteditable], [role="textbox"], [data-no-select], [data-no-drag]';
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function finiteInteger(value: unknown, fallback: number, minimum = 1): number {
  const number = finiteNumber(value, fallback);
  return Number.isFinite(number) ? Math.max(minimum, Math.floor(number)) : fallback;
}

function positiveIntegerOptions(value: readonly unknown[]): number[] {
  return [...new Set(value
    .map(item => Number(item))
    .filter(item => Number.isFinite(item) && item > 0)
    .map(item => Math.floor(item)))]
    .sort((left, right) => left - right);
}

function readValue(record: object, path: string): unknown {
  let value: unknown = record;
  for (const segment of path.split('.')) {
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  return value;
}

function defaultCompare(left: unknown, right: unknown): number {
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  if (left == null && right == null) return 0;
  if (left == null) return -1;
  if (right == null) return 1;
  return collator.compare(String(left), String(right));
}

function partToken(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9_-]+/gu, '-').replace(/^-+|-+$/gu, '') || 'column';
}

function isSortable<T extends object>(column: HYTableColumn<T>): boolean {
  return Boolean(column.sortable || column.sorter);
}

function isFilterable<T extends object>(column: HYTableColumn<T>): boolean {
  return Boolean(column.filterable || column.filterOptions || column.filter || column.renderFilter);
}

/** Local-data table with column filters, stable sorting, and client-side pagination. */
export class HYTable<T extends object = Record<string, unknown>> extends HTMLElement {
  private readonly _scroller = document.createElement('div');
  private readonly _table = document.createElement('table');
  private readonly _colgroup = document.createElement('colgroup');
  private readonly _head = document.createElement('thead');
  private readonly _body = document.createElement('tbody');
  private readonly _foot = document.createElement('tfoot');
  private _bodySlots: { item: IndexedRecord<T>; detail: boolean }[] = [];
  private _bodyRange = '';
  private _windowRows = new Map<number, HTMLTableRowElement>();
  private readonly _observedRows = new Map<Element, { item: IndexedRecord<T>; detail: boolean }>();
  private _rowObserver: ResizeObserver | null = null;
  private readonly _rowSizes = new Map<number, { record: T; sizes: [number?, number?] }>();
  private _rowOffsets: number[] | null = null;
  private _columnOffsets: number[] = [0];
  private _columnWindow: readonly { index: number; span: number }[] | null = null;
  private _columnWindowSignature = '';
  private _rowProps: ((record: T, index: number) => HYTableElementProps | undefined) | null = null;
  private _headerRowProps: ((kind: 'titles' | 'groups') => HYTableElementProps | undefined) | null = null;
  private _headerCellProps: ((column: HYTableColumn<T>, index: number) => HYTableElementProps | undefined) | null = null;
  private _cellProps: ((context: HYTableSpanContext<T>) => HYTableElementProps | undefined) | null = null;
  private readonly _rowItems = new WeakMap<HTMLTableRowElement, IndexedRecord<T>>();
  private readonly _rangeRowSlots = new WeakMap<HTMLTableRowElement, number>();
  private readonly _rangeDrag = new HYTableRangeDrag(this._scroller);
  private _rangeBounds: TableRangeBounds | null = null;
  private _rangePreview: TableRangeBounds | null = null;
  private _rangePainted: TableRangeBounds | null = null;
  private _rangePaintDirty = false;
  private _rangeMerges: TableRangeBounds[] = [];
  private _rangeSuppressClick = false;
  private readonly _selectableKeys = new Map<number, HYTableRowKey>();
  private readonly _pagination = new HYPaginationControls((page, pageSize, source) => {
    if (source === 'size') this.pageSize = pageSize;
    else this.goToPage(page);
  }, 'table');
  private _columns: readonly HYTableColumn<T>[] = [];
  private _visibleColumns: readonly HYTableColumn<T>[] = [];
  private _hiddenColumnKeys = new Set<string>();
  private _currentRowKey: HYTableRowKey | null = null;
  private _dataSource: readonly T[] = [];
  private _filters: Record<string, string[]> = Object.create(null);
  private _spanMethod: HYTableSpanMethod<T> | null = null;
  private _spans = new Map<number, Map<number, HYTableCellSpan | null>>();
  private _treeKeys = new Set<HYTableRowKey>();
  private _childrenKey = 'children';
  private _hasChildrenKey = 'hasChildren';
  private _loadChildren: HYTableLoadChildren<T> | null = null;
  private readonly _loadedChildren = new Map<HYTableRowKey, readonly T[]>();
  private readonly _treeRequests = new Map<HYTableRowKey, AbortController>();
  private _treeIndex: { roots: readonly TreeRecord<T>[]; total: number } | null = null;
  private readonly _treeIndices = new Map<string, number>();
  private _sorts: HYTableSortState[] = [];
  private _rowSelectable: ((record: T, index: number) => boolean) | null = null;
  private _summary: Readonly<Record<string, string | number>> | null = null;
  private _summarize: ((rows: readonly T[]) => Readonly<Record<string, string | number>>) | null = null;
  private _summaryRecords: readonly IndexedRecord<T>[] | undefined;
  private _page = 1;
  private _pageSize = DEFAULT_PAGE_SIZE;
  private _pageSizeOptions: readonly number[] = DEFAULT_PAGE_SIZE_OPTIONS;
  private _reflecting = false;
  private _rowKey: string | ((record: T) => HYTableRowKey) = 'id';
  private _selected = new Set<HYTableRowKey>();
  private _expanded = new Set<HYTableRowKey>();
  private _renderExpanded: ((record: T, index: number) => Node | string | null) | null = null;
  private _resize: ResizeObserver | null = null;
  private _committedQuery: string | null = null;
  private _dataProvider: HYTableDataProvider<T> | null = null;
  private _queryRequest: { key: string; controller: AbortController } | null = null;
  private _failedQuery: string | null = null;
  private _columnWidths = new Map<string, number>();
  private _resizeGesture: AbortController | null = null;
  private readonly _cellKeys = new WeakMap<HTMLElement, string>();
  private readonly _resizeKeys = new WeakMap<HTMLElement, string>();
  private readonly _filterPopups: HYAnchoredPopup[] = [];

  static get observedAttributes(): string[] {
    return ['page', 'page-size', 'page-size-options', 'pagination', 'show-filters', 'aria-label',
      'remote', 'total', 'selectable', 'loading', 'sticky-header', 'selection-mode', 'hide-select-all', 'multiple-sort', 'virtual', 'virtual-row-height', 'estimated-row-height', 'virtual-columns', 'highlight-current-row', 'tree',
      'range-selectable', 'range-selection-mode'];
  }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host([sticky-header]) .scroller { max-height: var(--hy-table-scroll-height, 360px); overflow: auto; }
      .scroller[data-virtual] { max-height: var(--hy-table-scroll-height, 360px); overflow: auto; }
      .scroller[data-virtual-columns] { overflow-x: auto; }
      .scroller[data-virtual] table { table-layout: fixed; }
      .filter-options { display: grid; gap: 4px; max-block-size: 12rem; overflow: auto; }
      .filter-options label { display: flex; align-items: center; gap: 4px; }
      .filter-actions { display: flex; justify-content: flex-end; gap: 4px; }
      .filter-panel.draft:not([hidden]) { display: grid; }
      [part="tree-toggle"] { margin-inline-end: var(--hy-space-3, 6px); }
      [part="virtual-spacer"] td { padding: 0; border: 0; }
      .virtual-cell { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      [part="virtual-column-spacer"] { padding: 0; border-inline: 0; pointer-events: none; }
      :host([highlight-current-row]) tr[data-current] > td { background: var(--hy-table-current-row-bg, var(--hy-selected-bg-color, #293447)); }
      table .pinned { position: sticky; z-index: 1; background: var(--hy-surface-elevated-color, #181a40); }
      table th.pinned { z-index: 3; }
      table th.pinned[part="column-group"] { z-index: 4; }
      .sort-description { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      /* The fixed 38px control columns must fit a 24px expander inside virtual cells. */
      th.row-control, td.row-control { width: 38px; padding-inline: min(var(--hy-space-2, 4px), 6px); text-align: center; }
      .row-control input { margin: 0; vertical-align: middle; accent-color: var(--hy-accent-color, #8177f2); }
      .row-control button { width: 24px; height: 24px; padding: 0; border: 1px solid var(--hy-border-color, #303746); border-radius: var(--hy-radius-sm, 4px); color: inherit; background: var(--hy-input-bg-color, #111722); font: inherit; cursor: pointer; }
      .row-control button:hover:not(:disabled) { background: var(--hy-hover-bg-color, #273241); }
      .row-control button:disabled { opacity: .45; cursor: default; }
      tr[data-selected] > td { background: var(--hy-selected-bg-color, #424286); color: var(--hy-selected-text-color, #fff); }
      :host([range-selectable]) .scroller { -webkit-user-select: none; user-select: none; }
      :host([range-selectable]) .scroller:not([data-range-selecting]) :where(${TABLE_TEXT_SELECTION_TARGETS}) {
        -webkit-user-select: text; user-select: text;
      }
      tr[data-range-row] > td, th[data-range-selected], td[data-range-selected] {
        box-shadow: inset 0 0 0 9999px var(--hy-table-range-selection-bg, var(--hy-focus-ring-color, rgba(121,168,255,.24)));
      }
      .expanded { padding: var(--hy-space-8, 16px); }
      :host {
        display: block;
        min-width: 0;
        color: var(--hy-text-color, #eef3ff);
        font: calc(var(--hy-font-size-sm, 12px) + 1px)/var(--hy-line-height-snug, 1.4) var(--hy-font-family, system-ui, sans-serif);
      }
      .scroller {
        overflow: auto;
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-table-radius, calc(var(--hy-radius-md, 6px) + 1px));
        background: var(--hy-surface-color, #171d27);
        scrollbar-color: var(--hy-border-strong-color, #596779) var(--hy-input-bg-color, #111722);
        scrollbar-width: thin;
      }
      table { width: 100%; border-collapse: collapse; table-layout: var(--hy-table-layout, auto); }
      th, td {
        box-sizing: border-box;
        min-width: 0;
        padding: var(--hy-table-cell-padding, calc(var(--hy-space-5, 10px) + 1px) calc(var(--hy-space-6, 12px) + 1px));
        border-bottom: 1px solid var(--hy-border-subtle-color, var(--hy-border-color, #3d4654));
        overflow-wrap: anywhere;
      }
      th {
        position: relative;
        color: var(--hy-secondary-text-color, #aebbd0);
        background: var(--hy-table-header-background, var(--hy-input-bg-color, #111722));
        font-size: calc(var(--hy-font-size-xs, 10px) + 1px);
        font-weight: calc(var(--hy-font-weight-semibold, 600) + 50);
        text-align: left;
      }
      tbody tr { background: var(--hy-table-row-background, var(--hy-surface-color, #171d27)); }
      tbody tr:hover { background: var(--hy-table-row-hover-background, var(--hy-hover-bg-color, #273241)); }
      tbody tr:last-child td { border-bottom: 0; }
      thead { position: relative; z-index: 2; }
      :host([sticky-header]) thead {
        position: sticky; inset-block-start: 0;
        background: var(--hy-table-header-background, var(--hy-input-bg-color, #111722));
      }
      tbody { position: relative; z-index: 1; }
      .header-content { display: flex; align-items: center; gap: calc(var(--hy-space-3, 6px) + 1px); min-width: 0; }
      .header-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .overflow-label { display: block; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .overflow-tree { display: flex; align-items: center; }
      .resize-handle {
        flex: none; inline-size: 12px; block-size: 20px; margin-inline-start: auto; padding: 0; touch-action: none;
        border: 0; border-inline-end: 2px solid var(--hy-border-color, currentColor); background: transparent; cursor: col-resize;
      }
      .resize-handle:hover, .resize-handle:focus-visible { border-color: var(--hy-accent-color, currentColor); }
      .sort-button {
        display: inline-flex;
        align-items: center;
        gap: calc(var(--hy-space-3, 6px) + 1px);
        max-width: 100%;
        padding: 0;
        border: 0;
        color: inherit;
        background: transparent;
        cursor: pointer;
        font: inherit;
        text-align: inherit;
      }
      .sort-button:hover, .sort-button:focus-visible { color: var(--hy-accent-color, #79a8ff); }
      .sort-indicator { color: var(--hy-muted-text-color, var(--hy-muted-color, #667587)); font-size: calc(var(--hy-font-size-xs, 10px) - 1px); }
      th[aria-sort="ascending"] .sort-indicator,
      th[aria-sort="descending"] .sort-indicator { color: var(--hy-accent-color, #79a8ff); }
      .filter-menu { position: relative; flex: 0 0 auto; }
      .filter-trigger {
        display: grid;
        width: 24px;
        height: 24px;
        box-sizing: border-box;
        place-items: center;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--hy-table-filter-radius, calc(var(--hy-radius-sm, 4px) + 1px));
        color: var(--hy-muted-text-color, var(--hy-muted-color, #667587));
        background: transparent;
        cursor: pointer;
        list-style: none;
      }
      .filter-trigger::-webkit-details-marker { display: none; }
      .filter-trigger svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.8; }
      .filter-trigger:hover, .filter-trigger:focus-visible, .filter-menu[open] .filter-trigger {
        border-color: var(--hy-border-color, #3d4654);
        color: var(--hy-accent-color, #79a8ff);
        background: var(--hy-hover-bg-color, #273241);
        outline: none;
      }
      .filter-trigger[data-active="true"] { color: var(--hy-accent-color, #79a8ff); }
      .filter-panel {
        position: fixed;
        inset: auto;
        margin: 0;
        z-index: 5;
        display: flex;
        width: max-content;
        min-width: min(184px, calc(100vw - 16px));
        max-width: min(280px, calc(100vw - 16px));
        gap: calc(var(--hy-space-3, 6px) + 1px);
        box-sizing: border-box;
        padding: calc(var(--hy-space-4, 8px) + 1px);
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-table-filter-panel-radius, calc(var(--hy-radius-md, 6px) + 1px));
        background: var(--hy-surface-elevated-color, var(--hy-surface-color, #171d27));
        box-shadow: 0 10px 28px var(--hy-menu-shadow-color, rgba(0, 0, 0, 0.28));
      }
      .filter-panel[hidden] { display: none; }
      .filter {
        flex: 1 1 auto;
        width: 150px;
        min-width: 74px;
        height: 30px;
        box-sizing: border-box;
        padding: 0 calc(var(--hy-space-4, 8px) + 1px);
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-table-filter-radius, calc(var(--hy-radius-sm, 4px) + 1px));
        outline: none;
        color: var(--hy-text-color, #eef3ff);
        background: var(--hy-input-bg-color, #111722);
        font: calc(var(--hy-font-size-xs, 10px) + 1px) var(--hy-font-family, system-ui, sans-serif);
      }
      .filter:focus { border-color: var(--hy-focus-border-color, #79a8ff); box-shadow: 0 0 0 2px var(--hy-focus-ring-color, rgba(121, 168, 255, 0.22)); }
      .filter-clear {
        flex: 0 0 auto;
        height: 30px;
        padding: 0 calc(var(--hy-space-4, 8px) + 1px);
        border: 1px solid var(--hy-border-color, #3d4654);
        border-radius: var(--hy-table-filter-radius, calc(var(--hy-radius-sm, 4px) + 1px));
        color: var(--hy-secondary-text-color, #aebbd0);
        background: var(--hy-surface-color, #171d27);
        cursor: pointer;
        font: calc(var(--hy-font-size-xs, 10px) + 1px) var(--hy-font-family, system-ui, sans-serif);
      }
      .filter-clear:hover:not(:disabled) { border-color: var(--hy-accent-color, #79a8ff); color: var(--hy-accent-color, #79a8ff); }
      .filter-clear:disabled { cursor: default; opacity: 0.45; }
      .empty { height: 112px; color: var(--hy-muted-text-color, var(--hy-muted-color, #788697)); text-align: center; }
      ${HY_PAGINATION_STYLES}
      .pagination-controls.pagination {
        justify-content: flex-end;
        gap: var(--hy-space-3, 6px);
        padding: calc(var(--hy-space-5, 10px) + 1px) 0 0;
        font: calc(var(--hy-font-size-xs, 10px) + 1px) var(--hy-font-family, system-ui, sans-serif);
      }
      .pagination .pages { display: contents; }
      .pagination button, .pagination select {
        height: 30px;
        min-height: 0;
        border-color: var(--hy-border-color, #3d4654);
        border-radius: calc(var(--hy-radius-sm, 4px) + 1px);
        color: var(--hy-secondary-text-color, #aebbd0);
        background: var(--hy-surface-color, #171d27);
      }
      .pagination button { min-width: 30px; padding: 0 var(--hy-space-4, 8px); }
      .pagination button:hover:not(:disabled), .pagination button[aria-current="page"] { border-color: var(--hy-accent-color, #79a8ff); color: var(--hy-accent-color, #79a8ff); }
      .pagination button:disabled { cursor: not-allowed; opacity: 0.45; }
      .pagination select { margin-left: var(--hy-space-3, 6px); padding: 0 calc(var(--hy-space-3, 6px) + 1px); }
      .pagination .summary { margin-inline-end: auto; color: var(--hy-muted-text-color, var(--hy-muted-color, #788697)); font-size: var(--hy-font-size-xs, 10px); }
    `;
    this._scroller.className = 'scroller';
    this._scroller.part.add('scroller');
    this._table.part.add('table');
    this._head.part.add('header');
    this._body.part.add('body');
    this._pagination.element.classList.add('pagination');
    this._table.append(this._colgroup, this._head, this._body, this._foot);
    this._scroller.append(this._table);
    this._scroller.addEventListener('scroll', this._refreshWindow, { passive: true });
    this._scroller.addEventListener('pointerdown', this._startRangeSelection);
    this._scroller.addEventListener('click', event => {
      if (!this._rangeSuppressClick || event.detail === 0) return;
      this._rangeSuppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    this._table.addEventListener('mouseover', this._updateOverflowTooltip);
    this._table.addEventListener('focusin', this._updateOverflowTooltip);
    root.append(style, this._scroller, this._pagination.element);
  }

  private _stopLocale: (() => void) | null = null;
  connectedCallback(): void {
    this._stopLocale?.();
    this._stopLocale = watchLocale(this, () => this._render());
    this._syncAttributes();
    this._render();
    this._resize?.disconnect();
    this._resize = new ResizeObserver(() => {
      if (this._syncVisibleColumns()) this._renderVisibleColumns();
      else { this._positionFixed(); this._refreshWindow(); }
    });
    this._rowObserver?.disconnect();
    this._rowObserver = new ResizeObserver(this._measureRows);
    this._observeWindowRows();
    this._resize.observe(this._scroller);
    this._resize.observe(this._table);
  }
  disconnectedCallback(): void { this._stopLocale?.(); this._stopLocale = null;
    this._resize?.disconnect();
    this._resize = null;
    this._rowObserver?.disconnect();
    this._rowObserver = null;
    this._observedRows.clear();
    this._disposeFilters();
    this._abortTreeLoads();
    this._cancelQuery();
    this._resizeGesture?.abort();
    this._resizeGesture = null;
    this._rangeDrag.cancel();
  }

  attributeChangedCallback(name = '', previous?: string | null, next?: string | null): void {
    if (this._reflecting) return;
    if (name === 'range-selectable' || name === 'range-selection-mode') {
      if (previous !== next) this.clearRangeSelection();
      return;
    }
    this._syncAttributes();
    if (name === 'estimated-row-height') this._rowSizes.clear();
    if (name === 'remote' && !this._dataProvider) this._committedQuery = this.remote ? this._queryKey() : null;
    if (name === 'tree' && !this.tree) this._abortTreeLoads();
    if (name === 'selection-mode' && this.selectionMode === 'single') this._selected = new Set(this.selectedRowKeys.slice(0, 1));
    if (['selectable', 'show-filters', 'selection-mode', 'hide-select-all', 'multiple-sort', 'virtual-columns', 'tree'].includes(name)) this._render();
    else this._renderBodyAndPagination();
  }

  get columns(): readonly HYTableColumn<T>[] { return this._columns; }
  get rowProps(): typeof this._rowProps { return this._rowProps; }
  set rowProps(value: typeof this._rowProps) { this._rowProps = value; this._renderBodyAndPagination(); }
  get headerRowProps(): typeof this._headerRowProps { return this._headerRowProps; }
  set headerRowProps(value: typeof this._headerRowProps) { this._headerRowProps = value; this._renderHeader(); }
  get headerCellProps(): typeof this._headerCellProps { return this._headerCellProps; }
  set headerCellProps(value: typeof this._headerCellProps) { this._headerCellProps = value; this._renderHeader(); }
  get cellProps(): typeof this._cellProps { return this._cellProps; }
  set cellProps(value: typeof this._cellProps) { this._cellProps = value; this._renderBodyAndPagination(); }
  set columns(value: readonly HYTableColumn<T>[]) {
    this._rowSizes.clear();
    this._columns = Array.isArray(value) ? [...value] : [];
    this._syncVisibleColumns();
    const keys = new Set(this._columns.map(column => column.key));
    for (const key of this._columnWidths.keys()) if (!keys.has(key)) this._columnWidths.delete(key);
    for (const key of Object.keys(this._filters)) if (!keys.has(key)) delete this._filters[key];
    this._sorts = this._sorts.filter(sort => keys.has(sort.key));
    this._render();
  }

  get visibleColumns(): readonly HYTableColumn<T>[] { return [...this._visibleColumns]; }
  get hiddenColumnKeys(): readonly string[] { return [...this._hiddenColumnKeys]; }
  set hiddenColumnKeys(keys: readonly string[]) {
    this._hiddenColumnKeys = new Set(keys);
    if (this._syncVisibleColumns()) this._renderVisibleColumns();
  }
  get highlightCurrentRow(): boolean { return this.hasAttribute('highlight-current-row'); }
  set highlightCurrentRow(value: boolean) { this.toggleAttribute('highlight-current-row', value); }
  get currentRowKey(): HYTableRowKey | null { return this._currentRowKey; }
  set currentRowKey(value: HYTableRowKey | null) {
    this._currentRowKey = value;
    for (const row of this._windowRows.values()) {
      const item = this._rowItems.get(row);
      row.toggleAttribute('data-current', Boolean(item && this._itemKey(item) === value));
    }
  }

  private _syncVisibleColumns(): boolean {
    const width = this._scroller.clientWidth;
    const visible = this._columns.filter(column => !column.hidden && !this._hiddenColumnKeys.has(column.key) && (!width || !(column.responsive && column.responsive > width)));
    if (visible.length === this._visibleColumns.length && visible.every((column, index) => column === this._visibleColumns[index])) return false;
    if (visible.length !== this._visibleColumns.length || visible.some((column, index) => column.key !== this._visibleColumns[index]?.key)) this._resetRangeSelection(true);
    this._visibleColumns = visible;
    this._rowSizes.clear();
    return true;
  }

  get dataSource(): readonly T[] { return this._dataSource; }
  set dataSource(value: readonly T[]) {
    this._rowSizes.clear();
    this._resetTreeData();
    this._dataSource = Array.isArray(value) ? [...value] : [];
    if (this.remote) {
      this._clampPage(this._pageCount(this.total));
      this._committedQuery = this._queryKey();
    }
    this._renderBodyAndPagination();
  }

  get remote(): boolean { return this.hasAttribute('remote') || this._dataProvider !== null; }
  set remote(value: boolean) { this.toggleAttribute('remote', value); }
  get dataProvider(): HYTableDataProvider<T> | null { return this._dataProvider; }
  set dataProvider(value: HYTableDataProvider<T> | null) {
    if (value === this._dataProvider) return;
    this._cancelQuery();
    this._failedQuery = null;
    this._dataProvider = value;
    this._committedQuery = !value && this.remote ? this._queryKey() : null;
    this._renderBodyAndPagination();
  }
  reload(): void {
    if (!this._dataProvider) return;
    this._cancelQuery();
    this._failedQuery = null;
    this._committedQuery = null;
    this._renderBodyAndPagination();
  }
  get columnWidths(): Readonly<Record<string, number>> { return Object.fromEntries(this._columnWidths); }
  set columnWidths(value: Readonly<Record<string, number>>) {
    this._columnWidths = new Map(this._columns.flatMap(column => {
      const width = Object.hasOwn(value, column.key) ? value[column.key] : undefined;
      return typeof width === 'number' && Number.isFinite(width)
        ? [[column.key, Math.max(this._columnMinWidth(column), Math.round(width))] as const] : [];
    }));
    this._updateColumnWidths();
    this._refreshWindow();
  }
  get total(): number {
    const value = this.getAttribute('total');
    if (this.remote && value !== null) return finiteInteger(value, 0, 0);
    return this.tree && !this.remote ? this._getTreeIndex().total : this._dataSource.length;
  }
  set total(value: number) { this.setAttribute('total', String(finiteInteger(value, 0, 0))); }
  get loading(): boolean { return this.hasAttribute('loading'); }
  set loading(value: boolean) { this.toggleAttribute('loading', value); }
  get stickyHeader(): boolean { return this.hasAttribute('sticky-header'); }
  set stickyHeader(value: boolean) { this.toggleAttribute('sticky-header', value); }
  get selectable(): boolean { return this.hasAttribute('selectable'); }
  set selectable(value: boolean) { this.toggleAttribute('selectable', value); }
  get selectionMode(): 'single' | 'multiple' { return this.getAttribute('selection-mode') === 'single' ? 'single' : 'multiple'; }
  set selectionMode(value: 'single' | 'multiple') { this.setAttribute('selection-mode', value); }
  get hideSelectAll(): boolean { return this.hasAttribute('hide-select-all'); }
  set hideSelectAll(value: boolean) { this.toggleAttribute('hide-select-all', value); }
  get multipleSort(): boolean { return this.hasAttribute('multiple-sort'); }
  set multipleSort(value: boolean) { this.toggleAttribute('multiple-sort', value); }
  get rowSelectable(): ((record: T, index: number) => boolean) | null { return this._rowSelectable; }
  set rowSelectable(value: ((record: T, index: number) => boolean) | null) { this._rowSelectable = value; this._renderBodyAndPagination(); }
  get summary(): Readonly<Record<string, string | number>> | null { return this._summary; }
  set summary(value: Readonly<Record<string, string | number>> | null) { this._summary = value; this._renderSummary(); }
  get summarize(): ((rows: readonly T[]) => Readonly<Record<string, string | number>>) | null { return this._summarize; }
  set summarize(value: ((rows: readonly T[]) => Readonly<Record<string, string | number>>) | null) { this._summarize = value; this._renderSummary(); }
  get rowKey(): string | ((record: T) => HYTableRowKey) { return this._rowKey; }
  set rowKey(value: string | ((record: T) => HYTableRowKey)) {
    if (value !== this._rowKey) this._resetRangeSelection(true);
    this._resetTreeData(); this._rowKey = value; this._render();
  }
  get tree(): boolean { return this.hasAttribute('tree'); }
  set tree(value: boolean) { this.toggleAttribute('tree', value); }
  get childrenKey(): string { return this._childrenKey; }
  set childrenKey(value: string) { this._resetTreeData(); this._childrenKey = value || 'children'; this._renderBodyAndPagination(); }
  get hasChildrenKey(): string { return this._hasChildrenKey; }
  set hasChildrenKey(value: string) { this._resetTreeData(); this._hasChildrenKey = value || 'hasChildren'; this._renderBodyAndPagination(); }
  get loadChildren(): HYTableLoadChildren<T> | null { return this._loadChildren; }
  set loadChildren(value: HYTableLoadChildren<T> | null) { this._resetTreeData(); this._loadChildren = value; this._renderBodyAndPagination(); }
  get expandedTreeKeys(): HYTableRowKey[] { return [...this._treeKeys]; }
  set expandedTreeKeys(value: readonly HYTableRowKey[]) {
    this._treeKeys = new Set(value);
    for (const [key, request] of this._treeRequests) {
      if (!this._treeKeys.has(key)) { this._treeRequests.delete(key); request.abort(); }
    }
    this._renderBodyAndPagination();
  }
  get spanMethod(): HYTableSpanMethod<T> | null { return this._spanMethod; }
  set spanMethod(value: HYTableSpanMethod<T> | null) {
    if (value !== this._spanMethod) this._resetRangeSelection(true);
    this._spanMethod = value; this._render();
  }
  get selectedRowKeys(): HYTableRowKey[] { return [...this._selected]; }
  set selectedRowKeys(value: readonly HYTableRowKey[]) {
    this._selected = new Set(this.selectionMode === 'single' ? value.slice(0, 1) : value);
    this._syncSelection();
  }
  get rangeSelectable(): boolean { return this.hasAttribute('range-selectable'); }
  set rangeSelectable(value: boolean) { this.toggleAttribute('range-selectable', Boolean(value)); }
  get rangeSelectionMode(): HYTableRangeSelectionMode {
    const value = this.getAttribute('range-selection-mode');
    return value === 'row' || value === 'column' ? value : 'cell';
  }
  set rangeSelectionMode(value: HYTableRangeSelectionMode) { this.setAttribute('range-selection-mode', value); }
  get rangeSelection(): HYTableRangeSelection | null {
    const bounds = this._rangeBounds;
    if (!bounds) return null;
    const mode = this.rangeSelectionMode;
    const rowIndices: number[] = [];
    const rowKeys: HYTableRowKey[] = [];
    if (mode !== 'column') {
      let index = 0;
      for (let slot = 0; slot <= bounds.rowEnd && slot < this._bodySlots.length; slot++) {
        const { item, detail } = this._bodySlots[slot]!;
        if (detail) continue;
        if (slot >= bounds.rowStart) {
          rowIndices.push(index);
          const key = this._itemKey(item);
          if (key !== undefined) rowKeys.push(key);
        }
        index++;
      }
    }
    const columnKeys = mode === 'row' ? [] : this._visibleColumns.slice(bounds.columnStart, bounds.columnEnd + 1).map(column => column.key);
    return { mode, rowIndices, rowKeys, columnKeys };
  }
  clearRangeSelection(): void {
    if (this.rangeSelectable) this._clearNativeTableSelection();
    this._resetRangeSelection(false);
  }
  get expandedRowKeys(): HYTableRowKey[] { return [...this._expanded]; }
  set expandedRowKeys(value: readonly HYTableRowKey[]) {
    this._expanded = new Set(value);
    this._renderBodyAndPagination();
  }
  get renderExpandedRow(): ((record: T, index: number) => Node | string | null) | null { return this._renderExpanded; }
  set renderExpandedRow(value: ((record: T, index: number) => Node | string | null) | null) {
    this._renderExpanded = value;
    this._render();
  }

  get page(): number { return this._page; }
  set page(value: number) { this.goToPage(value); }

  get pageSize(): number { return this._pageSize; }
  set pageSize(value: number) {
    const next = finiteInteger(value, DEFAULT_PAGE_SIZE);
    if (next === this._pageSize) return;
    this._pageSize = next;
    this._page = 1;
    this._reflectNumber('page-size', next);
    this._reflectNumber('page', 1);
    this._dispatchChange('paginate', this._renderBodyAndPagination());
  }

  get pageSizeOptions(): readonly number[] { return this._pageSizeOptions; }
  set pageSizeOptions(value: readonly number[]) {
    const options = positiveIntegerOptions(Array.isArray(value) ? value : []);
    this._pageSizeOptions = options.length ? options : DEFAULT_PAGE_SIZE_OPTIONS;
    this.setAttribute('page-size-options', this._pageSizeOptions.join(','));
  }

  get virtual(): boolean { return this.hasAttribute('virtual'); }
  set virtual(value: boolean) { this.toggleAttribute('virtual', value); }
  private get _virtualRows(): boolean { return this.virtual && !this._spanMethod; }
  get virtualRowHeight(): number { return finiteInteger(this.getAttribute('virtual-row-height') ?? 40, 40, 20); }
  set virtualRowHeight(value: number) { this.setAttribute('virtual-row-height', String(value)); }
  get estimatedRowHeight(): number { return finiteInteger(this.getAttribute('estimated-row-height'), 0, 0); }
  set estimatedRowHeight(value: number) { if (value > 0) this.setAttribute('estimated-row-height', String(value)); else this.removeAttribute('estimated-row-height'); }
  get virtualColumns(): boolean { return this.hasAttribute('virtual-columns'); }
  set virtualColumns(value: boolean) { this.toggleAttribute('virtual-columns', value); }
  get pagination(): boolean { return this.getAttribute('pagination') !== 'false'; }
  set pagination(value: boolean) { this.setAttribute('pagination', String(Boolean(value))); }

  get showFilters(): boolean { return this.getAttribute('show-filters') !== 'false'; }
  set showFilters(value: boolean) { this.setAttribute('show-filters', String(Boolean(value))); }

  get sort(): HYTableSortState | null { return this.sorts[0] ?? null; }
  set sort(value: HYTableSortState | null) { this.sorts = value ? [value] : []; }
  get sorts(): readonly HYTableSortState[] { return this._sorts.map(sort => ({ ...sort })); }
  set sorts(value: readonly HYTableSortState[]) {
    const seen = new Set<string>();
    this._sorts = value.filter(sort => {
      const column = this._columns.find(item => item.key === sort.key);
      if (!column || !isSortable(column) || seen.has(sort.key) || !['asc', 'desc'].includes(sort.direction)) return false;
      seen.add(sort.key);
      return true;
    }).map(sort => ({ ...sort }));
    this._page = 1;
    this._reflectNumber('page', 1);
    this._dispatchChange('sort', this._render(false));
  }

  get filters(): HYTableFilterState { return Object.fromEntries(Object.entries(this._filters).map(([key, values]) => [key, values[0]!])); }
  set filters(value: HYTableFilterState) {
    this.filterValues = Object.fromEntries(Object.entries(value ?? {}).map(([key, filter]) => [key, [String(filter)]]));
  }
  get filterValues(): HYTableFilterValues {
    return Object.fromEntries(Object.entries(this._filters).map(([key, values]) => [key, [...values]]));
  }
  set filterValues(value: HYTableFilterValues) {
    const allowed = new Set(this._columns.map(column => column.key));
    this._filters = Object.create(null);
    for (const [key, filters] of Object.entries(value ?? {})) if (allowed.has(key)) this._storeFilter(key, filters);
    this._page = 1;
    this._reflectNumber('page', 1);
    this._dispatchChange('filter', this._render(false));
  }

  get filteredData(): readonly T[] { return this._processedRecords().map(item => item.record); }
  get visibleData(): readonly T[] { return this._visibleRecords().map(item => item.record); }

  scrollToRow(key: HYTableRowKey): boolean {
    if (!this.remote && this.pagination) {
      const index = this._processedRecords().findIndex(item => this._itemKey(item) === key);
      if (index < 0) return false;
      this.goToPage(Math.floor(index / this._pageSize) + 1);
    }
    const index = this._bodySlots.findIndex(slot => !slot.detail && this._itemKey(slot.item) === key);
    if (index < 0) return false;
    if (this._virtualRows) {
      this._scroller.scrollTop = this._rowOffset(index) + (this.stickyHeader ? 0 : this._head.offsetHeight);
      this._refreshWindow();
    } else this._windowRows.get(index)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  }

  goToPage(value: number): void {
    const records = this.remote ? undefined : this._processedRecords();
    const page = finiteInteger(value, 1);
    const next = this._dataProvider && this.pagination && !this.hasAttribute('total')
      ? page : Math.min(this._pageCount(records?.length ?? this.total), page);
    if (next === this._page) return;
    this._page = next;
    if (this.virtual) this._scroller.scrollTop = 0;
    this._reflectNumber('page', next);
    this._dispatchChange('paginate', this._renderBodyAndPagination(records));
  }

  get pageCount(): number {
    return this._pageCount(this.remote ? this.total : this._processedRecords().length);
  }

  sortBy(key: string, direction?: HYTableSortDirection): void {
    const column = this._columns.find(item => item.key === key && isSortable(item));
    if (!column) return;
    const previous = this._sorts.find(sort => sort.key === key)?.direction;
    const next = direction ?? (previous === 'asc' ? 'desc' : previous === 'desc' ? null : 'asc');
    const remaining = this.multipleSort ? this._sorts.filter(sort => sort.key !== key) : [];
    if (next) {
      const index = this.multipleSort ? this._sorts.findIndex(sort => sort.key === key) : -1;
      remaining.splice(index < 0 ? remaining.length : index, 0, { key, direction: next });
    }
    this.sorts = remaining;
  }

  clearSort(): void { this.sort = null; }

  setFilter(key: string, value: string): void {
    this.setFilterValues(key, [value]);
  }

  setFilterValues(key: string, values: readonly string[]): void {
    const column = this._columns.find(item => item.key === key && isFilterable(item));
    if (!column) return;
    this._storeFilter(key, values);
    this._page = 1;
    this._reflectNumber('page', 1);
    this._dispatchChange('filter', this._render(false));
  }

  clearFilters(): void {
    if (Object.keys(this._filters).length === 0) return;
    this._filters = Object.create(null);
    this._page = 1;
    this._reflectNumber('page', 1);
    this._dispatchChange('filter', this._render(false));
  }

  private _syncAttributes(): void {
    this._pageSize = finiteInteger(this.getAttribute('page-size'), DEFAULT_PAGE_SIZE);
    this._page = finiteInteger(this.getAttribute('page'), 1);
    if (this.hasAttribute('page-size-options')) {
      const options = positiveIntegerOptions((this.getAttribute('page-size-options') ?? '').split(','));
      if (options.length) this._pageSizeOptions = [...new Set(options)].sort((a, b) => a - b);
    }
    const label = this.getAttribute('aria-label');
    if (label) this._table.setAttribute('aria-label', label);
    else this._table.removeAttribute('aria-label');
  }

  private _storeFilter(key: string, values: readonly string[]): void {
    const normalized = [...new Set(values.map(String).filter(Boolean))];
    if (normalized.length) this._filters[key] = normalized;
    else delete this._filters[key];
  }

  private _render(rebuildHeader = true): TableView<T> {
    if (rebuildHeader) this._renderHeader();
    this._syncHeaderState();
    return this._renderBodyAndPagination();
  }

  private _syncHeaderState(): void {
    for (const header of this._head.querySelectorAll<HTMLTableCellElement>('[data-column-index]')) {
      const index = Number(header.dataset.columnIndex);
      const column = this._visibleColumns[index]!;
      const button = header.querySelector('.sort-button');
      const indicator = button?.querySelector('.sort-indicator');
      if (button && indicator) {
        const sortIndex = this._sorts.findIndex(sort => sort.key === column.key);
        const direction = this._sorts[sortIndex]?.direction;
        indicator.textContent = direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '◆';
        if (sortIndex <= 0) header.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none');
        else header.removeAttribute('aria-sort');
        button.querySelector('.sort-description')?.remove();
        button.removeAttribute('aria-describedby');
        if (direction && this._sorts.length > 1) {
          indicator.textContent += String(sortIndex + 1);
          const description = document.createElement('span');
          description.id = 'sort-description-' + index;
          description.className = 'sort-description';
          description.textContent = hyText(this, direction === 'asc' ? 'Ascending, priority {0}' : 'Descending, priority {0}', sortIndex + 1);
          button.setAttribute('aria-describedby', description.id);
          button.append(description);
        }
      }
      const values = this._filters[column.key] ?? [];
      const trigger = header.querySelector<HTMLElement>('.filter-trigger');
      if (trigger) trigger.dataset.active = String(values.length > 0);
      const control = header.querySelector<HTMLInputElement | HTMLSelectElement>('.filter');
      if (control && control.value !== (values[0] ?? '')) control.value = values[0] ?? '';
      const clear = header.querySelector<HTMLButtonElement>('.filter-clear');
      if (clear) clear.disabled = !values.length;
      const draft = header.querySelector<HTMLDetailsElement>('.filter-menu[open]:has(.filter-panel.draft)');
      if (draft) draft.open = false;
    }
  }

  private _disposeFilters(): void {
    for (const popup of this._filterPopups) popup.dispose();
    this._filterPopups.length = 0;
  }

  private _renderHeader(): void {
    const resize = this._resizeGesture;
    this._resizeGesture = null;
    resize?.abort();
    const active = this.shadowRoot?.activeElement;
    const sortKey = active instanceof HTMLButtonElement ? active.dataset.sortKey : undefined;
    const resizeKey = active instanceof HTMLElement ? this._resizeKeys.get(active) : undefined;
    this._disposeFilters();
    this._syncColumnWindow();
    const titleRow = document.createElement('tr');
    const groupRow = document.createElement('tr');
    const grouped = this._visibleColumns.some(column => column.group);
    const columns = [...Array.from({ length: Number(this.selectable) + Number(Boolean(this._renderExpanded)) }, () => {
      const control = document.createElement('col');
      control.style.width = '38px';
      return control;
    }), ...this._visibleColumns.map(column => {
      const element = document.createElement('col');
      element.style.width = this._columnWidth(column);
      return element;
    })];
    this._colgroup.replaceChildren(...columns);
    titleRow.part.add('header-row');
    groupRow.part.add('group-row');
    applyTableProps(titleRow, this._headerRowProps?.('titles'));
    if (grouped) applyTableProps(groupRow, this._headerRowProps?.('groups'));
    const appendControl = (cell: HTMLTableCellElement): void => {
      if (grouped) cell.rowSpan = 2;
      (grouped ? groupRow : titleRow).append(cell);
    };
    if (this.selectable) {
      const cell = this._controlCell(true);
      const control = this._selector(hyText(this, 'Select rows on this page'));
      control.part.add('select-page');
      control.addEventListener('change', () => {
        for (const key of this._selectableKeys.values()) {
          if (control.checked) this._selected.add(key);
          else this._selected.delete(key);
        }
        this._notifySelection();
      });
      if (this.selectionMode === 'multiple' && !this.hideSelectAll) cell.append(control);
      appendControl(cell);
    }
    if (this._renderExpanded) {
      const cell = this._controlCell(true);
      cell.setAttribute('aria-label', 'Row details');
      appendControl(cell);
    }

    for (const { index, span } of this._renderedColumns()) {
      if (span) { titleRow.append(this._columnSpacer(span, true)); continue; }
      const column = this._visibleColumns[index]!;
      const header = document.createElement('th');
      this._cellKeys.set(header, column.key);
      header.scope = 'col';
      header.dataset.columnIndex = String(index);
      header.part.add('header-cell', `header-cell-${partToken(column.key)}`);
      this._applyColumnLayout(header, column, index);
      applyTableProps(header, this._headerCellProps?.(column, index));
      const content = document.createElement('div');
      content.className = 'header-content';
      content.style.justifyContent = column.align === 'right' ? 'flex-end' : column.align === 'center' ? 'center' : 'flex-start';
      if (isSortable(column)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sort-button';
        button.dataset.sortKey = column.key;
        button.setAttribute('aria-label', hyText(this, 'Sort by {0}', column.title));
        const title = document.createElement('span');
        title.className = 'header-title';
        title.textContent = column.title;
        const indicator = document.createElement('span');
        indicator.className = 'sort-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        button.addEventListener('click', () => this.sortBy(column.key));
        button.append(title, indicator);
        content.append(button);
      } else {
        const title = document.createElement('span');
        title.className = 'header-title';
        title.textContent = column.title;
        content.append(title);
      }
      if (column.overflowTooltip === true || column.overflowTooltip === 'header') content.querySelector('.header-title')?.setAttribute('data-overflow-label', '');
      if (this.showFilters && column.showFilter !== false && isFilterable(column)) content.append(this._createFilterMenu(column));
      if (column.resizable) content.append(this._columnResizeHandle(column, header));
      header.append(content);
      if (!grouped || column.group) titleRow.append(header);
      else appendControl(header);
      if (column.group) {
        const prior = this._visibleColumns[index - 1];
        let group: HTMLTableCellElement;
        if (prior?.group === column.group && prior.fixed === column.fixed) {
          group = groupRow.lastElementChild as HTMLTableCellElement;
          group.colSpan++;
        } else {
          group = document.createElement('th');
          group.scope = 'colgroup';
          group.part.add('column-group');
          group.textContent = column.group;
          groupRow.append(group);
        }
        if (column.fixed && (group.colSpan === 1 || column.fixed === 'end')) this._pinColumn(group, column.fixed, index);
      }
    }
    this._head.replaceChildren(...(grouped ? [groupRow, titleRow] : [titleRow]));
    this._updateColumnWidths();
    this._rangePaintDirty = true;
    this._syncRangeHighlight();
    if (sortKey !== undefined) [...this._head.querySelectorAll<HTMLButtonElement>('.sort-button')]
      .find(button => button.dataset.sortKey === sortKey)?.focus({ preventScroll: true });
    if (resizeKey !== undefined) [...this._head.querySelectorAll<HTMLButtonElement>('.resize-handle')]
      .find(button => this._resizeKeys.get(button) === resizeKey)?.focus({ preventScroll: true });
  }

  private _createFilterMenu(column: HYTableColumn<T>): HTMLDetailsElement {
    const menu = document.createElement('details');
    menu.className = 'filter-menu';
    menu.part.add('filter-menu');
    const trigger = document.createElement('summary');
    trigger.className = 'filter-trigger';
    trigger.part.add('filter-trigger');
    trigger.setAttribute('aria-label', hyText(this, 'Filter {0}', column.title));
    trigger.title = hyText(this, 'Filter {0}', column.title);
    trigger.dataset.active = String(Boolean(this._filters[column.key]));
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 16 16');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M2 3h12L9.5 8v4l-3 1V8L2 3Z');
    icon.append(path);
    trigger.append(icon);

    const panel = document.createElement('div');
    panel.className = 'filter-panel';
    panel.part.add('filter-panel');
    const close = (): void => { menu.open = false; popup.hide(); };
    const popup = new HYAnchoredPopup(menu, trigger, panel, close, 'bottom', false);
    this._filterPopups.push(popup);
    if (column.renderFilter || column.filterMultiple) {
      this._configureDraftFilter(column, menu, panel, trigger, popup, close);
      menu.append(trigger, panel);
      return menu;
    }
    let control: HTMLInputElement | HTMLSelectElement;
    if (column.filterOptions) {
      const select = document.createElement('select');
      const all = document.createElement('option');
      all.value = '';
      all.textContent = column.filterPlaceholder ?? 'All';
      select.append(all, ...column.filterOptions.map(option => {
        const element = document.createElement('option');
        element.value = option.value;
        element.textContent = option.label;
        return element;
      }));
      control = select;
    } else {
      const input = document.createElement('input');
      input.type = 'search';
      input.placeholder = column.filterPlaceholder ?? hyText(this, 'Filter {0}', column.title);
      control = input;
    }
    control.className = 'filter';
    control.part.add('filter');
    control.setAttribute('aria-label', hyText(this, 'Filter {0}', column.title));
    control.value = this._filters[column.key]?.[0] ?? '';
    const update = (): void => {
      this._updateFilterFromControl(column.key, [control.value]);
      trigger.dataset.active = String(Boolean(control.value));
      clear.disabled = !control.value;
    };
    control.addEventListener(control instanceof HTMLSelectElement ? 'change' : 'input', update);
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !menu.open) return;
      event.preventDefault();
      close();
      trigger.focus();
    });
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'filter-clear';
    clear.part.add('filter-clear');
    clear.textContent = hyText(this, 'Clear');
    clear.disabled = !control.value;
    clear.addEventListener('click', () => {
      control.value = '';
      update();
      control.focus();
    });
    menu.addEventListener('toggle', () => {
      if (!menu.open || !menu.isConnected) { popup.hide(); return; }
      for (const sibling of this._head.querySelectorAll<HTMLDetailsElement>('.filter-menu[open]')) {
        if (sibling !== menu) sibling.open = false;
      }
      popup.show();
      if (menu.open) control.focus({ preventScroll: true });
    });
    panel.append(control, clear);
    menu.append(trigger, panel);
    return menu;
  }

  private _updateFilterFromControl(key: string, values: readonly string[]): void {
    this._storeFilter(key, values);
    this._page = 1;
    this._reflectNumber('page', 1);
    this._dispatchChange('filter', this._renderBodyAndPagination());
  }

  private _configureDraftFilter(column: HYTableColumn<T>, menu: HTMLDetailsElement, panel: HTMLElement, trigger: HTMLElement, popup: HYAnchoredPopup, close: () => void): void {
    let current: HYTableFilterContext | null = null;
    const invalidate = (): void => { current = null; observer.disconnect(); };
    const observer = new MutationObserver(invalidate);
    const body = document.createElement('div');
    const actions = document.createElement('div');
    actions.className = 'filter-actions';
    const reset = document.createElement('button');
    reset.type = 'button'; reset.textContent = hyText(this, 'Reset'); reset.part.add('filter-reset');
    const confirm = document.createElement('button');
    confirm.type = 'button'; confirm.textContent = hyText(this, 'Confirm'); confirm.part.add('filter-confirm');
    actions.append(reset, confirm);
    panel.classList.add('draft');
    panel.append(body, actions);
    const render = (context: HYTableFilterContext): void => {
      if (column.renderFilter) { body.replaceChildren(column.renderFilter(context)); return; }
      const options = document.createElement('div');
      options.className = 'filter-options';
      options.setAttribute('role', 'group');
      options.setAttribute('aria-label', hyText(this, 'Filter {0}', column.title));
      for (const option of column.filterOptions ?? []) {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox'; checkbox.value = option.value; checkbox.checked = context.values.includes(option.value);
        checkbox.addEventListener('change', () => {
          context.setValues(checkbox.checked ? [...context.values, option.value] : context.values.filter(value => value !== option.value));
        });
        label.append(checkbox, option.label);
        options.append(label);
      }
      if (!column.filterOptions) {
        const input = document.createElement('input');
        input.type = 'search'; input.value = context.values.join(', ');
        input.setAttribute('aria-label', hyText(this, 'Filter {0}', column.title));
        input.addEventListener('input', () => context.setValues(input.value.split(',').map(value => value.trim()).filter(Boolean)));
        options.append(input);
      }
      body.replaceChildren(options);
    };
    reset.addEventListener('click', () => current?.reset());
    confirm.addEventListener('click', () => current?.confirm());
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented && menu.open) { event.preventDefault(); invalidate(); close(); trigger.focus(); }
    });
    menu.addEventListener('toggle', () => {
      invalidate();
      if (!menu.open || !menu.isConnected) { popup.hide(); return; }
      for (const other of this._head.querySelectorAll<HTMLDetailsElement>('.filter-menu[open]')) if (other !== menu) other.open = false;
      let draft = [...(this._filters[column.key] ?? [])];
      const active = (): boolean => {
        if (observer.takeRecords().length) invalidate();
        return current === context && menu.open && menu.isConnected;
      };
      const context: HYTableFilterContext = {
        get values() { return [...draft]; },
        setValues: values => { if (active()) draft = [...values]; },
        confirm: () => {
          if (!active()) return;
          invalidate();
          close();
          this._updateFilterFromControl(column.key, draft);
          trigger.dataset.active = String(Boolean(this._filters[column.key]));
          trigger.focus();
        },
        reset: () => { if (active()) { draft = []; render(context); } },
      };
      current = context;
      observer.observe(menu, { attributes: true, attributeFilter: ['open'] });
      render(context);
      popup.show();
      (body.querySelector<HTMLElement>('input, select, button, [tabindex]') ?? confirm).focus({ preventScroll: true });
    });
  }

  private _renderBodyAndPagination(records = this.remote ? undefined : this._processedRecords(), preserveTreeRows = false): TableView<T> {
    const total = records?.length ?? this.total;
    if (!this._dataProvider || !this.pagination || this.hasAttribute('total')) this._clampPage(this._pageCount(total));
    this._syncQuery();
    const view = this._view(records, total);
    const { rows } = view;
    this._scroller.toggleAttribute('data-virtual', this._virtualRows);
    this._scroller.toggleAttribute('data-virtual-columns', this._columnWindow !== null);
    this._scroller.style.overflowAnchor = this._virtualRows && this.estimatedRowHeight ? 'none' : '';
    const error = this._failedQuery === this._queryKey();
    const busy = this.loading || (!error && this._awaitingRows());
    this._table.setAttribute('aria-busy', String(busy));
    const slots = rows.flatMap(item => {
      const key = this._itemKey(item);
      return this._renderExpanded && key !== undefined && this._expanded.has(key)
        ? [{ item, detail: false }, { item, detail: true }] : [{ item, detail: false }];
    });
    if (this.rangeSelectable && (busy || slots.length !== this._bodySlots.length || slots.some((slot, index) => {
      const previous = this._bodySlots[index]!;
      return slot.detail !== previous.detail || slot.item.record !== previous.item.record || slot.item.index !== previous.item.index;
    }))) this._resetRangeSelection(true);
    this._selectableKeys.clear();
    if (this.selectable) {
      for (const item of rows) {
        const key = this._itemKey(item);
        if (key !== undefined && this._rowSelectable?.(item.record, this._recordIndex(item)) !== false) this._selectableKeys.set(item.index, key);
      }
    }
    const previous = preserveTreeRows ? this._bodySlots : [];
    const previousRows = preserveTreeRows ? this._windowRows : new Map<number, HTMLTableRowElement>();
    const previousSpans = preserveTreeRows && this._spanMethod ? this._spans : undefined;
    this._bodyRange = '';
    this._bodySlots = slots;
    this._rowOffsets = null;
    if (rows.length > 0) this._prepareSpans();
    this._windowRows = new Map();
    if (rows.length === 0) {
      this._table.removeAttribute('aria-rowcount');
      const row = document.createElement('tr');
      row.part.add('empty-row');
      const cell = document.createElement('td');
      cell.className = 'empty';
      cell.part.add('empty');
      cell.colSpan = this._columnCount();
      const slot = document.createElement('slot');
      slot.name = busy ? 'loading' : error ? 'error' : 'empty';
      slot.textContent = busy ? hyText(this, 'Loading…') : error ? hyText(this, 'Could not load data') : hyText(this, 'No data');
      cell.append(slot);
      row.append(cell);
      this._body.replaceChildren(row);
      this._observeWindowRows();
    } else {
      if (previous.length) this._reuseTreeRows(previous, previousRows, previousSpans);
      this._renderRowWindow();
      if (this.isConnected && this.tree && this._loadChildren) {
        for (const item of rows) {
          const key = this._itemKey(item);
          if (key !== undefined && this._treeKeys.has(key) && this._needsTreeLoad(item.record, key) && !this._treeRequests.has(key)) {
            this._requestTreeChildren(item, key);
          }
        }
      }
    }
    this._summaryRecords = records;
    this._renderSummary();
    this._syncSelection();
    this._renderPagination(view);
    return view;
  }

  private _renderSummary(): void {
    let summary = this._awaitingRows() ? null : this._summary;
    if (!summary && !this.remote && this._summaryRecords && this._summarize) {
      const records = this.tree && !Object.keys(this._filters).length ? this._treeRecords(0, true) : this._summaryRecords;
      summary = this._summarize(records.map(item => item.record));
    }
    this._foot.replaceChildren();
    if (summary) {
      const row = this._foot.insertRow();
      row.part.add('summary-row');
      for (let index = 0; index < Number(this.selectable) + Number(Boolean(this._renderExpanded)); index++) row.insertCell();
      for (const { index, span } of this._renderedColumns()) {
        if (span) { row.append(this._columnSpacer(span)); continue; }
        const column = this._visibleColumns[index]!;
        const cell = row.insertCell();
        cell.part.add('summary-cell');
        cell.textContent = String(summary[column.key] ?? '');
        this._applyColumnLayout(cell, column, index);
      }
    }
    this._positionFixed();
  }

  private _renderVisibleColumns(): void {
    if (this._spanMethod || !this._bodySlots.length) { this._render(); return; }
    this._renderHeader();
    this._syncHeaderState();
    this._scroller.toggleAttribute('data-virtual-columns', this._columnWindow !== null);
    this._rowOffsets = null;
    this._bodyRange = '';
    this._syncWindowColumns();
    this._renderRowWindow();
    this._syncWindowSelection();
    this._renderSummary();
  }

  private _syncWindowColumns(): void {
    this._rangePaintDirty = true;
    for (const [index, row] of this._windowRows) {
      const slot = this._bodySlots[index]!;
      if (slot.detail) row.cells[0]!.colSpan = this._columnCount();
      else this._syncRowColumns(row, slot.item, index);
    }
  }

  private _refreshWindow = (): void => {
    const columnsChanged = !this._resizeGesture && this._syncColumnWindow();
    if (columnsChanged) {
      this._renderHeader();
      this._syncWindowColumns();
      this._renderSummary();
    }
    const rowsChanged = this._virtualRows && this._renderRowWindow();
    if (columnsChanged || rowsChanged) this._syncWindowSelection();
    this._rangeDrag.refresh();
  };

  private _rowOffset(index: number): number {
    if (!this.estimatedRowHeight) return index * this.virtualRowHeight;
    this._rowOffsets ??= measureVirtualOffsets(this._bodySlots, ({ item, detail }) => {
      const measurement = this._rowSizes.get(item.index);
      return (measurement?.record === item.record ? measurement.sizes[Number(detail)] : undefined) ?? this.estimatedRowHeight;
    });
    return this._rowOffsets[index] ?? 0;
  }

  private _observeWindowRows(): void {
    const observer = this._rowObserver;
    if (!observer) return;
    const next = new Map<Element, { item: IndexedRecord<T>; detail: boolean }>();
    if (this._virtualRows && this.estimatedRowHeight) for (const [index, row] of this._windowRows) next.set(row, this._bodySlots[index]!);
    for (const row of this._observedRows.keys()) if (!next.has(row)) { observer.unobserve(row); this._observedRows.delete(row); }
    for (const [row, slot] of next) {
      if (!this._observedRows.has(row)) observer.observe(row, { box: 'border-box' });
      this._observedRows.set(row, slot);
    }
  }

  private _measureRows = (entries: ResizeObserverEntry[]): void => {
    if (!this._virtualRows || !this.estimatedRowHeight || !this._bodySlots.length) return;
    if (this._virtualRows) this._rowOffset(0);
    const header = this.stickyHeader ? 0 : this._head.offsetHeight;
    const scroll = this._scroller.scrollTop;
    const anchor = calculateMeasuredRange(this._rowOffsets!, 1, Math.max(0, scroll - header)).visibleStartIndex;
    const before = this._rowOffset(anchor);
    let changed = false;
    for (const entry of entries) {
      const slot = this._observedRows.get(entry.target);
      if (!slot) continue;
      const height = entry.borderBoxSize?.[0]?.blockSize ?? (entry.target as HTMLElement).offsetHeight;
      if (!height) continue;
      const key = Number(slot.detail);
      const { index, record } = slot.item;
      const measurement = this._rowSizes.get(index);
      const sizes: [number?, number?] = measurement?.record === record ? measurement.sizes : [];
      if (Math.abs((sizes[key] ?? this.estimatedRowHeight) - height) < 0.5) continue;
      sizes[key] = height;
      this._rowSizes.set(index, { record, sizes });
      changed = true;
    }
    if (changed) {
      this._rowOffsets = null;
      const adjustment = this._rowOffset(anchor) - before;
      this._refreshWindow();
      if (scroll > header && adjustment) this._scroller.scrollTop = scroll + adjustment;
    }
  };

  private _renderedColumns(): readonly { index: number; span: number }[] {
    return this._columnWindow ?? this._visibleColumns.map((_, index) => ({ index, span: 0 }));
  }

  private _columnSpacer(span: number, header = false): HTMLTableCellElement {
    const cell = document.createElement(header ? 'th' : 'td');
    cell.colSpan = span;
    cell.part.add('virtual-column-spacer');
    cell.setAttribute('aria-hidden', 'true');
    return cell;
  }

  private _syncColumnWindow(): boolean {
    if (!this.virtualColumns || this._spanMethod || this._visibleColumns.some(column => {
      const width = this._columnWidth(column);
      return column.group || width && !/^\d+(?:\.\d+)?px$/u.test(width);
    })) {
      const changed = this._columnWindow !== null;
      this._columnWindow = null;
      this._columnWindowSignature = '';
      this._table.removeAttribute('aria-colcount');
      return changed;
    }
    this._columnOffsets = measureVirtualOffsets(this._visibleColumns, column => this._columnPixels(column));
    const viewport = this._scroller.clientWidth || 600;
    const controls = Number(this.selectable) + Number(Boolean(this._renderExpanded));
    const scroll = Math.abs(this._scroller.scrollLeft) - controls * 38;
    const range = calculateMeasuredRange(this._columnOffsets, viewport, Math.max(0, scroll), 2);
    const focused = this.shadowRoot?.activeElement?.closest<HTMLElement>('[data-column-index]');
    const focusKey = focused && this._cellKeys.get(focused);
    const window: { index: number; span: number }[] = [];
    let skip = 0;
    const addSpacers = (end: number) => {
      // HTML limits a single table cell's colSpan to 1000.
      for (let index = end - skip; index < end; index += 1000) window.push({ index, span: Math.min(1000, end - index) });
      skip = 0;
    };
    for (const [index, column] of this._visibleColumns.entries()) {
      if (column.fixed || this.tree && index === 0 || column.key === focusKey || index >= range.startIndex && index < range.endIndex) {
        addSpacers(index);
        window.push({ index, span: 0 });
      } else skip++;
    }
    addSpacers(this._visibleColumns.length);
    this._table.setAttribute('aria-colcount', String(this._visibleColumns.length + controls));
    const signature = window.map(({ index, span }) => `${index}/${span}`).join(',');
    if (this._columnWindow && signature === this._columnWindowSignature) return false;
    this._columnWindow = window;
    this._columnWindowSignature = signature;
    return true;
  }

  private _reuseTreeRows(previous: typeof this._bodySlots, previousRows: Map<number, HTMLTableRowElement>, previousSpans?: Map<number, Map<number, HYTableCellSpan | null>>): void {
    const reusable = new Map<string, number>();
    for (const [index, slot] of previous.entries()) {
      if (previousRows.has(index)) reusable.set(JSON.stringify([slot.item.rowPath, slot.detail]), index);
    }
    for (const [index, slot] of this._bodySlots.entries()) {
      const oldIndex = reusable.get(JSON.stringify([slot.item.rowPath, slot.detail]));
      if (oldIndex === undefined) continue;
      const old = previous[oldIndex]!.item;
      const item = slot.item;
      if (old.record !== item.record || old.branch !== item.branch || old.forcedOpen !== item.forcedOpen) continue;
      if (previousSpans && JSON.stringify([...(previousSpans.get(oldIndex) ?? [])]) !== JSON.stringify([...(this._spans.get(index) ?? [])])) continue;
      const row = previousRows.get(oldIndex)!;
      this._rowItems.set(row, item);
      if (!slot.detail) row.dataset.index = String(item.index);
      const toggle = row.querySelector<HTMLButtonElement>('[part="tree-toggle"]');
      if (toggle && item.key !== undefined) this._syncTreeToggle(toggle, item, item.key);
      this._windowRows.set(index, row);
    }
  }

  private _renderRowWindow(): boolean {
    const count = this._bodySlots.length;
    if (!count) return false;
    const header = this._head.offsetHeight;
    const viewport = Math.max(20, (this._scroller.clientHeight || 360) - header);
    const scroll = Math.max(0, this._scroller.scrollTop - (this.stickyHeader ? 0 : header));
    this._rowOffset(0);
    const range = this._virtualRows ? this._rowOffsets
      ? calculateMeasuredRange(this._rowOffsets, viewport, scroll, 4)
      : calculateVirtualListRange(count, this.virtualRowHeight, viewport, scroll, 4)
      : { startIndex: 0, endIndex: count };
    const active = this.shadowRoot?.activeElement;
    const pinned = this._virtualRows && active ? [...this._windowRows].find(([, row]) => row.contains(active))?.[0] : undefined;
    const outside = pinned !== undefined && (pinned < range.startIndex || pinned >= range.endIndex) ? pinned : undefined;
    const signature = `${range.startIndex}:${range.endIndex}:${outside ?? ''}:${this._rowOffset(range.startIndex)}:${this._rowOffset(range.endIndex)}:${this._rowOffset(count)}`;
    if (signature === this._bodyRange) return false;
    this._bodyRange = signature;
    const focusIndex = active?.closest('tr')?.dataset.index;
    const part = active?.getAttribute('part');
    const indices = Array.from({ length: range.endIndex - range.startIndex }, (_, index) => range.startIndex + index);
    if (outside !== undefined) {
      if (outside < range.startIndex) indices.unshift(outside);
      else indices.push(outside);
    }
    const ordered: HTMLTableRowElement[] = [];
    const windowRows = new Map<number, HTMLTableRowElement>();
    const spacer = (start: number, end: number): void => {
      if (end <= start) return;
      const row = document.createElement('tr');
      row.part.add('virtual-spacer');
      row.setAttribute('aria-hidden', 'true');
      const cell = row.insertCell();
      cell.colSpan = this._columnCount();
      cell.style.height = String(this._rowOffset(end) - this._rowOffset(start)) + 'px';
      ordered.push(row);
    };
    let next = 0;
    for (const index of indices) {
      spacer(next, index);
      const slot = this._bodySlots[index]!;
      let row = this._windowRows.get(index);
      if (!row) {
        row = slot.detail ? this._createDetails(slot.item) : this._createRow(slot.item, index);
        if (this._virtualRows && !this.estimatedRowHeight) for (const cell of row.cells) this._wrapVirtualCell(cell);
      }
      if (this._virtualRows) row.setAttribute('aria-rowindex', String(index + this._head.rows.length + 1));
      if (!slot.detail) this._rangeRowSlots.set(row, index);
      windowRows.set(index, row);
      ordered.push(row);
      next = index + 1;
    }
    spacer(next, count);
    if (this._virtualRows) this._table.setAttribute('aria-rowcount', String(count + this._head.rows.length));
    else this._table.removeAttribute('aria-rowcount');
    const desired = new Set(ordered);
    for (const row of [...this._body.rows]) if (!desired.has(row)) row.remove();
    const anchor = active ? ordered.findIndex(row => row.contains(active) && row.parentNode === this._body) : -1;
    let cursor: Node | null = ordered[anchor] ?? this._body.firstChild;
    for (const row of ordered.slice(0, Math.max(0, anchor)).reverse()) {
      if (row.nextSibling !== cursor || row.parentNode !== this._body) this._body.insertBefore(row, cursor);
      cursor = row;
    }
    cursor = anchor < 0 ? this._body.firstChild : ordered[anchor]!.nextSibling;
    for (const row of ordered.slice(anchor + 1)) {
      if (row !== cursor) this._body.insertBefore(row, cursor);
      cursor = row.nextSibling;
    }
    this._windowRows = windowRows;
    this._rangePaintDirty = true;
    this._observeWindowRows();
    if (active && !active.isConnected && focusIndex !== undefined && part) {
      const row = [...this._body.rows].find(row => row.dataset.index === focusIndex);
      [...(row?.querySelectorAll<HTMLElement>('[part]') ?? [])].find(element => element.getAttribute('part') === part)?.focus({ preventScroll: true });
    }
    return true;
  }

  private _createDetails(item: IndexedRecord<T>): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.part.add('expanded-row');
    const cell = row.insertCell();
    cell.colSpan = this._columnCount();
    cell.className = 'expanded';
    cell.part.add('expanded-content');
    const content = this._renderExpanded?.(item.record, this._recordIndex(item));
    if (content instanceof Node) cell.append(content);
    else cell.textContent = content ?? '';
    return row;
  }

  private _prepareSpans(): void {
    this._spans = new Map();
    const method = this._spanMethod;
    const previousMerges = this._rangeMerges;
    this._rangeMerges = [];
    if (!method) return;
    const details = this._bodySlots.flatMap((slot, index) => slot.detail ? [index] : []);
    let rowIndex = 0;
    let detailIndex = 0;
    for (const [slotIndex, slot] of this._bodySlots.entries()) {
      if (slot.detail) { detailIndex++; continue; }
      const cells = this._spanRow(slotIndex);
      const end = details[detailIndex] ?? this._bodySlots.length;
      for (const [columnIndex, column] of this._visibleColumns.entries()) {
        if (cells.has(columnIndex)) continue;
        const span = method({ record: slot.item.record, column, rowIndex, columnIndex });
        if (!span) continue;
        let rows = Math.min(end - slotIndex, finiteInteger(span.rowSpan, 1, 0));
        let cols = Math.min(this._visibleColumns.length - columnIndex, finiteInteger(span.colSpan, 1, 0));
        if (this.tree && columnIndex === 0) {
          if (slot.item.branch && this._itemKey(slot.item) !== undefined) { rows = Math.max(1, rows); cols = Math.max(1, cols); }
          for (let next = slotIndex + 1; next < slotIndex + rows; next++) {
            const item = this._bodySlots[next]!.item;
            if (item.branch && this._itemKey(item) !== undefined) { rows = next - slotIndex; break; }
          }
        }
        if (!rows || !cols) { cells.set(columnIndex, null); continue; }
        let width = 0;
        while (width < cols && this._visibleColumns[columnIndex + width]?.fixed === column.fixed) {
          const overlap = Array.from({ length: rows }, (_, index) => slotIndex + index)
            .some(index => this._spans.get(index)?.has(columnIndex + width));
          if (overlap) break;
          width++;
        }
        if (!width) continue;
        cells.set(columnIndex, { rowSpan: rows, colSpan: width });
        if (rows > 1 || width > 1) this._rangeMerges.push({
          rowStart: slotIndex, rowEnd: slotIndex + rows - 1, columnStart: columnIndex, columnEnd: columnIndex + width - 1,
        });
        for (let row = slotIndex; row < slotIndex + rows; row++) {
          const occupied = this._spanRow(row);
          for (let col = columnIndex; col < columnIndex + width; col++) {
            if (row !== slotIndex || col !== columnIndex) occupied.set(col, null);
          }
        }
      }
      rowIndex++;
    }
    if (this.rangeSelectable && (previousMerges.length !== this._rangeMerges.length ||
        this._rangeMerges.some((merge, index) => !sameTableRange(merge, previousMerges[index]!)))) this._resetRangeSelection(true);
  }

  private _spanRow(index: number): Map<number, HYTableCellSpan | null> {
    let row = this._spans.get(index);
    if (!row) { row = new Map(); this._spans.set(index, row); }
    return row;
  }

  private _createRow(item: IndexedRecord<T>, slot: number): HTMLTableRowElement {
    const row = document.createElement('tr');
    this._rowItems.set(row, item);
    row.part.add('row');
    row.dataset.index = String(item.index);
    row.toggleAttribute('data-current', this._itemKey(item) === this._currentRowKey);
    applyTableProps(row, this._rowProps?.(item.record, this._recordIndex(item)));
    if (item.depth !== undefined) row.dataset.depth = String(item.depth);
    row.addEventListener('click', () => {
      const current = this._rowItems.get(row)!;
      const { record, rowPath } = current;
      const key = this._itemKey(current);
      if (this.highlightCurrentRow && key !== undefined && key !== this.currentRowKey) {
        this.currentRowKey = key;
        this.dispatchEvent(new CustomEvent('current-row-change', { detail: { key, record }, bubbles: true, composed: true }));
      }
      this.dispatchEvent(new CustomEvent<HYTableRowClickDetail<T>>('row-click', {
        bubbles: true, composed: true, detail: { record, index: this._recordIndex(current), ...(rowPath ? { rowPath: [...rowPath] } : {}) },
      }));
    });
    for (const [native, custom] of [['dblclick', 'row-double-click'], ['contextmenu', 'row-context-menu']] as const) {
      row.addEventListener(native, originalEvent => {
        const current = this._rowItems.get(row)!;
        const detail: HYTableRowEventDetail<T> = { record: current.record, index: this._recordIndex(current), originalEvent,
          ...(current.rowPath ? { rowPath: [...current.rowPath] } : {}) };
        if (!this.dispatchEvent(new CustomEvent(custom, { detail, bubbles: true, composed: true, cancelable: true }))) originalEvent.preventDefault();
      });
    }
    const key = this._itemKey(item);
    if (this.selectable) {
      const cell = this._controlCell();
      const control = this._selector(hyText(this, 'Select row {0}', key ?? item.index + 1));
      if (this.selectionMode === 'single') { control.type = 'radio'; control.name = 'selection'; }
      control.part.add('select-row');
      control.disabled = this.loading || !this._selectableKeys.has(item.index);
      control.addEventListener('change', () => {
        if (key === undefined || control.disabled) return;
        if (this.selectionMode === 'single') this._selected.clear();
        if (control.checked) this._selected.add(key);
        else this._selected.delete(key);
        this._notifySelection();
      });
      cell.append(control); row.append(cell);
    }
    if (this._renderExpanded) {
      const cell = this._controlCell();
      const button = document.createElement('button'); button.type = 'button';
      button.part.add('expand-row');
      const expanded = key !== undefined && this._expanded.has(key);
      button.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} row ${key ?? item.index + 1}`);
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? '−' : '+';
      button.disabled = key === undefined;
      button.addEventListener('click', event => {
        event.stopPropagation();
        if (key === undefined) return;
        if (expanded) this._expanded.delete(key); else this._expanded.add(key);
        this._renderBodyAndPagination();
        this._body.querySelector<HTMLButtonElement>(`tr[data-index="${this._rowItems.get(row)!.index}"] [part="expand-row"]`)?.focus();
        this.dispatchEvent(new CustomEvent('expanded-change', { bubbles: true, composed: true, detail: { expandedRowKeys: this.expandedRowKeys } }));
      });
      cell.append(button); row.append(cell);
    }
    this._syncRowColumns(row, item, slot);
    return row;
  }

  private _wrapVirtualCell(cell: HTMLTableCellElement): void {
    const wrap = document.createElement('div');
    wrap.className = 'virtual-cell';
    wrap.style.height = String(this.virtualRowHeight) + 'px';
    wrap.style.lineHeight = wrap.style.height;
    wrap.append(...cell.childNodes);
    cell.style.paddingBlock = '0';
    cell.style.borderBlockWidth = '0';
    cell.append(wrap);
  }

  private _syncRowColumns(row: HTMLTableRowElement, item: IndexedRecord<T>, slot: number): void {
    const controls = Number(this.selectable) + Number(Boolean(this._renderExpanded));
    const cells = [...row.cells].slice(controls);
    const byKey = new Map(cells.map(cell => [this._cellKeys.get(cell), cell]));
    const desired: HTMLTableCellElement[] = [];
    for (const { index, span } of this._renderedColumns()) {
      const column = this._visibleColumns[index];
      const candidate = !span && column ? byKey.get(column.key) : undefined;
      const existing = item.depth !== undefined && candidate && (candidate.dataset.columnIndex === '0') !== (index === 0) ? undefined : candidate;
      const cell = existing ?? (span ? this._columnSpacer(span) : this._createColumnCell(row, item, slot, index));
      if (!cell) continue;
      if (existing && column) {
        cell.dataset.columnIndex = String(index);
        if (this._columnWindow) cell.setAttribute('aria-colindex', String(index + controls + 1));
        else cell.removeAttribute('aria-colindex');
        if (column.fixed) this._pinColumn(cell, column.fixed, index);
      }
      if (!existing && row.isConnected && this._virtualRows && !this.estimatedRowHeight) this._wrapVirtualCell(cell);
      desired.push(cell);
    }
    const keep = new Set(desired);
    for (const cell of cells) if (!keep.has(cell)) cell.remove();
    let cursor: ChildNode | null = row.cells[controls] ?? null;
    for (const cell of desired) {
      if (cell !== cursor) row.insertBefore(cell, cursor);
      cursor = cell.nextSibling;
    }
  }

  private _createColumnCell(row: HTMLTableRowElement, item: IndexedRecord<T>, slot: number, index: number): HTMLTableCellElement | null {
    const key = this._itemKey(item);
    const column = this._visibleColumns[index]!;
    const span = this._spans.get(slot)?.get(index);
    if (span === null) return null;
    const cell = document.createElement('td');
    this._cellKeys.set(cell, column.key);
    cell.part.add('cell', `cell-${partToken(column.key)}`);
    cell.dataset.columnIndex = String(index);
    this._applyColumnLayout(cell, column, index);
    applyTableProps(cell, this._cellProps?.({ record: item.record, column, rowIndex: this._recordIndex(item), columnIndex: index }));
    if (span?.rowSpan) cell.rowSpan = span.rowSpan;
    if (span?.colSpan) cell.colSpan = span.colSpan;
    if (column.fixed === 'end' && span?.colSpan && span.colSpan > 1) this._pinColumn(cell, 'end', index + span.colSpan - 1);
    if (index === 0 && item.depth !== undefined) {
      cell.style.paddingInlineStart = 'calc(var(--hy-table-cell-padding-inline, 10px) + ' + item.depth + ' * var(--hy-table-tree-indent, 1.25em))';
      if (item.branch && key !== undefined) cell.append(this._treeToggle(row, item, key));
    }
    const value = readValue(item.record, column.dataIndex ?? column.key);
    const content = column.render ? column.render(value, item.record, this._recordIndex(item)) : value;
    let container: HTMLElement = cell;
    if (column.overflowTooltip === true || column.overflowTooltip === 'body') {
      const label = document.createElement('span');
      label.className = 'overflow-label';
      label.setAttribute('data-overflow-label', '');
      if (cell.childElementCount) {
        const layout = document.createElement('div'); layout.className = 'overflow-tree';
        layout.append(...cell.childNodes, label); cell.append(layout);
      } else cell.append(label);
      container = label;
    }
    if (content instanceof Node) container.append(content);
    else container.append(content == null ? '' : String(content));
    return cell;
  }

  private _key(record: T): HYTableRowKey | undefined {
    const key = typeof this._rowKey === 'function' ? this._rowKey(record) : readValue(record, this._rowKey);
    return typeof key === 'string' || typeof key === 'number' && Number.isFinite(key) ? key : undefined;
  }
  private _itemKey(item: IndexedRecord<T>): HYTableRowKey | undefined {
    return item.rowPath ? item.key : this._key(item.record);
  }
  private _recordIndex(item: IndexedRecord<T>): number {
    return this.remote && item.rowPath ? item.rowPath[0]! : item.index;
  }
  private _treeToggle(row: HTMLTableRowElement, item: IndexedRecord<T>, key: HYTableRowKey): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button'; button.part.add('tree-toggle');
    this._syncTreeToggle(button, item, key);
    button.addEventListener('click', event => {
      event.stopPropagation();
      const index = this._rowItems.get(row)!.index;
      const keys = new Set(this._treeKeys);
      if (keys.has(key)) keys.delete(key);
      else keys.add(key);
      this.expandedTreeKeys = [...keys];
      this._body.querySelector<HTMLButtonElement>('tr[data-index="' + index + '"] [part="tree-toggle"]')?.focus({ preventScroll: true });
      this._notifyTree();
    });
    return button;
  }

  private _syncTreeToggle(button: HTMLButtonElement, item: IndexedRecord<T>, key: HYTableRowKey): void {
    const expanded = this._treeKeys.has(key) || Boolean(item.forcedOpen);
    const symbol = expanded ? '−' : '+';
    if (button.textContent !== symbol) button.textContent = symbol;
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', hyText(this, expanded ? 'Collapse row' : 'Expand row') + ' ' + key);
    if (this._treeRequests.has(key)) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
    button.disabled = Boolean(item.forcedOpen);
  }

  private _notifyTree(): void {
    this.dispatchEvent(new CustomEvent<HYTableTreeExpandDetail>('tree-expand-change', {
      detail: { expandedTreeKeys: this.expandedTreeKeys }, bubbles: true, composed: true,
    }));
  }

  private _needsTreeLoad(record: T, key: HYTableRowKey): boolean {
    return Boolean(this._loadChildren && !this._loadedChildren.has(key) && readValue(record, this._hasChildrenKey) && !this._children(record, key).length);
  }

  private _children(record: T, key: HYTableRowKey | undefined): readonly T[] {
    const raw = readValue(record, this._childrenKey);
    if (Array.isArray(raw) && raw.length) return raw;
    return (key === undefined ? undefined : this._loadedChildren.get(key)) ?? [];
  }

  private _requestTreeChildren(item: IndexedRecord<T>, key: HYTableRowKey): void {
    const provider = this._loadChildren;
    if (!provider) return;
    const { record, index } = item;
    const request = new AbortController();
    this._treeRequests.set(key, request);
    const button = [...this._body.rows].find(row => row.dataset.index === String(index))?.querySelector('[part="tree-toggle"]');
    button?.setAttribute('aria-busy', 'true');
    const finish = (outcome: { children: readonly T[] } | { error: unknown }): void => {
      if (this._treeRequests.get(key) !== request) return;
      this._treeRequests.delete(key);
      if ('children' in outcome) {
        this._loadedChildren.set(key, [...outcome.children]);
        this._treeIndex = null;
      } else this._treeKeys.delete(key);
      this._renderBodyAndPagination(undefined, true);
      if ('error' in outcome) {
        this._notifyTree();
        this.dispatchEvent(new CustomEvent('tree-load-error', { detail: { key, record, error: outcome.error }, bubbles: true, composed: true }));
      }
    };
    void Promise.resolve().then(() => request.signal.aborted ? [] : provider(record, request.signal)).then(children => {
      if (Array.isArray(children) && children.every(child => child && typeof child === 'object' && !Array.isArray(child))) finish({ children });
      else finish({ error: new TypeError('Tree loader must return an array of records.') });
    }, (error: unknown) => finish({ error }));
  }

  private _abortTreeLoads(): void {
    for (const request of this._treeRequests.values()) request.abort();
    this._treeRequests.clear();
  }

  private _resetTreeData(): void {
    this._abortTreeLoads();
    this._loadedChildren.clear();
    this._treeIndex = null;
    this._treeIndices.clear();
  }
  private _controlCell(header = false): HTMLTableCellElement {
    const cell = document.createElement(header ? 'th' : 'td');
    if (header) cell.scope = 'col';
    cell.className = 'row-control';
    return cell;
  }
  private _columnCount(): number { return Math.max(1, this._visibleColumns.length + Number(this.selectable) + Number(Boolean(this._renderExpanded))); }
  private _selector(label: string): HTMLInputElement {
    const input = document.createElement('input'); input.type = 'checkbox';
    input.setAttribute('aria-label', label); input.addEventListener('click', event => event.stopPropagation());
    return input;
  }

  private _startRangeSelection = (event: PointerEvent): void => {
    this._rangeSuppressClick = false;
    if (!this.rangeSelectable) return;
    if (event.button !== 0 || event.defaultPrevented || event.pointerType === 'touch' || this._table.getAttribute('aria-busy') === 'true' || !this._bodySlots.length) return;
    const path = event.composedPath();
    if (path.find(node => node instanceof HYTable) !== this ||
        !dragTargetAllowed(event, this._scroller, '', `${HY_DRAG_CANCEL},summary,[role="button"],[role="textbox"],[draggable="true"],[data-no-select]`)) return;
    const cell = path.find((node): node is HTMLTableCellElement => node instanceof HTMLTableCellElement);
    const mode = this.rangeSelectionMode;
    const anchor = this._rangePoint(cell, mode);
    if (!anchor) return;
    const axes = { x: mode !== 'row', y: mode !== 'column' };
    let cached: { bounds: TableRangeBounds; expanded: TableRangeBounds } | undefined;
    const expand = (bounds: TableRangeBounds): TableRangeBounds => {
      if (cached && sameTableRange(cached.bounds, bounds)) return cached.expanded;
      const expanded = expandTableRange(bounds, axes, this._rangeMerges);
      cached = { bounds, expanded };
      return expanded;
    };
    const tracking = this._rangeDrag.start(event, anchor, axes, {
      canStart: () => {
        if (!this.isConnected || !this.rangeSelectable || mode !== this.rangeSelectionMode) return false;
        this._scroller.setAttribute('data-range-selecting', '');
        return true;
      },
      hit: (x, y) => this._rangePointAt(x, y, mode),
      scrolled: this._refreshWindow,
      preview: bounds => { this._rangePreview = expand(bounds); this._syncRangeHighlight(); },
      end: bounds => {
        this._scroller.removeAttribute('data-range-selecting');
        this._rangeSuppressClick = this.isConnected;
        this._rangePreview = null;
        if (bounds) this._rangeBounds = expand(bounds);
        this._syncRangeHighlight();
        if (bounds) this._emitRangeSelection();
      },
    });
    if (tracking) event.preventDefault();
  };

  private _rangePoint(cell: HTMLTableCellElement | undefined, mode: HYTableRangeSelectionMode, allowRowControl = false): TableRangePoint | null {
    if (!cell) return null;
    const row = cell.parentElement as HTMLTableRowElement;
    const position = this._rangeRowSlots.get(row);
    const column = this._cellKeys.has(cell) ? Number(cell.dataset.columnIndex) : -1;
    if (mode === 'column' && cell.tagName === 'TH' && column >= 0 && row.parentElement === this._head) {
      return { row: 0, column, rowSpan: 1, columnSpan: cell.colSpan };
    }
    if (position === undefined || row.parentElement !== this._body) return null;
    if (!(column >= 0) && !(mode === 'row' && allowRowControl)) return null;
    return { row: position, column: Math.max(0, column), rowSpan: cell.rowSpan, columnSpan: cell.colSpan };
  }

  private _rangePointAt(x: number, y: number, mode: HYTableRangeSelectionMode): TableRangePoint | null {
    const scroll = dragViewportGeometry(this._scroller);
    const table = this._table.getBoundingClientRect();
    const target = mode === 'column' ? table : this._body.getBoundingClientRect();
    const headerBottom = mode !== 'column' && this.stickyHeader ? this._head.getBoundingClientRect().bottom : scroll.top;
    const viewport = this.ownerDocument.documentElement;
    const left = Math.max(0, scroll.left, table.left) + 1;
    const right = Math.min(scroll.right, table.right, viewport.clientWidth) - 1;
    const top = Math.max(0, scroll.top, headerBottom, target.top) + 1;
    const bottom = Math.min(scroll.bottom, target.bottom, viewport.clientHeight) - 1;
    if (left > right || top > bottom) return null;
    const clientX = Math.max(left, Math.min(right, x));
    const clientY = Math.max(top, Math.min(bottom, y));
    const hit = (hitX: number, hitY: number): TableRangePoint | null => {
      const cell = this.shadowRoot?.elementFromPoint(hitX, hitY)?.closest<HTMLTableCellElement>('td,th') ?? undefined;
      return this._rangePoint(cell, mode, true);
    };
    const point = hit(clientX, clientY);
    if (point || (clientX > left && clientX < right && clientY > top && clientY < bottom)) return point;
    // Rounded scroller corners and overlay scrollbars can cover the clamped point.
    const inset = (position: number, start: number, end: number, distance: number): number => {
      if (position === start) return Math.min(start + distance, (start + end) / 2);
      if (position === end) return Math.max(end - distance, (start + end) / 2);
      return position;
    };
    for (const distance of [4, 12]) {
      const inner = hit(inset(clientX, left, right, distance * scroll.scaleX), inset(clientY, top, bottom, distance * scroll.scaleY));
      if (inner) return inner;
    }
    return null;
  }

  private _syncRangeHighlight(): void {
    const bounds = this._rangePreview ?? this._rangeBounds;
    if (!bounds && !this._rangePainted) return;
    if (!this._rangePaintDirty && sameTableRange(bounds, this._rangePainted)) return;
    this._rangePaintDirty = false;
    this._rangePainted = bounds;
    const mode = this.rangeSelectionMode;
    const includesColumn = (cell: HTMLTableCellElement): boolean => {
      if (!bounds || !this._cellKeys.has(cell)) return false;
      const first = Number(cell.dataset.columnIndex);
      return first <= bounds.columnEnd && first + cell.colSpan - 1 >= bounds.columnStart;
    };
    for (const cell of this._head.querySelectorAll<HTMLTableCellElement>('th[data-column-index]')) {
      cell.toggleAttribute('data-range-selected', mode === 'column' && includesColumn(cell));
    }
    for (const [index, row] of this._windowRows) {
      if (this._bodySlots[index]?.detail) continue;
      const inside = Boolean(bounds && index >= bounds.rowStart && index <= bounds.rowEnd);
      row.toggleAttribute('data-range-row', mode === 'row' && inside);
      for (const cell of row.cells) {
        const intersects = Boolean(bounds && index <= bounds.rowEnd && index + cell.rowSpan - 1 >= bounds.rowStart);
        cell.toggleAttribute('data-range-selected', mode !== 'row' && (mode === 'column' || intersects) && includesColumn(cell));
      }
    }
  }

  private _clearNativeTableSelection(): void {
    const selection = this.ownerDocument.getSelection();
    const root = this.shadowRoot;
    if (!selection || !root) return;
    const range = selection.getComposedRanges?.({ shadowRoots: [root] })[0];
    if (range?.collapsed ?? selection.isCollapsed) return;
    const inTableText = (node: Node | null): boolean => {
      const element = node instanceof Element ? node : node?.parentElement;
      return Boolean(element && this._table.contains(element) && !element.closest(TABLE_TEXT_SELECTION_TARGETS));
    };
    if (inTableText(range?.startContainer ?? selection.anchorNode) && inTableText(range?.endContainer ?? selection.focusNode)) {
      selection.removeAllRanges();
    }
  }

  private _resetRangeSelection(deferEvent: boolean): void {
    const hadSelection = this._rangeBounds !== null;
    this._rangeBounds = null;
    this._rangeDrag.cancel();
    this._syncRangeHighlight();
    if (!hadSelection) return;
    if (deferEvent) queueMicrotask(() => { if (!this._rangeBounds && this.isConnected) this._emitRangeSelection(); });
    else this._emitRangeSelection();
  }

  private _emitRangeSelection(): void {
    const detail = { selection: this.rangeSelection };
    this.dispatchEvent(new CustomEvent<HYTableRangeSelectionChangeDetail>('range-selection-change', { detail, bubbles: true, composed: true }));
  }

  private _syncSelection(): void {
    const selection = this._head.querySelector<HTMLInputElement>('[part="select-page"]');
    if (selection) {
      let count = 0;
      for (const key of this._selectableKeys.values()) if (this._selected.has(key)) count++;
      const size = this._selectableKeys.size;
      selection.disabled = !size || this.loading;
      selection.checked = count > 0 && count === size;
      selection.indeterminate = count > 0 && count < size;
    }
    this._syncWindowSelection();
  }
  private _syncWindowSelection(): void {
    this._syncRangeHighlight();
    if (!this.selectable) return;
    for (const [index, row] of this._windowRows) {
      const slot = this._bodySlots[index]!;
      if (slot.detail) continue;
      const key = this._key(slot.item.record);
      const selected = key !== undefined && this._selected.has(key);
      row.toggleAttribute('data-selected', selected);
      const checkbox = row.querySelector<HTMLInputElement>('[part="select-row"]');
      if (checkbox) checkbox.checked = selected;
    }
  }
  private _notifySelection(): void {
    this._syncSelection();
    this.dispatchEvent(new CustomEvent<HYTableSelectionChangeDetail>('selection-change', {
      bubbles: true, composed: true, detail: { selectedRowKeys: this.selectedRowKeys },
    }));
  }

  private _renderPagination(view = this._view()): void {
    this._pagination.update({
      page: this._page, pageSize: this._pageSize, total: view.total,
      pageSizeOptions: this._pageSizeOptions, label: hyText(this, 'Table pagination'),
      hidden: !this.pagination, showSizeChanger: true,
    });
  }

  private _processedRecords(): IndexedRecord<T>[] {
    if (this.remote) {
      if (this._awaitingRows()) return [];
      const offset = this.pagination ? (this._page - 1) * this._pageSize : 0;
      if (this.tree) return this._treeRecords(offset);
      return this._dataSource.map((record, index) => ({ record, index: offset + index }));
    }
    if (this.tree) return this._treeRecords();
    const match = this._filterPredicate();
    const records = this._dataSource.map((record, index) => ({ record, index })).filter(item => match(item.record));
    if (this._sorts.length) records.sort(this._recordComparator());
    return records;
  }

  private _filterPredicate(): (record: T) => boolean {
    const filters = this._columns.flatMap(column => {
      const values = this._filters[column.key];
      return values?.length ? [{ column, values }] : [];
    });
    return record => filters.every(({ column, values }) => {
      if (column.filter) return values.some(value => column.filter!(value, record));
      const actual = String(readValue(record, column.dataIndex ?? column.key) ?? '');
      return column.filterOptions ? values.includes(actual) : values.some(value => actual.toLocaleLowerCase().includes(value.toLocaleLowerCase()));
    });
  }

  private _recordComparator(): (left: IndexedRecord<T>, right: IndexedRecord<T>) => number {
    const sorts = this._sorts.map(sort => ({ column: this._columns.find(column => column.key === sort.key)!, direction: sort.direction }));
    return (left, right) => {
      for (const { column, direction } of sorts) {
        const compared = column.sorter
          ? column.sorter(left.record, right.record)
          : defaultCompare(
            readValue(left.record, column.dataIndex ?? column.key),
            readValue(right.record, column.dataIndex ?? column.key),
          );
        if (compared) return direction === 'asc' ? compared : -compared;
      }
      return left.index - right.index;
    };
  }

  private _getTreeIndex(): { roots: readonly TreeRecord<T>[]; total: number } {
    if (this._treeIndex) return this._treeIndex;
    const path = new Set<T>();
    let total = 0;
    const walk = (records: readonly T[], parent: readonly number[]): TreeRecord<T>[] => {
      if (parent.length > 64) return [];
      const siblings: TreeRecord<T>[] = [];
      for (const [position, record] of records.entries()) {
        if (!record || typeof record !== 'object' || path.has(record)) continue;
        const key = this._key(record);
        const rowPath = [...parent, position];
        const positionKey = rowPath.join('.');
        const index = this._treeIndices.get(positionKey) ?? this._treeIndices.size;
        this._treeIndices.set(positionKey, index);
        total++;
        const children = this._children(record, key);
        path.add(record);
        const descendants = walk(children, rowPath);
        path.delete(record);
        const lazy = key !== undefined && this._needsTreeLoad(record, key);
        siblings.push({ record, index, depth: parent.length, key, rowPath, lazy, branch: lazy || descendants.length > 0, children: descendants });
      }
      return siblings;
    };
    const roots = walk(this._dataSource, []);
    this._treeIndex = { roots, total };
    return this._treeIndex;
  }

  private _treeRecords(offset = 0, includeCollapsed = false): IndexedRecord<T>[] {
    const filtering = !this.remote && Object.keys(this._filters).length > 0;
    const sort = !this.remote && this._sorts.length ? this._recordComparator() : null;
    const matches = filtering ? this._filterPredicate() : null;
    const filter = (records: readonly TreeRecord<T>[]): TreeRecord<T>[] => records.flatMap(item => {
      const children = filter(item.children);
      if (!children.length && !matches?.(item.record)) return [];
      return [{ ...item, branch: item.lazy || children.length > 0, forcedOpen: children.length > 0, children }];
    });
    const flattened: IndexedRecord<T>[] = [];
    const flatten = (records: readonly TreeRecord<T>[]): void => {
      for (const { children, lazy: _lazy, ...item } of sort ? [...records].sort(sort) : records) {
        if (offset) {
          item.index += offset;
          item.rowPath = [offset + item.rowPath[0]!, ...item.rowPath.slice(1)];
        }
        flattened.push(item);
        if (includeCollapsed || item.forcedOpen || item.key === undefined || this._treeKeys.has(item.key)) flatten(children);
      }
    };
    const { roots } = this._getTreeIndex();
    flatten(filtering ? filter(roots) : roots);
    return flattened;
  }

  private _visibleRecords(records = this._processedRecords()): IndexedRecord<T>[] {
    if (!this.pagination || this.remote) return records;
    const start = (this._page - 1) * this._pageSize;
    return records.slice(start, start + this._pageSize);
  }

  private _clampPage(pageCount: number): void {
    const next = Math.min(pageCount, Math.max(1, this._page));
    if (next !== this._page) {
      this._page = next;
      this._reflectNumber('page', next);
    }
  }

  private _pageCount(total: number): number { return this.pagination ? Math.max(1, Math.ceil(total / this._pageSize)) : 1; }

  private _view(records = this._processedRecords(), total = this.remote ? this.total : records.length): TableView<T> {
    return { rows: this._visibleRecords(records), total, pageCount: this._pageCount(total) };
  }

  private _queryKey(): string {
    return JSON.stringify([this._page, this._pageSize, this.pagination, this._sorts, Object.entries(this._filters).sort().map(([key, values]) => [key, [...values].sort()])]);
  }

  private _awaitingRows(): boolean {
    return this.remote && (this._dataProvider !== null || this._committedQuery !== null) && this._committedQuery !== this._queryKey();
  }

  private _cancelQuery(): void {
    const request = this._queryRequest;
    this._queryRequest = null;
    request?.controller.abort();
  }

  private _syncQuery(): void {
    const provider = this._dataProvider;
    if (!provider || !this.isConnected) return;
    const key = this._queryKey();
    if (this._queryRequest?.key === key) return;
    this._cancelQuery();
    if (key === this._committedQuery || key === this._failedQuery) return;
    this._failedQuery = null;
    const query: HYTableQuery = {
      page: this._page, pageSize: this._pageSize, pagination: this.pagination, sorts: this.sorts, filterValues: this.filterValues,
    };
    const request = { key, controller: new AbortController() };
    this._queryRequest = request;
    queueMicrotask(async () => {
      if (this._queryRequest !== request) return;
      let result: HYTablePage<T>;
      try {
        result = await provider(query, request.controller.signal);
        if (this._queryRequest !== request) return;
        if (!Array.isArray(result?.rows) || !Number.isFinite(result.total) || result.total < 0) {
          throw new TypeError('Expected a page with rows and a nonnegative total.');
        }
      }
      catch (error) {
        if (this._queryRequest !== request) return;
        this._queryRequest = null;
        this._failedQuery = key;
        this._renderBodyAndPagination();
        this.dispatchEvent(new CustomEvent<HYTableDataErrorDetail>('data-error', { bubbles: true, composed: true, detail: { query, error } }));
        return;
      }
      if (this._queryRequest !== request) return;
      this._queryRequest = null;
      const total = finiteInteger(result.total, 0, 0);
      this._reflecting = true;
      this.setAttribute('total', String(total));
      this._reflecting = false;
      this._clampPage(this._pageCount(total));
      if (key === this._queryKey()) {
        this._resetTreeData();
        this._rowSizes.clear();
        this._dataSource = [...result.rows];
        this._committedQuery = key;
      } else this._committedQuery = null;
      this._renderBodyAndPagination();
    });
  }

  private _columnMinWidth(column: HYTableColumn<T>): number { return finiteInteger(column.minWidth ?? 48, 48, 24); }
  private _columnWidth(column: HYTableColumn<T>): string {
    const width = this._columnWidths.get(column.key) ?? column.width;
    return typeof width === 'number' ? `${width}px` : width ?? '';
  }
  private _columnPixels(column: HYTableColumn<T>): number {
    const width = this._columnWidths.get(column.key) ?? column.width;
    const pixels = typeof width === 'number' ? width : typeof width === 'string' && /^\d+(?:\.\d+)?px$/u.test(width) ? Number.parseFloat(width) : 144;
    return Math.max(this._columnMinWidth(column), Number.isFinite(pixels) ? pixels : 144);
  }
  private _updateColumnWidths(): void {
    const controls = Number(this.selectable) + Number(Boolean(this._renderExpanded));
    const locked = this._visibleColumns.length > 0 && this._visibleColumns.every(column => this._columnWidths.has(column.key));
    this._table.style.width = this._columnWindow ? `${this._visibleColumns.reduce((total, column) => total + this._columnPixels(column), controls * 38)}px`
      : locked ? `${this._visibleColumns.reduce((total, column) => total + this._columnWidths.get(column.key)!, controls * 38)}px` : '';
    this._table.style.tableLayout = locked || this._columnWindow ? 'fixed' : '';
    for (const [index, column] of this._visibleColumns.entries()) {
      const element = this._colgroup.children[index + controls] as HTMLElement | undefined;
      if (element) element.style.width = this._columnWindow ? `${this._columnPixels(column)}px` : this._columnWidth(column);
    }
    this._positionFixed();
  }
  private _columnResizeHandle(column: HYTableColumn<T>, header: HTMLElement): HTMLButtonElement {
    const handle = document.createElement('button');
    this._resizeKeys.set(handle, column.key);
    handle.type = 'button'; handle.className = 'resize-handle'; handle.part.add('column-resize');
    handle.setAttribute('aria-label', hyText(this, 'Resize column {0}', column.title));
    const snapshot = () => Object.fromEntries([...this._head.querySelectorAll<HTMLElement>('[data-column-index]')].map(cell =>
      [this._visibleColumns[Number(cell.dataset.columnIndex)]!.key, cell.getBoundingClientRect().width]));
    const commit = () => this.dispatchEvent(new CustomEvent<HYTableColumnResizeDetail>('column-resize', {
      bubbles: true, composed: true, detail: { key: column.key, width: this._columnWidths.get(column.key)!, widths: this.columnWidths },
    }));
    const sign = () => getComputedStyle(header).direction === 'rtl' ? -1 : 1;
    handle.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const widths = snapshot();
      this.columnWidths = { ...this.columnWidths, ...widths, [column.key]: widths[column.key]! + (event.key === 'ArrowRight' ? 8 : -8) * sign() };
      commit();
    });
    handle.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      this._resizeGesture?.abort();
      const controller = new AbortController();
      this._resizeGesture = controller;
      const options = { signal: controller.signal };
      const widths = snapshot();
      const original = this.columnWidths;
      const start = event.clientX;
      const direction = sign();
      let moved = false;
      handle.setPointerCapture(event.pointerId);
      controller.signal.addEventListener('abort', () => {
        if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      }, { once: true });
      handle.addEventListener('pointermove', move => {
        if (event.pointerId !== move.pointerId || move.clientX === start && !moved) return;
        moved = true;
        this.columnWidths = { ...original, ...widths, [column.key]: widths[column.key]! + (move.clientX - start) * direction };
      }, options);
      handle.addEventListener('pointerup', end => {
        if (end.pointerId !== event.pointerId) return;
        controller.abort();
        this._resizeGesture = null;
        this._refreshWindow();
        if (moved) commit();
      }, options);
      handle.addEventListener('lostpointercapture', end => {
        if (end.pointerId !== event.pointerId) return;
        controller.abort();
        this._resizeGesture = null;
        if (moved) this.columnWidths = original;
        else this._refreshWindow();
      }, options);
    });
    return handle;
  }
  private _updateOverflowTooltip = (event: Event): void => {
    const target = event.target instanceof Element ? event.target.closest('th,td') : null;
    const label = target?.querySelector<HTMLElement>('[data-overflow-label]');
    if (label && target instanceof HTMLElement) target.title = label.scrollWidth > label.clientWidth ? label.textContent?.trim() ?? '' : '';
  };

  private _applyColumnLayout(element: HTMLElement, column: HYTableColumn<T>, index: number): void {
    element.style.textAlign = column.align ?? 'start';
    if (this._columnWindow) element.setAttribute('aria-colindex', String(index + Number(this.selectable) + Number(Boolean(this._renderExpanded)) + 1));
    if (column.fixed) this._pinColumn(element, column.fixed, index);
  }

  private _pinColumn(element: HTMLElement, side: 'start' | 'end', index: number): void {
    element.classList.add('pinned');
    element.style.setProperty(`inset-inline-${side}`, `var(--_fixed-${index}, 0px)`);
  }

  private _positionFixed = (): void => {
    if (!this._visibleColumns.some(column => column.fixed)) return;
    const headers = new Map([...this._head.querySelectorAll<HTMLTableCellElement>('[data-column-index]')].map(cell => [Number(cell.dataset.columnIndex), cell]));
    for (const side of ['start', 'end'] as const) {
      let offset = 0;
      const indices = this._visibleColumns.map((_, index) => index);
      if (side === 'end') indices.reverse();
      for (const index of indices) {
        if (this._visibleColumns[index]?.fixed !== side) continue;
        this._table.style.setProperty(`--_fixed-${index}`, `${offset}px`);
        offset += headers.get(index)?.getBoundingClientRect().width ?? 0;
      }
    }
  };

  private _reflectNumber(name: 'page' | 'page-size', value: number): void {
    const text = String(value);
    if (this.getAttribute(name) === text) return;
    this._reflecting = true;
    this.setAttribute(name, text);
    this._reflecting = false;
  }

  private _dispatchChange(reason: HYTableChangeReason, view: TableView<T>): void {
    const detail: HYTableChangeDetailWithFilterValues<T> = {
      reason,
      page: this._page,
      pageSize: this._pageSize,
      pageCount: view.pageCount,
      total: this.total,
      filteredTotal: view.total,
      sort: this.sort,
      sorts: this.sorts,
      filters: this.filters,
      filterValues: this.filterValues,
      visibleData: view.rows.map(item => item.record),
    };
    this.dispatchEvent(new CustomEvent<HYTableChangeDetail<T>>('table-change', {
      bubbles: true, composed: true, detail,
    }));
  }
}

export function defineTableComponents(): void {
  if (!customElements.get('hy-table')) customElements.define('hy-table', HYTable);
}
