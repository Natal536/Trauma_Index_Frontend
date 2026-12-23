"""
Prepare the crime and violence data for the "אלימות ופשיעה" data exploration page.

Reads:  data_raw/Criminal.parquet   (Israel Police, one row per offense)
Writes: public/data/crimes.json     (one record per line)

Each output record counts offenses with the same quarter, district,
locality and offense group:
    {"month": "2022-10", "district": "מרכז", "locality": "יבנה", "group": "עבירות כלפי הרכוש", "count": 12}

- month:    the quarter, written as its FIRST month (Q1 -> "-01", Q2 -> "-04", Q3 -> "-07", Q4 -> "-10").
            The data is quarterly: the page shows it as quarters ("Q4 2022"); "YYYY-MM" keeps date comparisons and filters working the same as for monthly domains.
- district: police district (not the CBS district used for road accidents); null = unknown.
- locality: null = the offense was not recorded in a locality.
- No case IDs or other row-level details are written.

Requires pandas and pyarrow (pip install pyarrow).
Usage, from the project root:
    python scripts/prepare_crimes.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data_raw" / "Criminal.parquet"
OUTPUT = ROOT / "public" / "data" / "crimes.json"

# Only the columns the page needs (the file has 19)
COLUMNS = ["Year", "Quarter", "PoliceDistrict", "Yeshuv", "StatisticGroup"]

QUARTER_FIRST_MONTH = {"Q1": "01", "Q2": "04", "Q3": "07", "Q4": "10"}

# Police district names as shown on the page. Edit here to rename.
DISTRICT_NAMES = {
    "מחוז מרכז": "מרכז",
    "מחוז דרומי": "דרום",
    "מחוז תא": "תל אביב",
    "מחוז חוף": "חוף",
    "מחוז צפון": "צפון",
    "מחוז ירושלים": "ירושלים",
    "מחוז שי": "יהודה ושומרון",
}

# Rows that are not real offenses
DROP_GROUPS = ["שגיאת הזנה"]  # data entry errors


def prepare(df: pd.DataFrame) -> pd.DataFrame:
    """Raw offense rows -> one row per (month, district, locality, group) with a count."""
    df = df[COLUMNS].copy()

    # 1. Drop data entry errors
    is_error = df["StatisticGroup"].isin(DROP_GROUPS)
    print(f"Dropped {is_error.sum():,} rows marked as data entry errors")
    df = df[~is_error]

    # 2. Quarter -> first month of the quarter: 2022 + "Q4" -> "2022-10"
    unknown_quarters = set(df["Quarter"].dropna().unique()) - set(QUARTER_FIRST_MONTH)
    if unknown_quarters:
        raise ValueError(f"Unknown quarter values: {unknown_quarters}")
    df["month"] = df["Year"].astype(str) + "-" + df["Quarter"].map(QUARTER_FIRST_MONTH)

    # 3. District: readable names; "כל הארץ" and missing become null (unknown)
    names = df["PoliceDistrict"].str.strip()
    unknown_districts = set(names.dropna().unique()) - set(DISTRICT_NAMES) - {"כל הארץ"}
    if unknown_districts:
        print(f"WARNING: district names not in DISTRICT_NAMES, kept as is: {sorted(unknown_districts)}")
    df["district"] = names.map(lambda name: DISTRICT_NAMES.get(name, name) if isinstance(name, str) else None)
    df.loc[names == "כל הארץ", "district"] = None
    print(f"Offenses with no district: {df['district'].isna().sum():,}")

    # 4. Locality and offense group, trimmed
    df["locality"] = df["Yeshuv"].str.strip()
    df["group"] = df["StatisticGroup"].str.strip()
    print(f"Offenses with no locality: {df['locality'].isna().sum():,}")

    # 5. Count offenses per combination (dropna=False keeps the null district/locality groups)
    counts = (
        df.groupby(["month", "district", "locality", "group"], dropna=False)
        .size()
        .reset_index(name="count")
        .sort_values(["month", "district", "locality", "group"], na_position="last")
    )
    return counts


def write_json_lines(counts: pd.DataFrame, path: Path) -> None:
    """A JSON array with one record per line: small diffs in git, easy to read."""
    # NaN -> None, so it is written as JSON null; numpy numbers -> plain int
    records = counts.astype(object).where(counts.notna(), None).to_dict("records")
    lines = [json.dumps(record, ensure_ascii=False, default=int) for record in records]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")


def main() -> None:
    raw = pd.read_parquet(SOURCE, columns=COLUMNS)
    print(f"Read {len(raw):,} offenses, years: {sorted(int(year) for year in raw['Year'].unique())}")

    counts = prepare(raw)
    write_json_lines(counts, OUTPUT)

    print(f"Wrote {len(counts):,} records ({counts['count'].sum():,} offenses) to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()