// Saddle-stitch booklet imposition.
// Returns a list of sheet sides. Each side is [leftPage, rightPage] (1-based page
// numbers, or null for a blank). Sides alternate: front, back, front, back...
//
// Example, 8 pages, 1 signature:
//   sheet 1 front: [8, 1]   back: [2, 7]
//   sheet 2 front: [6, 3]   back: [4, 5]   <- the middle of the booklet
//
// signatureSheets: number of A4 sheets folded together per booklet section.
//   0 = everything in one signature (fine up to ~10-12 sheets / 40-48 pages).
//   For thicker books, print several signatures, fold each, stack and bind.
export function impose(pageCount, signatureSheets = 0) {
  if (pageCount < 1) return [];
  const padded = Math.ceil(pageCount / 4) * 4;
  const sigPages = signatureSheets > 0 ? signatureSheets * 4 : padded;
  const sides = [];
  const real = (p) => (p <= pageCount ? p : null);

  for (let start = 0; start < padded; start += sigPages) {
    const n = Math.min(sigPages, padded - start); // always a multiple of 4
    for (let i = 0; i < n / 4; i++) {
      const outerHigh = start + n - 2 * i;
      const outerLow = start + 2 * i + 1;
      sides.push([real(outerHigh), real(outerLow)]);         // front
      sides.push([real(outerLow + 1), real(outerHigh - 1)]); // back
    }
  }
  return sides;
}

// Reading spreads: how an open book looks. Page 1 sits alone on the right,
// then 2|3, 4|5, ... One spread per output page. Not for folding.
//   spreads(5) -> [[null, 1], [2, 3], [4, 5]]
export function spreads(pageCount) {
  const out = [];
  for (let left = 0; left <= pageCount; left += 2) {
    out.push([left >= 1 ? left : null, left + 1 <= pageCount ? left + 1 : null]);
  }
  return out;
}

// Labels for every side produced by impose(pageCount, signatureSheets), in the
// same order: which signature, which sheet inside it, FRONT or BACK.
export function sideInfo(pageCount, signatureSheets = 0) {
  if (pageCount < 1) return [];
  const padded = Math.ceil(pageCount / 4) * 4;
  const sigPages = signatureSheets > 0 ? signatureSheets * 4 : padded;
  const sigTotal = Math.ceil(padded / sigPages);
  const info = [];
  for (let start = 0, sig = 1; start < padded; start += sigPages, sig++) {
    const sheetTotal = Math.min(sigPages, padded - start) / 4;
    for (let sheet = 1; sheet <= sheetTotal; sheet++) {
      for (const face of ["FRONT", "BACK"]) info.push({ sig, sigTotal, sheet, sheetTotal, face });
    }
  }
  return info;
}
