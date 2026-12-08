#!/usr/bin/env python3
"""Builds the data-only migration that fills public.foods from USDA FoodData Central generic foods.

Source and licence: USDA FoodData Central (https://fdc.nal.usda.gov), public domain under CC0 1.0.
Credit it as "USDA FoodData Central". Only generic foods are used (no branded foods).

Research/build script, not app code. From https://fdc.nal.usda.gov/download-datasets/ download the
CSV bulk files for these three datasets, unzip each one into the same parent folder, then:

    python3 scripts/build-foods-seed.py <folder> > migration.sql

    FoodData_Central_foundation_food_csv_<date>.zip   Foundation Foods   -> source 'usda_foundation'
    FoodData_Central_sr_legacy_food_csv_2018-04.zip   SR Legacy          -> source 'usda_sr_legacy'
    FoodData_Central_survey_food_csv_<date>.zip       FNDDS (Survey)     -> source 'usda_fndds'

The script finds each unzipped dataset folder by name anywhere under <folder>. It only reads the CSVs.

Rules (never invent values):
  - All FDC nutrient amounts in these datasets are per 100 g of food.
  - Energy: nutrient 1008 (Energy, kcal); if missing, 2047 (Atwater General) then 2048 (Atwater Specific).
  - Protein 1003, fat 1004, carbs 1005 (by difference), else 1050 (by summation), else 2039; fiber 1079.
  - FNDDS food_nutrient.csv uses the old nutrient numbers (208, 203, ...) instead of ids; they are mapped
    through that dataset's nutrient.csv.
  - Carbs by difference is 100 g minus water, protein, fat and ash, so lean meat and fish can come out
    slightly negative (down to -1.0 g); those are stored as 0. Anything lower is skipped.
  - Foods missing energy, protein, carbs or fat, or with a value outside the table's check ranges, are
    skipped. Fiber outside its range becomes null.
  - Portions: food_portion rows with gram_weight > 0, labelled from portion_description (FNDDS) or
    amount + measure unit + modifier, deduplicated, ordered by seq_num, at most 8. Rounded to 0.1.
  - Output is ordered by source, then name, then FDC id, so reruns give the same file.
"""
import csv
import json
import sys
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

DATASETS = [  # (source, folder-name fragment, food.csv data_type to keep)
    ("usda_foundation", "foundation_food_csv", "foundation_food"),
    ("usda_sr_legacy", "sr_legacy_food_csv", "sr_legacy_food"),
    ("usda_fndds", "survey_food_csv", "survey_fndds_food"),
]
ENERGY = ("1008", "2047", "2048")
PROTEIN = ("1003",)
FAT = ("1004",)
CARBS = ("1005", "1050", "2039")
FIBER = ("1079",)
WANTED = set(ENERGY + PROTEIN + FAT + CARBS + FIBER)
CARB_RESIDUAL_FLOOR = Decimal("-1.0")
MAX_PORTIONS = 8
BATCH = 500

skipped = {}


def skip(source, reason):
    skipped[(source, reason)] = skipped.get((source, reason), 0) + 1


def rows(path):
    with open(path, encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


def r1(value):
    return Decimal(value).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)


def first(values, ids):
    for i in ids:
        if i in values:
            return values[i]
    return None


def amount_text(amount):
    if not amount:
        return ""
    d = Decimal(amount).normalize()
    return format(d, "f")


