import assert from "node:assert/strict";
import * as PDFLib from "pdf-lib";
import { impose } from "./imposition.js";
import { makeBooklet, makeTestPdf } from "./booklet.js";

// 8 pages: classic layout
assert.deepEqual(impose(8), [[8, 1], [2, 7], [6, 3], [4, 5]]);
// 6 pages padded to 8 with blanks at the end
assert.deepEqual(impose(6), [[null, 1], [2, null], [6, 3], [4, 5]]);
// 16 pages, 2 signatures of 2 sheets
assert.deepEqual(impose(16, 2), [
  [8, 1], [2, 7], [6, 3], [4, 5],
  [16, 9], [10, 15], [14, 11], [12, 13],
]);
// every page appears exactly once
for (const n of [1, 5, 13, 40, 101]) {
  for (const sig of [0, 1, 3]) {
    const seen = impose(n, sig).flat().filter(Boolean).sort((a, b) => a - b);
    assert.deepEqual(seen, Array.from({ length: n }, (_, i) => i + 1), `n=${n} sig=${sig}`);
  }
}

// end-to-end: build a 10-page PDF and run all modes
const src = await PDFLib.PDFDocument.create();
for (let i = 1; i <= 10; i++) src.addPage([595.28, 841.89]).drawText(`Page ${i}`, { x: 50, y: 700, size: 40 });
const bytes = await src.save();
const duplex = await makeBooklet(PDFLib, bytes, { rotateBack: true });
const out = await PDFLib.PDFDocument.load(duplex[0].bytes);
assert.equal(out.getPageCount(), 6); // 12 slots -> 3 sheets -> 6 sides
const split = await makeBooklet(PDFLib, bytes, { mode: "split", reverseBacks: true });
assert.equal(split.length, 2);
for (const f of split) assert.equal((await PDFLib.PDFDocument.load(f.bytes)).getPageCount(), 3);

// test print: 8 pages -> 2 sheets -> 4 sides
const testDoc = await makeTestPdf(PDFLib);
assert.equal((await PDFLib.PDFDocument.load(testDoc)).getPageCount(), 8);
const testOut = await makeBooklet(PDFLib, testDoc, {});
assert.equal((await PDFLib.PDFDocument.load(testOut[0].bytes)).getPageCount(), 4);

console.log("all tests passed");
