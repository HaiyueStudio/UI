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

/** Offset at each item boundary, including the final content extent. */
export function measureVirtualOffsets<T>(items: readonly T[], size: (item: T, index: number) => number): number[] {
  const offsets = [0];
  for (const [index, item] of items.entries()) offsets.push(offsets[index]! + Math.max(1, finiteNumber(size(item, index), 1)));
  return offsets;
}

export function calculateMeasuredRange(offsets: readonly number[], viewport: number, scroll: number, overscan = 0): HYVirtualListRange {
  const count = offsets.length - 1;
  const offset = Math.max(0, Math.min(scroll, offsets[count]! - viewport));
  const boundary = (position: number, inclusive: boolean): number => {
    let lo = 0;
    let hi = offsets.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      const compare = offsets[mid]! - position;
      if (compare < 0 || (inclusive && compare === 0)) lo = mid + 1;
      else hi = mid;
    }
    return Math.min(count, lo);
  };
  const visibleStartIndex = Math.max(0, offset >= offsets[count]! ? count : boundary(offset, true) - 1);
  const visibleEndIndex = Math.max(visibleStartIndex, boundary(offset + viewport, false));
  return { visibleStartIndex, visibleEndIndex, startIndex: Math.max(0, visibleStartIndex - overscan), endIndex: Math.min(count, visibleEndIndex + overscan) };
}
