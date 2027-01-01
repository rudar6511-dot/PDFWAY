import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const rangeSource = source.match(/const range=\(s,max\)=>\{[\s\S]*?\};/)?.[0];
const orderSource = source.match(/const parsePageOrder=\(value,total\)=>\{[\s\S]*?\};/)?.[0];

assert.ok(rangeSource, 'Could not find the production page-range parser in app.js');
assert.ok(orderSource, 'Could not find the production page-order parser in app.js');

const context = vm.createContext({});
vm.runInContext(`${rangeSource}\n${orderSource}\nglobalThis.parsers = { range, parsePageOrder };`, context);
const { range, parsePageOrder } = context.parsers;

test('page range expands individual pages and ranges to zero-based indices', () => {
  assert.deepEqual(Array.from(range('1,3-5', 6)), [0, 2, 3, 4]);
});

test('page range rejects empty, malformed, duplicate and out-of-bounds input', () => {
  for (const input of ['', '1,,2', '2-1', '1,1', '0', '1-7', 'abc']) {
    assert.throws(() => range(input, 6), undefined, `Expected rejection for "${input}"`);
  }
});

test('page order accepts every page exactly once in a custom order', () => {
  assert.deepEqual(Array.from(parsePageOrder('3,1,2,4-5', 5)), [2, 0, 1, 3, 4]);
});

test('page order rejects omissions, duplicates and invalid ranges', () => {
  for (const input of ['', '1,2', '1,2,2,3', '3-1,2', '1,2,6']) {
    assert.throws(() => parsePageOrder(input, 3), undefined, `Expected rejection for "${input}"`);
  }
});