def load(source, folder, data_type):
    foods = {r["fdc_id"]: r for r in rows(folder / "food.csv") if r["data_type"] == data_type}

    if (folder / "wweia_food_category.csv").exists():
        categories = {r["wweia_food_category"]: r["wweia_food_category_description"]
                      for r in rows(folder / "wweia_food_category.csv")}
    elif (folder / "food_category.csv").exists():
        categories = {r["id"]: r["description"] for r in rows(folder / "food_category.csv")}
    else:
        categories = {}

    # FNDDS stores nutrient numbers in food_nutrient.nutrient_id; map them to ids.
    nutrient_ids = {}
    for r in rows(folder / "nutrient.csv"):
        nbr = (r.get("nutrient_nbr") or "").strip()
        if nbr:
            nbr = nbr[:-2] if nbr.endswith(".0") else nbr
            nutrient_ids.setdefault(nbr, r["id"])  # ids start at 1001, numbers are below 1000
    ids_in_file = {r["id"] for r in rows(folder / "nutrient.csv")}

    nutrients = {}
    for r in rows(folder / "food_nutrient.csv"):
        if r["fdc_id"] not in foods or not r["amount"]:
            continue
        nid = r["nutrient_id"] if r["nutrient_id"] in ids_in_file else nutrient_ids.get(r["nutrient_id"])
        if nid in WANTED:
            nutrients.setdefault(r["fdc_id"], {})[nid] = Decimal(r["amount"])

    units = {r["id"]: r["name"] for r in rows(folder / "measure_unit.csv")}
    portions = {}
    for r in rows(folder / "food_portion.csv"):
        if r["fdc_id"] not in foods or not r["gram_weight"] or Decimal(r["gram_weight"]) <= 0:
            continue
        description = (r["portion_description"] or "").strip()
        if description:
            label = description
        else:
            unit = units.get(r["measure_unit_id"], "")
            unit = "" if unit == "undetermined" else unit
            modifier = (r["modifier"] or "").strip()
            label = " ".join(p for p in (amount_text(r["amount"]), unit) if p)
            if modifier:
                label = f"{label}, {modifier}" if unit else f"{label} {modifier}".strip()
        label = " ".join(label.split())[:80]
        if not label:
            continue
        seq = int(r["seq_num"]) if r["seq_num"] else 10**9
        portions.setdefault(r["fdc_id"], []).append((seq, int(r["id"]), label, r1(r["gram_weight"])))

    out = []
    for fdc_id, food in foods.items():
        values = nutrients.get(fdc_id, {})
        kcal, protein, fat, carbs = (first(values, ids) for ids in (ENERGY, PROTEIN, FAT, CARBS))
        if None in (kcal, protein, fat, carbs):
            skip(source, "missing energy, protein, carbs or fat")
            continue
        kcal, protein, fat, carbs = r1(kcal), r1(protein), r1(fat), r1(carbs)
        if CARB_RESIDUAL_FLOOR <= carbs < 0 and "1005" in values:
            carbs = Decimal("0.0")  # "by difference" is a residual; a tiny negative means none
        if not (0 <= kcal <= 950 and all(0 <= v <= 100 for v in (protein, fat, carbs))):
            skip(source, "value outside check range")
            continue
        fiber = first(values, FIBER)
        fiber = r1(fiber) if fiber is not None and 0 <= r1(fiber) <= 100 else None
        name = " ".join(food["description"].split())
        if not 1 <= len(name) <= 200:
            skip(source, "name empty or over 200 characters")
            continue
        category = categories.get(food["food_category_id"] or "")
        category = category[:120] if category else None
        seen, kept = set(), []
        for _, _, label, grams in sorted(portions.get(fdc_id, [])):
            key = (label.lower(), grams)
            if key in seen:
                continue
            seen.add(key)
            kept.append({"label": label, "grams": float(grams)})
            if len(kept) == MAX_PORTIONS:
                break
        out.append((source, name, int(fdc_id), category, kcal, protein, carbs, fat, fiber, kept))
    return out


def q(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    root = Path(sys.argv[1])
    all_rows, releases = [], []
    for source, fragment, data_type in DATASETS:
        matches = sorted(p.parent for p in root.rglob("food.csv") if fragment in p.parent.name)
        if not matches:
            sys.exit(f"no unzipped folder containing '{fragment}' under {root}")
        folder = matches[-1]
        releases.append(f"{folder.name} -> {source}")
        all_rows += load(source, folder, data_type)

    # Foundation lists some foods twice under different FDC ids with near-identical values: keep the newest
    # (highest id) per name, so a search doesn't show the same food twice.
    newest = {}
    for r in all_rows:
        if r[0] == "usda_foundation":
            key = r[1].lower()
            if key not in newest or int(r[2]) > int(newest[key][2]):
                newest[key] = r
    all_rows = [r for r in all_rows if r[0] != "usda_foundation" or newest[r[1].lower()] is r]
    all_rows.sort(key=lambda r: (r[0], r[1].lower(), r[1], r[2]))
    counts = {}
    for r in all_rows:
        counts[r[0]] = counts.get(r[0], 0) + 1

    print("-- Generic foods for nutrition logging, loaded from USDA FoodData Central.")
    print("-- Source: USDA FoodData Central, https://fdc.nal.usda.gov/download-datasets/")
    print('-- Licence: public domain (CC0 1.0). Credit: "USDA FoodData Central".')
    print("-- Datasets (CSV bulk downloads, fetched 2026-12-08):")
    for line in releases:
        print(f"--   {line}")
    print("-- Nutrients are per 100 g as published; rounded to 0.1. Foods missing energy, protein, carbs or fat")
    print("-- were left out, never estimated. Carbs by difference between -1.0 and 0 (lean meat, fish) is stored as 0.")
    print("-- Rows: " + ", ".join(f"{k} {v}" for k, v in counts.items()) + f", total {len(all_rows)}.")
    print("-- Foundation foods listed twice under one name keep only the newest FDC id.")
    print("-- Data-only and additive: inserts rows into public.foods and skips any that already exist.")
    print("-- Generated by scripts/build-foods-seed.py. Do not edit by hand; rerun the script instead.")
    for i in range(0, len(all_rows), BATCH):
        print()
        print("insert into public.foods (source, source_id, name, category, kcal_100g, protein_100g, carbs_100g, "
              "fat_100g, fiber_100g, portions) values")
        values = []
        for source, name, fdc_id, category, kcal, protein, carbs, fat, fiber, portions in all_rows[i : i + BATCH]:
            portions_json = json.dumps(portions, ensure_ascii=False, separators=(",", ":"))
            values.append(
                f"({q(source)}, {q(str(fdc_id))}, {q(name)}, {q(category) if category else 'null'}, {kcal}, "
                f"{protein}, {carbs}, {fat}, {fiber if fiber is not None else 'null'}, {q(portions_json)}::jsonb)")
        print(",\n".join(values))
        print("on conflict (source, source_id) do nothing;")

    for (source, reason), n in sorted(skipped.items()):
        print(f"skipped {source}: {n} ({reason})", file=sys.stderr)
    print("kept " + ", ".join(f"{k}: {v}" for k, v in counts.items()), file=sys.stderr)


if __name__ == "__main__":
    main()
