# data_raw

Raw data files. Not in git - download them and place them here:

- `Accidents.xlsx` - road accidents data from the CBS (למ"ס)
- `locality_codes.csv` - locality codes, from data.gov.il
- `Criminal.parquet` - crime data from the Israel Police (needs `pip install pyarrow`)

Then run, from the project root:

    python scripts/prepare_road_accidents.py
