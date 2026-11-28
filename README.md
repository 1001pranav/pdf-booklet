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

## Test

```bash
npm install && npm test
```
