// Builds the booklet PDF. Works in the browser (pdf-lib from CDN) and in Node.
import { impose, spreads, sideInfo } from "./imposition.js";

const A4_W = 841.89; // landscape A4, points
const A4_H = 595.28;
const MM = 2.83465; // points per millimetre

/**
 * A4 test document (8 pages by default): huge page numbers and a "TOP" marker on
 * each page, so a test print shows at a glance whether order and orientation are right.
 */
export async function makeTestPdf(PDFLib, pages = 8) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89;
  for (let i = 1; i <= pages; i++) {
    const p = doc.addPage([W, H]);
    p.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderWidth: 4, borderColor: rgb(0, 0, 0) });
    const num = String(i), size = 380;
    p.drawText(num, { x: (W - font.widthOfTextAtSize(num, size)) / 2, y: H / 2 - size / 3, size, font });
    // "TOP" with a triangle pointing to the top edge
    p.drawSvgPath(`M ${W / 2 - 40} 0 L ${W / 2 + 40} 0 L ${W / 2} -60 Z`, { x: 0, y: H - 110, color: rgb(0.85, 0.1, 0.1) });
    const top = "TOP";
    p.drawText(top, { x: (W - font.widthOfTextAtSize(top, 40)) / 2, y: H - 160, size: 40, font, color: rgb(0.85, 0.1, 0.1) });
    const note = `Test page ${i} of ${pages}`;
    p.drawText(note, { x: (W - font.widthOfTextAtSize(note, 24)) / 2, y: 60, size: 24, font });
  }
  return doc.save();
}

/**
 * @param PDFLib     the pdf-lib module ({ PDFDocument, StandardFonts, rgb, degrees, ... })
 * @param srcBytes   input PDF bytes
 * @param opts.signatureSheets  sheets per signature (booklet: 0 = one signature; coptic: at least 1)
 * @param opts.rotateBack       rotate back sides 180° (printer flips on long edge)
 * @param opts.mode             "duplex" | "split" (split = fronts PDF + backs PDF for manual duplex)
 * @param opts.reverseBacks     in split mode, output backs in reverse order
 * @param opts.margin           margin around each page, points
 * @param opts.layout           "booklet" (fold in half) | "coptic" (each signature folded, nested, sewn)
 *                              | "spreads" (blank,1 · 2,3 · 4,5 …, one-sided, not for folding)
 * @param opts.guides           draw centre-fold guides on every side
 * @param opts.labels           print signature / sheet / FRONT-BACK labels in a strip at the top
 * @returns {Promise<{name:string, bytes:Uint8Array}[]>}
 */
export async function makeBooklet(PDFLib, srcBytes, opts = {}) {
  const { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState, concatTransformationMatrix } = PDFLib;
  const { signatureSheets = 0, rotateBack = false, mode = "duplex", reverseBacks = false, margin = 0,
          layout = "booklet", guides = false, labels = false } = opts;

  const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
  const pageCount = src.getPageCount();
  const isSpreads = layout === "spreads";
  const isCoptic = layout === "coptic";
  const sps = isCoptic ? Math.max(1, Math.floor(signatureSheets) || 1) : signatureSheets;
  const sides = isSpreads ? spreads(pageCount) : impose(pageCount, sps);
  const info = isSpreads ? [] : sideInfo(pageCount, sps);
  const decorate = !isSpreads; // guides and labels only make sense on folded sheets

  const out = await PDFDocument.create();
  const embedded = await out.embedPages(src.getPages());
  const font = decorate && (guides || labels) ? await out.embedFont(StandardFonts.Helvetica) : null;

  const halfW = A4_W / 2;
  const strip = decorate && labels ? 6 * MM : 0; // label strip reserved at the top of the sheet
  const grey = rgb(0.45, 0.45, 0.45);

  const drawSide = (page, [left, right]) => {
    [left, right].forEach((num, slot) => {
      if (num == null) return;
      const ep = embedded[num - 1];
      const boxW = halfW - 2 * margin;
      const boxH = A4_H - 2 * margin - strip;
      const s = Math.min(boxW / ep.width, boxH / ep.height);
      const w = ep.width * s, h = ep.height * s;
      page.drawPage(ep, { x: slot * halfW + (halfW - w) / 2, y: margin + (boxH - h) / 2, width: w, height: h });
    });
  };

  const drawGuides = (page) => {
    const x = halfW, top = A4_H - margin, tick = 4 * MM;
    page.drawLine({ start: { x, y: top }, end: { x, y: top - tick }, thickness: 0.6, color: grey });
    page.drawLine({ start: { x, y: margin }, end: { x, y: margin + tick }, thickness: 0.6, color: grey });
    page.drawLine({ start: { x, y: margin + tick + 2 }, end: { x, y: top - tick - 2 }, thickness: 0.3,
                    color: rgb(0.8, 0.8, 0.8), dashArray: [1, 4] });
  };

  const drawLabels = (page, i, [left, right]) => {
    const f = info[i], blank = (p) => (p == null ? "blank" : String(p));
    const y = A4_H - margin - 9, size = 7, pad = 2 * MM;
    page.drawText(`SIGNATURE ${f.sig} of ${f.sigTotal} · SHEET ${f.sheet} of ${f.sheetTotal} · ${f.face}`,
                  { x: margin + pad, y, size, font, color: grey });
    const r = `Print side ${i + 1} of ${sides.length} · pages ${blank(left)} | ${blank(right)}`;
    page.drawText(r, { x: A4_W - margin - pad - font.widthOfTextAtSize(r, size), y, size, font, color: grey });
  };

  sides.forEach((side, i) => {
    const page = out.addPage([A4_W, A4_H]);
    const rotated = rotateBack && !isSpreads && i % 2 === 1;
    // rotating the whole sheet 180° around its centre keeps pages, guides and labels consistent
    if (rotated) page.pushOperators(pushGraphicsState(), concatTransformationMatrix(-1, 0, 0, -1, A4_W, A4_H));
    drawSide(page, side);
    if (decorate && guides) drawGuides(page);
    if (decorate && labels) drawLabels(page, i, side);
    if (rotated) page.pushOperators(popGraphicsState());
  });

  // spreads have no fronts/backs: always one file, print one-sided
  if (isSpreads) return [{ name: "spreads.pdf", bytes: await out.save() }];

  const base = isCoptic ? "coptic" : "booklet";
  if (mode === "duplex") {
    return [{ name: `${base}.pdf`, bytes: await out.save() }];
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
    { name: `${base}-1-fronts.pdf`, bytes: await make(fronts) },
    { name: `${base}-2-backs.pdf`, bytes: await make(backs) },
  ];
}
