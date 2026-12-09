import { dragViewportGeometry, HYPointerDrag } from './pointer-drag.js';

export interface TableRangePoint {
  readonly row: number;
  readonly column: number;
  readonly rowSpan: number;
  readonly columnSpan: number;
}

export interface TableRangeBounds {
  readonly rowStart: number;
  readonly rowEnd: number;
  readonly columnStart: number;
  readonly columnEnd: number;
}

export function tableRangeBounds(anchor: TableRangePoint, focus: TableRangePoint): TableRangeBounds {
  return {
    rowStart: Math.min(anchor.row, focus.row),
    rowEnd: Math.max(anchor.row + anchor.rowSpan - 1, focus.row + focus.rowSpan - 1),
    columnStart: Math.min(anchor.column, focus.column),
    columnEnd: Math.max(anchor.column + anchor.columnSpan - 1, focus.column + focus.columnSpan - 1),
  };
}

export function sameTableRange(a: TableRangeBounds | null, b: TableRangeBounds | null): boolean {
  return a === b || Boolean(a && b && a.rowStart === b.rowStart && a.rowEnd === b.rowEnd &&
    a.columnStart === b.columnStart && a.columnEnd === b.columnEnd);
}

export function expandTableRange(bounds: TableRangeBounds, axes: { x: boolean; y: boolean }, merges: readonly TableRangeBounds[]): TableRangeBounds {
  const { x: columns, y: rows } = axes;
  const range = {
    rowStart: rows ? bounds.rowStart : 0,
    rowEnd: rows ? bounds.rowEnd : 0,
    columnStart: columns ? bounds.columnStart : 0,
    columnEnd: columns ? bounds.columnEnd : 0,
  };
  let previous: TableRangeBounds;
  do {
    previous = { ...range };
    for (const merge of merges) {
      if (rows && (merge.rowEnd < range.rowStart || merge.rowStart > range.rowEnd)) continue;
      if (columns && (merge.columnEnd < range.columnStart || merge.columnStart > range.columnEnd)) continue;
      if (rows) {
        range.rowStart = Math.min(range.rowStart, merge.rowStart);
        range.rowEnd = Math.max(range.rowEnd, merge.rowEnd);
      }
      if (columns) {
        range.columnStart = Math.min(range.columnStart, merge.columnStart);
        range.columnEnd = Math.max(range.columnEnd, merge.columnEnd);
      }
    }
  } while (!sameTableRange(previous, range));
  return range;
}

interface DragHooks {
  canStart(): boolean;
  hit(x: number, y: number): TableRangePoint | null;
  scrolled(): void;
  preview(bounds: TableRangeBounds): void;
  end(bounds: TableRangeBounds | null): void;
}

export function tableEdgeScrollDelta(position: number, start: number, end: number, scale: number, elapsed: number): number {
  const extent = (end - start) / scale;
  const offset = (position - start) / scale;
  const band = Math.min(24, extent / 3);
  if (band <= 0) return 0;
  const edgeDistance = offset < band ? offset - band : Math.max(0, offset - extent + band);
  if (!edgeDistance) return 0;
  const speed = Math.min(18, Math.ceil(Math.abs(edgeDistance) / 2));
  // Recover from a delayed tick without jumping over an entire viewport of cells.
  const distance = Math.min(extent, Math.max(1, Math.round(speed * elapsed / 16)));
  return Math.sign(edgeDistance) * distance;
}

/** Drives one drag and keeps its endpoint current while the viewport scrolls. */
export class HYTableRangeDrag {
  private readonly _pointer = new HYPointerDrag();
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _refresh: (() => void) | null = null;

  constructor(private readonly _scroller: HTMLElement) {}

  start(event: PointerEvent, anchor: TableRangePoint, axes: { x: boolean; y: boolean }, hooks: DragHooks): boolean {
    let last = event;
    let focus = anchor;
    let previousStep: number | undefined;
    const update = (): TableRangeBounds => {
      focus = hooks.hit(last.clientX, last.clientY) ?? focus;
      return tableRangeBounds(anchor, focus);
    };
    const scroll = (elapsed: number): { moved: boolean; repeat: boolean } => {
      const scroller = this._scroller;
      const { left, top, right, bottom, scaleX, scaleY } = dragViewportGeometry(scroller);
      const x = axes.x ? tableEdgeScrollDelta(last.clientX, left, right, scaleX, elapsed) : 0;
      const y = axes.y ? tableEdgeScrollDelta(last.clientY, top, bottom, scaleY, elapsed) : 0;
      const { scrollLeft, scrollTop } = scroller;
      const width = scroller.scrollWidth - scroller.clientWidth;
      const height = scroller.scrollHeight - scroller.clientHeight;
      const rtl = x !== 0 && getComputedStyle(scroller).direction === 'rtl';
      const nextLeft = x ? Math.min(rtl ? 0 : width, Math.max(rtl ? -width : 0, scrollLeft + x)) : scrollLeft;
      const nextTop = y ? Math.min(height, Math.max(0, scrollTop + y)) : scrollTop;
      const repeat = nextLeft !== scrollLeft || nextTop !== scrollTop;
      if (repeat) scroller.scrollTo({ left: nextLeft, top: nextTop, behavior: 'instant' });
      return {
        moved: scrollLeft !== scroller.scrollLeft || scrollTop !== scroller.scrollTop,
        repeat,
      };
    };
    const queue = (): void => {
      if (this._timer !== undefined || this._refresh !== queue) return;
      const queuedAt = performance.now();
      // Edge scrolling must keep advancing even when the browser throttles paint.
      this._timer = setTimeout(() => {
        this._timer = undefined;
        const now = performance.now();
        const { moved, repeat } = scroll(now - (previousStep ?? queuedAt));
        previousStep = repeat ? now : undefined;
        if (moved) hooks.scrolled();
        if (this._refresh !== queue) return;
        hooks.preview(update());
        if (repeat) queue();
      }, 16);
    };
    return this._pointer.start(event, this._scroller, {
      start: () => {
        if (!hooks.canStart()) return false;
        this._refresh = queue;
        return true;
      },
      move: pointer => { last = pointer; queue(); },
      end: (pointer, cancelled) => {
        clearTimeout(this._timer);
        this._timer = undefined;
        this._refresh = null;
        last = pointer;
        hooks.end(cancelled ? null : update());
      },
    }, 4);
  }

  refresh(): void { this._refresh?.(); }
  cancel(): void { this._pointer.cancel(); }
}
