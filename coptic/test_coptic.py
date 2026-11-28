"""Checks the generated template against the required Coptic sequence.

    python3 coptic/test_coptic.py
Needs `pdftotext` (poppler-utils) for the PDF content checks.
"""
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from coptic_template import SHEET_W, SHEET_H, build, impose  # noqa: E402

# The exact sequence from the spec: signature -> sheet -> (front, back) -> (left, right)
SPEC = [
    [((8, 1), (2, 7)), ((6, 3), (4, 5))],
    [((16, 9), (10, 15)), ((14, 11), (12, 13))],
    [((24, 17), (18, 23)), ((22, 19), (20, 21))],
]


def text(pdf, page, x, w):
    """Text from one rectangle of one PDF page (pdftotext crop box, in points)."""
    return subprocess.run(
        ["pdftotext", "-f", str(page), "-l", str(page),
         "-x", str(int(x)), "-y", "0", "-W", str(int(w)), "-H", str(int(SHEET_H)), pdf, "-"],
        capture_output=True, text=True, check=True).stdout


def main():
    assert impose(24, 2) == SPEC, impose(24, 2)

    # every page appears exactly once, for other sizes too
    for pages in (4, 8, 20, 24, 30, 48):
        for sps in (1, 2, 3):
            seen = sorted(p for sig in impose(pages, sps) for sheet in sig
                          for side in sheet for p in side if p)
            assert seen == list(range(1, pages + 1)), (pages, sps)

    with tempfile.TemporaryDirectory() as d:
        pdf = os.path.join(d, "t.pdf")
        build(pdf, 24, 2, 5)
        info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True, check=True).stdout
        assert re.search(r"^Pages:\s+12$", info, re.M), info
        size = re.search(r"^Page size:\s+([\d.]+) x ([\d.]+)", info, re.M)
        assert size and round(float(size[1])) == 842 and round(float(size[2])) == 595, info  # A4 landscape

        side = 0
        for s_i, sheets in enumerate(SPEC, 1):
            for sh_i, sheet in enumerate(sheets, 1):
                for label, (left, right) in zip(("FRONT", "BACK"), sheet):
                    side += 1
                    full = text(pdf, side, 0, SHEET_W)
                    assert f"SIGNATURE {s_i} of 3" in full and f"SHEET {sh_i} of 2" in full and label in full, (side, full)
                    # big page number sits in the correct half (the top-margin label is excluded
                    # by checking the number's own line)
                    lh = [l.strip() for l in text(pdf, side, 0, SHEET_W / 2 - 1).splitlines()]
                    rh = [l.strip() for l in text(pdf, side, SHEET_W / 2 + 1, SHEET_W / 2 - 1).splitlines()]
                    assert str(left) in lh, (side, "left", left, lh)
                    assert str(right) in rh, (side, "right", right, rh)
    print("all coptic tests passed")


if __name__ == "__main__":
    main()
