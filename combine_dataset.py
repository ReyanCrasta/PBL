
import pandas as pd
from pathlib import Path

folder = Path(__file__).resolve().parent

# Load datasets
daily = pd.read_csv(folder / "daily_food_nutrition_dataset.csv")
indian = pd.read_csv(folder / "Indian_Food_Nutrition_Processed.csv",
                     encoding="latin1")

# Standard format for daily food dataset
daily = daily.rename(columns={
    "Food_Item": "food_name",
    "Category": "category",
    "Calories (kcal)": "calories",
    "Protein (g)": "protein",
    "Carbohydrates (g)": "carbohydrates",
    "Fat (g)": "fat",
    "Fiber (g)": "fiber",
    "Sugars (g)": "sugar",
    "Sodium (mg)": "sodium",
    "Cholesterol (mg)": "cholesterol"
})

# Standard format for Indian food dataset
indian = indian.rename(columns={
    "Dish Name": "food_name",
    "Calories (kcal)": "calories",
    "Protein (g)": "protein",
    "Carbohydrates (g)": "carbohydrates",
    "Fats (g)": "fat",
    "Free Sugar (g)": "sugar",
    "Fibre (g)": "fiber",
    "Sodium (mg)": "sodium",
    "Calcium (mg)": "calcium",
    "Iron (mg)": "iron",
    "Vitamin C (mg)": "vitamin_c"
})

# Find folate column even if its unit symbol is incorrectly encoded
folate_column = next(
    (c for c in indian.columns if c.startswith("Folate")),
    None
)

if folate_column:
    indian = indian.rename(columns={folate_column: "folate"})

# Add source information
daily["source"] = "Daily Food Nutrition"
indian["source"] = "Indian Food Nutrition"

# Common columns
columns = [
    "food_name", "category", "calories", "protein",
    "carbohydrates", "fat", "fiber", "sugar",
    "sodium", "cholesterol", "calcium", "iron",
    "vitamin_c", "folate", "basis", "source"
]

# Arrange the two existing datasets
daily = daily.reindex(columns=columns)
indian = indian.reindex(columns=columns)

# Read the manually created Indian food dataset
manual = pd.read_csv(folder / "manual_indian_food.csv")
# Set the measurement basis
daily["basis"] = "per_serving"
indian["basis"] = "per_100g"
manual["basis"] = "per_100g"

# Arrange manual dataset columns in the same order
manual = manual.reindex(columns=columns)

# Combine all three datasets
combined = pd.concat(
    [daily, indian, manual],
    ignore_index=True
)
# Remove exact duplicate rows
before = len(combined)

combined = combined.drop_duplicates()

after = len(combined)
# Check missing values
print("\nMissing values in each column:")
print(combined.isnull().sum())

# Check measurement basis
print("\nMeasurement basis:")
print(combined["basis"].value_counts())

print("Duplicate rows removed:", before - after)
print("Records after cleaning:", after)

# Save the final dataset
output_path = folder / "nutripredict_dataset.csv"
combined.to_csv(output_path, index=False)
# Create dataset containing only per-100g foods
per_100g = combined[
    combined["basis"] == "per_100g"
].copy()

# Save the per-100g dataset
per_100g_path = folder / "nutripredict_per100g.csv"

per_100g.to_csv(per_100g_path, index=False)

print("Per-100g food records:", len(per_100g))
print("Per-100g dataset saved successfully!")

print("All three datasets combined successfully!")
print("Total food records:", len(combined))
print("Columns:", combined.columns.tolist())