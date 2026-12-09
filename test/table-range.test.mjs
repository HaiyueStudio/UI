import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expandTableRange, tableEdgeScrollDelta } from '../dist/internal/table-range.js';

test('table edge scrolling converts a scaled pointer distance to layout pixels', () => {
  assert.equal(tableEdgeScrollDelta(190, 20, 220, 1, 16), 0);
  assert.equal(tableEdgeScrollDelta(214, 20, 220, 1, 16), 9);
  assert.equal(tableEdgeScrollDelta(408, 20, 420, 2, 16), 9);
  assert.equal(tableEdgeScrollDelta(32, 20, 420, 2, 16), -9);
});

test('table edge scrolling accounts for delayed ticks and bounds each step to one viewport', () => {
  assert.equal(tableEdgeScrollDelta(194, 0, 200, 1, 160), 90);
  assert.equal(tableEdgeScrollDelta(388, 0, 400, 2, 3800), 200);
  assert.equal(tableEdgeScrollDelta(12, 0, 400, 2, 3800), -200);
});

test('row and column selection include intersecting merge spans along their selection axis', () => {
  const bounds = { rowStart: 2, rowEnd: 2, columnStart: 1, columnEnd: 1 };
  const merges = [
    { rowStart: 0, rowEnd: 1, columnStart: 4, columnEnd: 4 },
    { rowStart: 1, rowEnd: 2, columnStart: 0, columnEnd: 0 },
    { rowStart: 4, rowEnd: 4, columnStart: 1, columnEnd: 3 },
  ];
  assert.deepEqual(expandTableRange(bounds, { x: false, y: true }, merges),
    { rowStart: 0, rowEnd: 2, columnStart: 0, columnEnd: 0 });
  assert.deepEqual(expandTableRange(bounds, { x: true, y: false }, merges),
    { rowStart: 0, rowEnd: 0, columnStart: 1, columnEnd: 3 });
  assert.deepEqual(expandTableRange(bounds, { x: true, y: true }, merges), bounds);
});
