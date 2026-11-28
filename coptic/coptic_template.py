#!/usr/bin/env python3
"""Coptic-stitch imposition template (ReportLab).

Generates an A4-landscape PDF where each side holds two A5-portrait pages.
Every signature is imposed on its own (folded, nested, then sewn) — this is
NOT one saddle-stitch imposition of the whole book.

Defaults: 24 pages, 2 sheets per signature (8 pages) -> 3 signatures,
6 sheets, 12 printed sides. Print double-sided, flip on SHORT edge.

    python3 coptic_template.py                      # -> coptic_template.pdf
    python3 coptic_template.py --pages 32 --out my.pdf
"""
import argparse

from reportlab.lib.colors import Color
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

SHEET_W, SHEET_H = landscape(A4)  # 842 x 595 pt
HALF_W = SHEET_W / 2              # one A5 portrait page

GUIDE = Color(0.6, 0.6, 0.6)      # subtle grey for guides
FAINT = Color(0.85, 0.85, 0.85)
LABEL = Color(0.45, 0.45, 0.45)


def impose(pages, sheets_per_signature):
    """Return a list of signatures. Each signature is a list of sheets,
    each sheet is (front, back), each side is (left_page, right_page).
    Pages past the end of the book are None (printed as blank)."""
    sig_pages = sheets_per_signature * 4
    padded = -(-pages // 4) * 4  # round up to a multiple of 4
    real = lambda p: p if p <= pages else None
    signatures = []
    for start in range(0, padded, sig_pages):
        n = min(sig_pages, padded - start)  # last signature may be smaller
        sheets = []
        for i in range(n // 4):
            high = start + n - 2 * i   # outer page from the end of the signature
            low = start + 2 * i + 1    # outer page from the start
            front = (real(high), real(low))
            back = (real(low + 1), real(high - 1))
            sheets.append((front, back))
        signatures.append(sheets)
    return signatures


def draw_page(c, slot, page, safe):
    """Draw one A5 page placeholder in the left (0) or right (1) half."""
    x0 = slot * HALF_W
    # content area placeholder
    c.setStrokeColor(FAINT)
    c.setDash(2, 3)
    c.setLineWidth(0.6)
    c.rect(x0 + safe + 10 * mm, safe + 14 * mm,
           HALF_W - 2 * (safe + 10 * mm), SHEET_H - 2 * (safe + 14 * mm))
    c.setDash()
    cx = x0 + HALF_W / 2
    if page is None:
        c.setFillColor(LABEL)
        c.setFont("Helvetica-Oblique", 14)
        c.drawCentredString(cx, SHEET_H / 2, "(blank page)")
        return
    c.setFillColor(Color(0.2, 0.2, 0.2))
    c.setFont("Helvetica-Bold", 96)
    c.drawCentredString(cx, SHEET_H / 2 - 30, str(page))
    c.setFont("Helvetica", 12)
    c.setFillColor(LABEL)
    c.drawCentredString(cx, SHEET_H / 2 + 80, "PAGE")
    # page-number placeholder in the foot of the page, as it would appear in the book
    c.setFont("Helvetica", 9)
    c.drawCentredString(cx, safe + 8 * mm, f"— {page} —")


def draw_fold_guides(c, safe):
    """Subtle centre-fold guide: short ticks at top and bottom edges plus a
    very faint dashed line between them."""
    x = SHEET_W / 2
    c.setStrokeColor(GUIDE)
    c.setLineWidth(0.5)
    c.line(x, SHEET_H - safe, x, SHEET_H - safe - 6 * mm)
    c.line(x, safe, x, safe + 6 * mm)
    c.setStrokeColor(FAINT)
    c.setLineWidth(0.3)
    c.setDash(1, 4)
    c.line(x, safe + 8 * mm, x, SHEET_H - safe - 8 * mm)
    c.setDash()


def draw_labels(c, sig_no, sig_total, sheet_no, sheet_total, side, side_no, side_total, pages, safe):
    """Identification in the top margin, inside the printer's safe area."""
    c.setFillColor(LABEL)
    c.setFont("Helvetica-Bold", 8)
    y = SHEET_H - safe - 4 * mm
    c.drawString(safe + 2 * mm, y,
                 f"SIGNATURE {sig_no} of {sig_total}  ·  SHEET {sheet_no} of {sheet_total}  ·  {side}")
    c.setFont("Helvetica", 8)
    left, right = pages
    fmt = lambda p: "blank" if p is None else str(p)
    c.drawRightString(SHEET_W - safe - 2 * mm, y,
                      f"Print side {side_no} of {side_total}  ·  pages {fmt(left)} | {fmt(right)}")


def build(out, pages, sheets_per_signature, safe_mm):
    safe = safe_mm * mm
    sigs = impose(pages, sheets_per_signature)
    side_total = sum(len(s) for s in sigs) * 2
    c = canvas.Canvas(out, pagesize=(SHEET_W, SHEET_H))
    c.setTitle(f"Coptic imposition template — {pages} pages")
    side_no = 0
    for s_i, sheets in enumerate(sigs, 1):
        for sh_i, (front, back) in enumerate(sheets, 1):
            for side, pair in (("FRONT", front), ("BACK", back)):
                side_no += 1
                draw_fold_guides(c, safe)
                draw_labels(c, s_i, len(sigs), sh_i, len(sheets), side,
                            side_no, side_total, pair, safe)
                for slot, page in enumerate(pair):
                    draw_page(c, slot, page, safe)
                c.showPage()
    c.save()
    return sigs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pages", type=int, default=24, help="total book pages (default 24)")
    ap.add_argument("--sheets-per-signature", type=int, default=2,
                    help="A4 sheets folded together per signature (default 2 = 8 pages)")
    ap.add_argument("--safe-mm", type=float, default=5,
                    help="unprintable edge to keep clear, mm (default 5, Canon auto 2-sided)")
    ap.add_argument("--out", default="coptic_template.pdf")
    a = ap.parse_args()
    if a.pages < 1 or a.sheets_per_signature < 1:
        ap.error("--pages and --sheets-per-signature must be at least 1")
    sigs = build(a.out, a.pages, a.sheets_per_signature, a.safe_mm)
    fmt = lambda p: "blank" if p is None else p
    for s_i, sheets in enumerate(sigs, 1):
        for sh_i, (f, b) in enumerate(sheets, 1):
            print(f"Signature {s_i} sheet {sh_i}: front {fmt(f[0])}|{fmt(f[1])}  back {fmt(b[0])}|{fmt(b[1])}")
    print(f"wrote {a.out}")


if __name__ == "__main__":
    main()
