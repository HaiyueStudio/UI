type Cluster = { readonly segment: string; readonly index: number };

// WebViews without Intl.Segmenter still need intact surrogate pairs, combining marks,
// emoji modifiers, flag pairs and ZWJ sequences when editing a bound text input.
function* fallback(value: string): IterableIterator<Cluster> {
  let segment = '';
  let index = 0;
  for (const point of value) {
    const joins = /[\p{Grapheme_Extend}\p{Mc}\p{Emoji_Modifier}\u200d]/u.test(point)
      || segment.endsWith('\u200d') && /\p{Extended_Pictographic}/u.test(point)
      || /^\p{Regional_Indicator}$/u.test(segment) && /\p{Regional_Indicator}/u.test(point)
      || segment === '\r' && point === '\n';
    if (segment && !joins) {
      yield { segment, index };
      index += segment.length;
      segment = '';
    }
    segment += point;
  }
  if (segment) yield { segment, index };
}

let segmenter: Intl.Segmenter | undefined;
export function graphemes(value: string): Iterable<Cluster> {
  if (typeof Intl.Segmenter !== 'function') return fallback(value);
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return segmenter.segment(value);
}
