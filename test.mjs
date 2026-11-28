import assert from "node:assert/strict";
import * as PDFLib from "pdf-lib";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { impose, spreads, sideInfo } from "./imposition.js";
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

// reading spreads: blank|1, 2|3, 4|5 ...
assert.deepEqual(spreads(1), [[null, 1]]);
assert.deepEqual(spreads(4), [[null, 1], [2, 3], [4, null]]);
assert.deepEqual(spreads(5), [[null, 1], [2, 3], [4, 5]]);
for (const n of [1, 2, 7, 40, 101]) {
  const seen = spreads(n).flat().filter(Boolean);
  assert.deepEqual(seen, Array.from({ length: n }, (_, i) => i + 1), `spreads n=${n}`);
}
const sp = await makeBooklet(PDFLib, bytes, { layout: "spreads", mode: "split", rotateBack: true });
assert.equal(sp.length, 1); // always one file, split/rotate ignored
assert.equal(sp[0].name, "spreads.pdf");
assert.equal((await PDFLib.PDFDocument.load(sp[0].bytes)).getPageCount(), 6); // 10 pages -> blank|1 … 10|blank

// Coptic stitch: 24 pages, 2 sheets per signature -> exact sequence from the spec
const SPEC = [
  [[8, 1], [2, 7]], [[6, 3], [4, 5]],          // signature 1, sheets 1-2 (front, back)
  [[16, 9], [10, 15]], [[14, 11], [12, 13]],   // signature 2
  [[24, 17], [18, 23]], [[22, 19], [20, 21]],  // signature 3
];
assert.deepEqual(impose(24, 2), SPEC.flat());
const info = sideInfo(24, 2);
assert.equal(info.length, 12);
assert.deepEqual(info[0], { sig: 1, sigTotal: 3, sheet: 1, sheetTotal: 2, face: "FRONT" });
assert.deepEqual(info[11], { sig: 3, sigTotal: 3, sheet: 2, sheetTotal: 2, face: "BACK" });
for (const [n, sps] of [[24, 2], [30, 2], [13, 1], [100, 3]]) {
  assert.equal(sideInfo(n, sps).length, impose(n, sps).length, `sideInfo length n=${n}`);
}
// last signature can be smaller: 12 pages, 2 sheets/sig -> sigs of 2 sheets and 1 sheet
assert.deepEqual(sideInfo(12, 2).map((x) => [x.sig, x.sheet, x.sheetTotal]),
  [[1, 1, 2], [1, 1, 2], [1, 2, 2], [1, 2, 2], [2, 1, 1], [2, 1, 1]]);

// read the generated PDF back: right labels, right number in the right half of every side
const pdftotext = (pdf, page, x, w) => execFileSync("pdftotext",
  ["-f", String(page), "-l", String(page), "-x", String(x), "-y", "0", "-W", String(w), "-H", "595", pdf, "-"],
  { encoding: "utf8" }).split("\n").map((l) => l.trim());
const dir = mkdtempSync(join(tmpdir(), "coptic-"));
for (const rotateBack of [false, true]) {
  const test24 = await makeTestPdf(PDFLib, 24);
  const [cop] = await makeBooklet(PDFLib, test24, { layout: "coptic", signatureSheets: 2, guides: true, labels: true, margin: 14, rotateBack });
  assert.equal(cop.name, "coptic.pdf");
  assert.equal((await PDFLib.PDFDocument.load(cop.bytes)).getPageCount(), 12);
  const file = join(dir, `c-${rotateBack}.pdf`);
  writeFileSync(file, cop.bytes);
  SPEC.flat().forEach(([left, right], i) => {
    const side = i + 1, back = i % 2 === 1;
    const all = pdftotext(file, side, 0, 842);
    const f = info[i];
    // rotated back sides are upside down in the file, so pdftotext sees the text reversed: only check upright sides' labels
    if (!(rotateBack && back)) {
      assert.ok(all.some((l) => l.startsWith(`SIGNATURE ${f.sig} of 3 · SHEET ${f.sheet} of 2 · ${f.face}`)), `label side ${side}`);
      const L = pdftotext(file, side, 0, 420), R = pdftotext(file, side, 422, 420);
      assert.ok(L.includes(String(left)), `side ${side} left ${left}`);
      assert.ok(R.includes(String(right)), `side ${side} right ${right}`);
    }
  });
}
// split mode names and counts
const copSplit = await makeBooklet(PDFLib, await makeTestPdf(PDFLib, 24), { layout: "coptic", signatureSheets: 2, mode: "split" });
assert.deepEqual(copSplit.map((f) => f.name), ["coptic-1-fronts.pdf", "coptic-2-backs.pdf"]);
for (const f of copSplit) assert.equal((await PDFLib.PDFDocument.load(f.bytes)).getPageCount(), 6);
// Coptic never allows one big signature: 0 sheets falls back to 1
const one = await makeBooklet(PDFLib, await makeTestPdf(PDFLib, 8), { layout: "coptic", signatureSheets: 0 });
assert.equal((await PDFLib.PDFDocument.load(one[0].bytes)).getPageCount(), 4);

console.log("all tests passed");
