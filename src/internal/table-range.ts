import { HYPointerDrag } from './pointer-drag.js';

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

interface DragHooks {
  canStart(): boolean;
  hit(x: number, y: number): TableRangePoint | null;
  scrolled(): void;
  preview(bounds: TableRangeBounds): void;
  end(bounds: TableRangeBounds | null): void;
}

function edgeSpeed(position: number, start: number, end: number): number {
  const band = Math.min(24, (end - start) / 3);
  if (band <= 0) return 0;
  if (position < start + band) return -Math.min(18, Math.ceil((start + band - position) / 2));
  if (position > end - band) return Math.min(18, Math.ceil((position - end + band) / 2));
  return 0;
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
    const scroll = (frameScale: number): { moved: boolean; repeat: boolean } => {
      const scroller = this._scroller;
      const rect = scroller.getBoundingClientRect();
      const left = rect.left + scroller.clientLeft;
      const top = rect.top + scroller.clientTop;
      const x = axes.x ? Math.round(edgeSpeed(last.clientX, left, left + scroller.clientWidth) * frameScale) : 0;
      const y = axes.y ? Math.round(edgeSpeed(last.clientY, top, top + scroller.clientHeight) * frameScale) : 0;
      const { scrollLeft, scrollTop } = scroller;
      const width = scroller.scrollWidth - scroller.clientWidth;
      const height = scroller.scrollHeight - scroller.clientHeight;
      const rtl = x !== 0 && getComputedStyle(scroller).direction === 'rtl';
      const nextLeft = x ? Math.min(rtl ? 0 : width, Math.max(rtl ? -width : 0, scrollLeft + x)) : scrollLeft;
      const nextTop = y ? Math.min(height, Math.max(0, scrollTop + y)) : scrollTop;
      if (nextLeft !== scrollLeft) scroller.scrollLeft = nextLeft;
      if (nextTop !== scrollTop) scroller.scrollTop = nextTop;
      return {
        moved: scrollLeft !== scroller.scrollLeft || scrollTop !== scroller.scrollTop,
        repeat: nextLeft !== scrollLeft || nextTop !== scrollTop,
      };
    };
    const queue = (): void => {
      if (this._timer !== undefined || this._refresh !== queue) return;
      // Edge scrolling must keep advancing even when the browser throttles paint.
      this._timer = setTimeout(() => {
        this._timer = undefined;
        const now = performance.now();
        const frameScale = previousStep === undefined ? 1 : Math.min(100, now - previousStep) / 16;
        const { moved, repeat } = scroll(frameScale);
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
