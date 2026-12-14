"""
Prepare road accident data for the Trauma Index dashboard.

Reads the CBS road accidents Excel file (one sheet per year, plus a labels
sheet) and the localities list, counts accidents per month, district, locality
and severity, and save a small JSON file that the site loads from public/data.

Steps:
  1. Read    - Load every year sheet and combine them into one table.
               Only the 5 needed columns (out of 45) are read.
  2. Labels  - Translate codes to Hebrew text using the labels file
               (table 4 = severity, table 77 = district).
  3. Month   - Build a sortable "YYYY-MM" string from year and month.
  4. Locality- Locality code 0 or empty = accident outside a locality (inter-city road), stored as null. Other codes are replaced by
               the locality name from data_raw/locality_codes.csv; codes with no name are kept as "סמל <code>" and listed in a warning.
  5. Count   - Group by month, district, locality and severity and count
               rows. Each output row says how many accidents share those values.
               Totals are kept; per-accident detail (hour, weather, location...)
               is dropped because the screen does not use it.
  6. Checks  - Verify the sum of counts equals the number of accidents, warn on
               unknown severity codes, print totals per year and per severity.
  7. Save    - Write compact UTF-8 JSON to public/data/road_accidents.json.

The raw files are not modified. To add a dimension later (e.g. accident type),
add its column to COLUMNS and to the groupby, then run the script again.

Run from the project root:
    pip install pandas openpyxl
    python scripts/prepare_road_accidents.py
"""

import json
from pathlib import Path

import pandas as pd

# ---------- Settings ----------
PROJECT_ROOT = Path(__file__).resolve().parent.parent

RAW_FILE = PROJECT_ROOT / "data_raw" / "Accidents.xlsx"   # CBS Excel file: one sheet per year + labels sheet
LABELS_SHEET = "Labels"                                   # name of the labels sheet inside RAW_FILE
LOCALITIES_FILE = PROJECT_ROOT / "data_raw" / "locality_codes.csv"  # locality code -> name (data.gov.il)
OUTPUT_FILE = PROJECT_ROOT / "public" / "data" / "road_accidents.json"

# Table numbers (MS_TAVLA) in the labels sheet
SEVERITY_TABLE = 4    # accident severity
DISTRICT_TABLE = 77   # district

# The only columns we need, out of 45
COLUMNS = ["SHNAT_TEUNA", "HODESH_TEUNA", "HUMRAT_TEUNA", "MAHOZ", "SEMEL_YISHUV"]


def read_labels(path: Path) -> pd.DataFrame:
    """Read the labels file: columns MS_TAVLA, KOD, TEUR."""
    if path.suffix.lower() == ".csv":
        # Hebrew CSV files are sometimes encoded as windows-1255 instead of UTF-8
        try:
            return pd.read_csv(path, encoding="utf-8-sig")
        except UnicodeDecodeError:
            return pd.read_csv(path, encoding="cp1255")
    return pd.read_excel(path)


def read_localities(path: Path) -> dict[int, str]:
    """Read the localities list (data.gov.il) and return {locality code: name}."""
    # The file from data.gov.il is Hebrew windows-1255, not UTF-8; try both
    try:
        df = pd.read_csv(path, encoding="utf-8-sig", dtype=str)
    except UnicodeDecodeError:
        df = pd.read_csv(path, encoding="cp1255", dtype=str)

    # Column names and values come with extra spaces ("1331 ", "בת ים ")
    df.columns = df.columns.str.strip()
    codes = pd.to_numeric(df["סמל_ישוב"].str.strip(), errors="coerce")
    names = df["שם_ישוב"].str.strip()
    return {int(c): n for c, n in zip(codes, names) if pd.notna(c) and isinstance(n, str)}

def label_map(labels: pd.DataFrame, table: int) -> dict[int, str]:
    """Return a code -> description dict for one table, e.g. {1: 'קטלנית', 2: 'קשה', 3: 'קלה'}."""
    rows = labels[labels["MS_TAVLA"] == table]
    return {int(k): str(v).strip() for k, v in zip(rows["KOD"], rows["TEUR"])}


def main() -> None:
    # 1. Read all year sheets (sheets named like "2022") into one table
    excel = pd.ExcelFile(RAW_FILE)
    year_sheets = [name for name in excel.sheet_names if name.strip().isdigit()]
    print(f"Sheets in file: {excel.sheet_names}")
    sheets = {name: excel.parse(name, usecols=COLUMNS) for name in year_sheets}
    for name, sheet in sheets.items():
        print(f"Sheet {name}: {len(sheet):,} rows")
    df = pd.concat(sheets.values(), ignore_index=True)

    # 2. Translate codes to Hebrew text
    labels = excel.parse(LABELS_SHEET)
    severity = label_map(labels, SEVERITY_TABLE)
    districts = label_map(labels, DISTRICT_TABLE)

    df["severity"] = df["HUMRAT_TEUNA"].map(severity)
    df["district"] = df["MAHOZ"].map(districts).fillna("לא ידוע")  # "unknown"

    # 3. Month as a sortable "YYYY-MM" string (zfill pads 1 -> "01")
    df["month"] = (
        df["SHNAT_TEUNA"].astype(int).astype(str)
        + "-"
        + df["HODESH_TEUNA"].astype(int).astype(str).str.zfill(2)
    )

        # 4. Locality: code 0 or empty = accident outside a locality (inter-city road) -> null.
    #    Other codes are replaced by the locality name.
    localities = read_localities(LOCALITIES_FILE)
    codes = pd.to_numeric(df["SEMEL_YISHUV"], errors="coerce").fillna(0).astype(int)

    unknown = codes[(codes != 0) & ~codes.isin(list(localities))]
    if len(unknown):
        print(f"Warning: {unknown.nunique()} locality codes have no name "
              f"({len(unknown):,} accidents): {unknown.value_counts().to_dict()}")

    df["locality"] = [
        None if c == 0 else localities.get(c, f"סמל {c}")  # "code 1234" if the name is missing
        for c in codes
    ]

    # 5. Count accidents for each combination of month, district, locality and severity
    summary = (
        df.groupby(["month", "district", "locality", "severity"], dropna=False)
        .size()
        .reset_index(name="count")
        .sort_values(["month", "district", "severity"])
    )

    # 6. Sanity checks: no accident was lost along the way
    assert summary["count"].sum() == len(df), "Sum of counts does not match number of accidents!"
    unknown_severity = df["severity"].isna().sum()
    if unknown_severity:
        print(f"Warning: {unknown_severity} accidents with an unknown severity code")

    print(f"\nTotal accidents: {len(df):,}")
    print(df.groupby("SHNAT_TEUNA").size().rename("accidents per year").to_string())
    print(df.groupby("severity").size().rename("accidents per severity").to_string())
    print(f"Accidents outside a locality: {df['locality'].isna().sum():,}")

    # 7. Save as JSON, one record per line: compact, but easy to read and to diff in git.
    #    ensure_ascii=False keeps Hebrew readable instead of \uXXXX codes.
    records = summary.astype(object).where(summary.notna(), None).to_dict(orient="records")
    lines = [json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in records]
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(lines) + "\n]\n")

    size_kb = OUTPUT_FILE.stat().st_size / 1024
    print(f"\nSaved {len(records):,} rows ({size_kb:.0f} KB) to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()