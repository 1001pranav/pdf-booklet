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

## Coptic stitch layout

Choose **Layout → Coptic stitch**. Each signature is imposed on its own, then folded, nested and sewn. It is not saddle-stitch. The default is 2 sheets per signature (8 pages), so 24 pages give 3 signatures, 6 sheets and 12 sides:

| Signature | Sheet | Front (left \| right) | Back (left \| right) |
|---|---|---|---|
| 1 | 1 | 8 \| 1 | 2 \| 7 |
| 1 | 2 | 6 \| 3 | 4 \| 5 |
| 2 | 1 | 16 \| 9 | 10 \| 15 |
| 2 | 2 | 14 \| 11 | 12 \| 13 |
| 3 | 1 | 24 \| 17 | 18 \| 23 |
| 3 | 2 | 22 \| 19 | 20 \| 21 |

Options:

- **Sheets per signature**: at least 1, default 2.
- **Centre-fold guides**: short ticks at the top and bottom of the fold, with a faint dotted line between them.
- **Signature / sheet / front-back labels**: printed in a strip at the top of each side. This makes your pages about 6 mm shorter. Tick it for a trial copy and untick it for the final print.
- **Test print only** makes numbered test pages using the same settings. A **Pages in the test print** field appears: leave it empty for one signature (8 pages), or type any count, such as 24 for the whole Coptic sequence. The page-layout table shows the expected order.

Print A4 landscape, 100%, double-sided, **flip on short edge**, with the printer's own booklet layout off. Fold each sheet, nest the sheets of each signature, stack the signatures in order, then sew.

[`coptic/`](coptic/) also has a Python (ReportLab) script that makes a numbered template PDF, without needing a browser. See [coptic/README.md](coptic/README.md).

## Test

```bash
npm install && npm test
```
