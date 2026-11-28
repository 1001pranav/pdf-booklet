# PDF Booklet Maker

Reorders a PDF so it prints as a folded A4 booklet: 2 pages per side and 4 pages per sheet. When you fold the stack in half, the pages read in order and the middle pages sit in the centre.

Everything runs in the browser. The PDF is never uploaded.

## Use

```bash
npx serve .
```
Then open the URL, choose your PDF, and download the result. You can also enable GitHub Pages on this repo.

## Printer settings

- A4, **Landscape**, **Actual size (100%)**
- Printer's own "Booklet" mode **OFF**. This app already reorders the pages, so using both scrambles them.
- Margin: the app defaults to **5 mm** (needed by many printers, e.g. Canon, for auto 2-sided). Use 0 only for edge-to-edge printing.
- Duplex: **flip on short edge**. If your printer only flips on the long edge, tick "Rotate back sides".
- No duplex? Choose the manual mode, print the fronts PDF, re-insert the paper, then print the backs PDF.

## Layout (8 pages)

| Sheet | Front | Back |
|---|---|---|
| 1 | 8 \| 1 | 2 \| 7 |
| 2 | 6 \| 3 | 4 \| 5 |

If the page count isn't a multiple of 4, blank pages are added at the end. For thick books, set "sheets per signature" (e.g. 4–5). Each bundle is folded on its own, then the bundles are stacked.

## Reading spreads layout (optional)

Choose **Layout → Reading spreads** to get the pages the way an open book reads: `blank|1`, `2|3`, `4|5` … one spread per A4 landscape sheet. Use it to view the book on screen, or print it **one-sided** as flat pages.

It does **not** fold into a book. If you print it double-sided and fold, the pages are out of order. Use the Booklet layout for that.

## Coptic-stitch template (Python)

[`coptic/`](coptic/) has a ReportLab script that makes a template for a Coptic-stitched book. Each signature is imposed separately, and each side has fold marks and signature, sheet and front/back labels. See [coptic/README.md](coptic/README.md).

## Test

```bash
npm install && npm test
```
