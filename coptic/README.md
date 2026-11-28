# Coptic-stitch imposition template

`coptic_template.py` uses ReportLab to make a PDF template for a Coptic-stitched book. Each signature is imposed on its own, then folded, nested and sewn. This is **not** one imposition of the whole book.

Default book:

| | |
|---|---|
| Pages | 24 |
| Finished page | A5 portrait |
| Printing paper | A4 landscape, 2 pages per side |
| Signatures | 3 × 8 pages (2 sheets each) |
| Printing | 6 sheets, 12 printed sides |

## Generate

```bash
pip install reportlab
```

```bash
python3 coptic/coptic_template.py --out coptic_template.pdf
```

The options are `--pages`, `--sheets-per-signature` and `--safe-mm`. `--safe-mm` is the edge the printer can't print, 5 mm by default. The script prints the page order it used.

Each side shows:

- the page number, plus a placeholder for the page number at the foot of each page
- faint fold marks: short ticks at the top and bottom, with a dotted line between them
- in the top margin: signature, sheet, FRONT or BACK, the print side (1–12) and the two page numbers

## Page order

| Signature | Sheet | Front (left \| right) | Back (left \| right) |
|---|---|---|---|
| 1 (p. 1–8) | 1 | 8 \| 1 | 2 \| 7 |
| 1 | 2 | 6 \| 3 | 4 \| 5 |
| 2 (p. 9–16) | 1 | 16 \| 9 | 10 \| 15 |
| 2 | 2 | 14 \| 11 | 12 \| 13 |
| 3 (p. 17–24) | 1 | 24 \| 17 | 18 \| 23 |
| 3 | 2 | 22 \| 19 | 20 \| 21 |

## Print and bind

1. Paper **A4**, orientation **Landscape**, scale **100%**. Turn off the printer's own booklet layout.
2. Print **double-sided**, flipping on the **short edge**.
3. The PDF is already in sheet order, so print all 12 sides in one job.
4. Fold each sheet along the centre mark.
5. For each signature, put sheet 2 inside sheet 1.
6. Stack the signatures in order: 1, 2, 3.
7. Sew the signatures together with Coptic stitch.

## Check

```bash
python3 coptic/test_coptic.py
```

The test checks the order above. It also reads the generated PDF to confirm there are 12 A4-landscape sides, that each side has the right labels, and that each page number is in the correct half. It needs `pdftotext` and `pdfinfo` from poppler-utils.

## Your own book content

This script makes a template with numbered placeholders. To impose a real 24-page PDF in the same order, use the web app with **Layout = Booklet** and **Sheets per signature = 2**. That puts your pages in the same order, without the guides and labels.
