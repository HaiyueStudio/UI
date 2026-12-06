const DEFAULT_ITEM_HEIGHT = 40;
const DEFAULT_OVERSCAN = 3;

/** All end indexes are exclusive and can be passed directly to Array#slice. */
export interface HYVirtualListRange {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly visibleStartIndex: number;
  readonly visibleEndIndex: number;
}

function finiteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function calculateVirtualListRange(
  itemCount: number,
  itemHeight: number,
  viewportHeight: number,
  scrollTop: number,
  overscan: number,
): HYVirtualListRange {
  const count = Math.max(0, Math.floor(finiteNumber(itemCount, 0)));
  const rowHeight = Math.max(1, finiteNumber(itemHeight, DEFAULT_ITEM_HEIGHT));
  const visibleHeight = Math.max(0, finiteNumber(viewportHeight, 0));
  const requestedOffset = Math.max(0, finiteNumber(scrollTop, 0));
  const maximumOffset = Math.max(0, count * rowHeight - visibleHeight);
  // Layout and ResizeObserver notifications can briefly observe a stale
  // scrollTop after the viewport or item count changes. Keep the calculated
  // window inside the collection instead of emitting an empty render range.
  const offset = Math.min(requestedOffset, maximumOffset);
  const buffer = Math.max(0, Math.floor(finiteNumber(overscan, DEFAULT_OVERSCAN)));
  const visibleStartIndex = Math.min(count, Math.floor(offset / rowHeight));
  const visibleEndIndex = Math.min(count, Math.ceil((offset + visibleHeight) / rowHeight));

  return {
    startIndex: Math.max(0, visibleStartIndex - buffer),
    endIndex: Math.min(count, visibleEndIndex + buffer),
    visibleStartIndex,
    visibleEndIndex,
  };
}
