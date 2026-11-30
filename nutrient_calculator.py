
import pandas as pd
from pathlib import Path

# Load dataset
folder = Path(__file__).resolve().parent
df = pd.read_csv(folder / "nutripredict_per100g.csv")

nutrients = {
    "calories": "kcal",
    "protein": "g",
    "carbohydrates": "g",
    "fat": "g",
    "fiber": "g",
    "sugar": "g",
    "sodium": "mg",
    "cholesterol": "mg",
    "calcium": "mg",
    "iron": "mg",
    "vitamin_c": "mg"
} 

# Store all selected foods
meal = []

print("===== NUTRIPREDICT MEAL CALCULATOR =====")

while True:

    food_name = input("\nEnter food name: ").strip()

    if not food_name:
        print("Please enter a food name.")
        continue

    matches = df[
        df["food_name"].astype(str).str.contains(
            food_name, case=False, na=False
        )
    ].reset_index(drop=True)

    if matches.empty:
        print("Food not found. Try another name.")
        continue

    print("\nMatching foods:")

    for i, row in matches.iterrows():
        print(f"{i + 1}. {row['food_name']} - {row['source']}")

    try:
        choice = int(input("\nSelect food number: "))

        if choice < 1 or choice > len(matches):
            print("Invalid selection.")
            continue

        quantity = float(input("Enter quantity in grams: "))

        if quantity <= 0:
            print("Quantity must be greater than zero.")
            continue

    except ValueError:
        print("Please enter a valid number.")
        continue

    selected = matches.iloc[choice - 1]

    # Calculate nutrients for this food
    food_result = {}

    for nutrient in nutrients:
        value = pd.to_numeric(
            pd.Series([selected[nutrient]]),
            errors="coerce"
        ).iloc[0]

        if pd.notna(value):
            food_result[nutrient] = value * quantity / 100
        else:
            food_result[nutrient] = None

    meal.append({
        "food": selected["food_name"],
        "source": selected["source"],
        "quantity": quantity,
        "nutrients": food_result
    })

    print(f"\n{selected['food_name']} added successfully!")

    again = input("Add another food? (yes/no): ").strip().lower()

    if again not in ["yes", "y"]:
        break

# Display meal details
print("\n===== YOUR MEAL =====")

for item in meal:
    print(
        f"\n{item['food']} - {item['quantity']} g"
        f"\nSource: {item['source']}"
    )

# Calculate total nutrients
print("\n===== TOTAL NUTRIENT SUMMARY =====")

for nutrient, unit in nutrients.items():

    values = [
        item["nutrients"][nutrient]
        for item in meal
    ]

    if all(value is not None for value in values):
        total = sum(values)
        print(f"{nutrient}: {total:.2f} {unit}")
    else:
        print(f"{nutrient}: Incomplete (some values unavailable)")

print("\nThank you for using NutriPredict!")

