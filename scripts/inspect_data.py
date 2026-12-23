"""
Print the structure of a raw data file: columns, types, sample rows,
and the distinct values of short columns.

Usage (from the project root):
    python scripts/inspect_data.py data_raw/<file>.parquet
"""
import sys

import pandas as pd

path = sys.argv[1]
df = pd.read_parquet(path)

print(f"Rows: {len(df):,}   Columns: {len(df.columns)}\n")

print("== Columns and types ==")
print(df.dtypes.to_string(), "\n")

print("== First 5 rows ==")
with pd.option_context("display.max_columns", None, "display.width", 200):
    print(df.head(5).to_string(), "\n")

print("== Values per column ==")
for col in df.columns:
    distinct = df[col].nunique(dropna=True)
    missing = df[col].isna().sum()
    print(f"\n-- {col}: {distinct:,} distinct values, {missing:,} missing")
    # Short lists (categories, years, districts) are shown in full; long ones only as a sample
    if distinct <= 30:
        print(df[col].value_counts(dropna=False).to_string())
    else:
        print("sample:", list(df[col].dropna().unique()[:10]))