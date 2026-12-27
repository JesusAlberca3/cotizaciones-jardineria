#!/usr/bin/env python3
"""Lee el Excel de precios y muestra un resumen para actualizar data/precios.json."""

from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
EXCEL = ROOT / "datos" / "Precios para cotización.xlsx"


def main() -> None:
    if not EXCEL.exists():
        raise SystemExit(f"No encontré el Excel en {EXCEL}")

    libro = openpyxl.load_workbook(EXCEL, data_only=True)
    hoja = libro.active
    print(f"Hoja: {hoja.title}")
    for fila in hoja.iter_rows(min_row=1, max_row=hoja.max_row, max_col=2, values_only=True):
        concepto, precio = fila
        if concepto or precio:
            print(f"- {concepto or ''} | {precio or ''}")


if __name__ == "__main__":
    main()
