// Builds the booklet PDF. Works in the browser (pdf-lib from CDN) and in Node.
import { impose, spreads } from "./imposition.js";

const A4_W = 841.89; // landscape A4, points
const A4_H = 595.28;

/**
 * 8-page A4 test document: huge page numbers and a "TOP" marker on each page,
 * so a 2-sheet test print shows at a glance whether order and orientation are right.
 */
export async function makeTestPdf(PDFLib) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89;
  for (let i = 1; i <= 8; i++) {
    const p = doc.addPage([W, H]);
    p.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderWidth: 4, borderColor: rgb(0, 0, 0) });
    const num = String(i), size = 380;
    p.drawText(num, { x: (W - font.widthOfTextAtSize(num, size)) / 2, y: H / 2 - size / 3, size, font });
    // "TOP" with a triangle pointing to the top edge
    p.drawSvgPath(`M ${W / 2 - 40} 0 L ${W / 2 + 40} 0 L ${W / 2} -60 Z`, { x: 0, y: H - 110, color: rgb(0.85, 0.1, 0.1) });
    const top = "TOP";
    p.drawText(top, { x: (W - font.widthOfTextAtSize(top, 40)) / 2, y: H - 160, size: 40, font, color: rgb(0.85, 0.1, 0.1) });
    const note = `Test page ${i} of 8`;
    p.drawText(note, { x: (W - font.widthOfTextAtSize(note, 24)) / 2, y: 60, size: 24, font });
  }
  return doc.save();
}

/**
 * @param PDFLib     the pdf-lib module ({ PDFDocument, degrees })
 * @param srcBytes   input PDF bytes
 * @param opts.signatureSheets  sheets per signature (0 = single signature)
 * @param opts.rotateBack       rotate back sides 180° (printer flips on long edge)
 * @param opts.mode             "duplex" | "split" (split = fronts PDF + backs PDF for manual duplex)
 * @param opts.reverseBacks     in split mode, output backs in reverse order
 * @param opts.margin           inner margin per half-page, points
 * @param opts.layout           "booklet" (fold in half) | "spreads" (blank,1 · 2,3 · 4,5 …, one-sided, not for folding)
 * @returns {Promise<{name:string, bytes:Uint8Array}[]>}
 */
export async function makeBooklet(PDFLib, srcBytes, opts = {}) {
  const { PDFDocument, degrees } = PDFLib;
  const { signatureSheets = 0, rotateBack = false, mode = "duplex", reverseBacks = false, margin = 0, layout = "booklet" } = opts;

  const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
  const pageCount = src.getPageCount();
  const isSpreads = layout === "spreads";
  const sides = isSpreads ? spreads(pageCount) : impose(pageCount, signatureSheets);

  const out = await PDFDocument.create();
  const embedded = await out.embedPages(src.getPages());

  const halfW = A4_W / 2;
  const drawSide = (page, [left, right], rotated) => {
    [left, right].forEach((num, slot) => {
      if (num == null) return;
      const ep = embedded[num - 1];
      const boxW = halfW - 2 * margin;
      const boxH = A4_H - 2 * margin;
      const s = Math.min(boxW / ep.width, boxH / ep.height);
      const w = ep.width * s, h = ep.height * s;
      let x = slot * halfW + (halfW - w) / 2;
      let y = (A4_H - h) / 2;
      if (rotated) {
        // rotate 180° around the sheet centre
        page.drawPage(ep, { x: A4_W - x, y: A4_H - y, width: w, height: h, rotate: degrees(180) });
      } else {
        page.drawPage(ep, { x, y, width: w, height: h });
      }
    });
  };

  sides.forEach((side, i) => {
    const isBack = !isSpreads && i % 2 === 1;
    const page = out.addPage([A4_W, A4_H]);
    drawSide(page, side, isBack && rotateBack);
  });

  // spreads have no fronts/backs: always one file, print one-sided
  if (isSpreads) return [{ name: "spreads.pdf", bytes: await out.save() }];

  if (mode === "duplex") {
    return [{ name: "booklet.pdf", bytes: await out.save() }];
  }

  // split: copy fronts and backs into two documents
  const make = async (indices) => {
    const d = await PDFDocument.create();
    const pages = await d.copyPages(out, indices);
    pages.forEach((p) => d.addPage(p));
    return d.save();
  };
  const fronts = sides.map((_, i) => i).filter((i) => i % 2 === 0);
  let backs = sides.map((_, i) => i).filter((i) => i % 2 === 1);
  if (reverseBacks) backs = backs.reverse();
  return [
    { name: "booklet-1-fronts.pdf", bytes: await make(fronts) },
    { name: "booklet-2-backs.pdf", bytes: await make(backs) },
  ];
}
