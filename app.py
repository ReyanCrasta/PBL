
from flask import Flask, request, jsonify, send_from_directory
import pandas as pd
from pathlib import Path

# Project folder
folder = Path(__file__).resolve().parent

# Serve your existing frontend folder
app = Flask(
    __name__,
    static_folder=str(folder / "frontend"),
    static_url_path=""
)

# Load dataset
data_path = folder / "nutripredict_per100g.csv"
df = pd.read_csv(data_path)

# Nutrients and their units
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

# Convert nutrient columns to numbers
for column in nutrients:
    df[column] = pd.to_numeric(df[column], errors="coerce")


# Open NutriPredict homepage
@app.route("/")
def home():
    return send_from_directory(
        app.static_folder,
        "index.html"
    )


# API for nutrient calculation
@app.route("/api/calculate", methods=["POST"])
def calculate():

    data = request.get_json(silent=True)

    if not data or not isinstance(data.get("foods"), list):
        return jsonify({
            "error": "Invalid food information."
        }), 400

    selected_items = []

    totals = {
        name: 0.0 for name in nutrients
    }

    complete = {
        name: True for name in nutrients
    }

    try:

        for item in data["foods"]:

            food_name = str(item.get("food", "")).strip()

            quantity = float(item.get("quantity", 0))

            if not food_name:
                return jsonify({
                    "error": "Please enter a food name."
                }), 400

            if quantity <= 0:
                return jsonify({
                    "error": "Quantity must be greater than zero."
                }), 400

            # Search food in dataset
            matches = df[
                df["food_name"].astype(str).str.strip().str.lower()
                == food_name.lower()
            ]

            if matches.empty:
                return jsonify({
                    "error": "Food not found: " + food_name
                }), 404

            # Use the first matching record for now
            food = matches.iloc[0]

            selected_items.append({
                "name": food_name,
                "quantity": quantity,
                "source": str(food.get("source", ""))
            })

            # Calculate nutrients
            for nutrient in nutrients:

                value = food[nutrient]

                if pd.isna(value):
                    complete[nutrient] = False

                else:
                    totals[nutrient] += (
                        float(value) * quantity / 100
                    )

        if not selected_items:
            return jsonify({
                "error": "Please add at least one food item."
            }), 400

        # Prepare results
        results = {}

        for nutrient, unit in nutrients.items():

            if complete[nutrient]:
                results[nutrient] = {
                    "value": round(totals[nutrient], 2),
                    "unit": unit
                }

            else:
                results[nutrient] = {
                    "value": None,
                    "unit": unit
                }

        return jsonify({
            "success": True,
            "items": selected_items,
            "nutrients": results,
            "message": "Nutrient calculation completed."
        })

    except (ValueError, TypeError):
        return jsonify({
            "error": "Please enter valid food quantities."
        }), 400

    except Exception:
        app.logger.exception("Nutrient calculation failed")
        return jsonify({
            "error": "An unexpected error occurred."
        }), 500


@app.route("/api/foods", methods=["GET"])
def get_foods():
    food_names = sorted(
        df["food_name"].dropna().astype(str).str.strip().unique().tolist()
    )

    return jsonify(food_names)

if __name__ == "__main__":
    app.run(debug=True)
