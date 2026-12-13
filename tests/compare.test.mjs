import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { comparePngs, readPng } from '../server/compare.mjs';
export function image(width = 10, height = 10, color = [255, 255, 255, 255]) {
  const png = new PNG({ width, height });
  for (let index = 0; index < png.data.length; index += 4) png.data.set(color, index);
  return PNG.sync.write(png);
}
test('identical images have no changed pixels and pass at zero tolerance', () => {
  const result = comparePngs(image(), image(), 0);
  assert.equal(result.changedPixels, 0);
  assert.equal(result.changedPercent, 0);
  assert.equal(result.passed, true);
});
test('a known full-image regression uses the configured percentage tolerance', () => {
  const baseline = image();
  const candidate = image(10, 10, [0, 0, 0, 255]);
  const result = comparePngs(baseline, candidate, 99);
  assert.equal(result.changedPixels, 100);
  assert.equal(result.totalPixels, 100);
  assert.equal(result.changedPercent, 100);
  assert.equal(result.passed, false);
  assert.equal(comparePngs(baseline, candidate, 100).passed, true);
  assert.equal(readPng(result.diff).width, 10);
});
test('dimension differences and invalid tolerances produce actionable errors', () => {
  assert.throws(() => comparePngs(image(), image(9, 10)), /Image sizes differ/);
  assert.throws(() => comparePngs(image(), image(), NaN), /Allowed change/);
  assert.throws(() => comparePngs(image(), image(), -1), /Allowed change/);
});
test('PNG type, byte, pixel limits are checked before decoding', () => {
  assert.throws(() => readPng(Buffer.from('not a png')), /valid PNG/);
  assert.throws(() => readPng(Buffer.alloc(5_000_001)), /5 MB/);
  const png = image();
  png.writeUInt32BE(4_000_000, 16);
  assert.throws(() => readPng(png), /3 million pixels/);
});

test('change distribution covers narrow images and non-divisible image widths', () => {
  const before = image(101, 10);
  const after = readPng(before);
  for (const x of [0, 49, 100]) {
    after.data.set([0, 0, 0, 255], (x + 9 * after.width) * 4);
  }
  const result = comparePngs(before, PNG.sync.write(after));
  assert.equal(result.columns.length, 48);
  assert.equal(result.columns[0], 1);
  assert.equal(result.columns[23], 1);
  assert.equal(result.columns[47], 1);
  assert.equal(result.columns.reduce((a, b) => a + b), result.changedPixels);
  assert.deepEqual(comparePngs(image(2), image(2)).columns, [0, 0]);
});

test('the bundled report matches the shipped captures and exact difference map', async () => {
  const report = JSON.parse(await readFile('docs/demo-report.json', 'utf8'));
  const { diff, ...result } = comparePngs(
    await readFile('docs/demo-baseline.png'),
    await readFile('docs/demo-candidate.png'),
    report.allowedPercent,
  );
  assert.deepEqual(result, report.result);
  assert.deepEqual(report.viewport, { width: result.width, height: result.height });
  assert.deepEqual(readPng(diff).data, readPng(await readFile('docs/demo-diff.png')).data);
});
