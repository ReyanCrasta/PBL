
// NutriPredict JavaScript

let latestReportData = null;
// Load food names from Flask backend
async function loadFoodSuggestions() {

    try {
        const response = await fetch("/api/foods");

        if (!response.ok) {
            throw new Error("Could not load food names.");
        }

        const foods = await response.json();

        const datalist = document.getElementById("food-suggestions");

        datalist.innerHTML = "";

        foods.forEach(food => {
            const option = document.createElement("option");
            option.value = food;
            datalist.appendChild(option);
        });

    } catch (error) {
        console.error("Food suggestions error:", error);
    }
}

document.addEventListener("DOMContentLoaded", loadFoodSuggestions);

let macroChartInstance = null;
let mineralChartInstance = null;

// Scroll to food analysis section
function startAnalysis() {
    document.getElementById("analyze").scrollIntoView({
        behavior: "smooth"
    });
}

// Add another food input row
function addFood() {
    const foodList = document.getElementById("food-list");

    const newRow = document.createElement("div");
    newRow.className = "food-row";

    newRow.innerHTML = `
        <input
    type="text"
    class="food-name"
    list="food-suggestions"
    placeholder="Enter food name"
    autocomplete="off"
>

        <input
            type="number"
            class="food-quantity"
            placeholder="Quantity (grams)"
            min="1"
        >

        <button type="button"
            class="remove-button"
            onclick="removeFood(this)">
            Remove
        </button>
    `;

    foodList.appendChild(newRow);
}

// Remove a food row
function removeFood(button) {
    const foodList = document.getElementById("food-list");

    if (foodList.children.length > 1) {
        button.parentElement.remove();
    } else {
        alert("At least one food item is required.");
    }
}

// Display nutrient cards
function displayNutrients(nutrients) {
    const nutrientDetails = [
        ["calories", "Calories", "kcal"],
        ["protein", "Protein", "g"],
        ["carbohydrates", "Carbohydrates", "g"],
        ["fat", "Fat", "g"],
        ["fiber", "Fibre", "g"],
        ["sugar", "Sugar", "g"],
        ["cholesterol", "Cholesterol", "mg"],
        ["sodium", "Sodium", "mg"],
        ["calcium", "Calcium", "mg"],
        ["iron", "Iron", "mg"],
        ["vitamin_c", "Vitamin C", "mg"]
    ];

    const grid = document.getElementById("nutrient-grid");

    grid.innerHTML = "";

    nutrientDetails.forEach(([key, label, unit]) => {
        const nutrient = nutrients[key];

        const value = nutrient && nutrient.value !== null
            ? `${nutrient.value} ${unit}`
            : "Incomplete data";

        const card = document.createElement("div");
        card.className = "nutrient-card";

        const heading = document.createElement("h4");
        heading.textContent = label;

        const paragraph = document.createElement("p");
        paragraph.textContent = value;

        card.appendChild(heading);
        card.appendChild(paragraph);

        grid.appendChild(card);
    });

    // Folate is not included until its dataset unit is verified.
    const folateCard = document.createElement("div");
    folateCard.className = "nutrient-card";

    const folateHeading = document.createElement("h4");
    folateHeading.textContent = "Folate";

    const folateValue = document.createElement("p");
    folateValue.textContent = "Unit to be verified";

    folateCard.appendChild(folateHeading);
    folateCard.appendChild(folateValue);

    grid.appendChild(folateCard);
}

// Display selected food items
function displayFoods(items) {
    const selectedFoods = document.getElementById("selected-foods");

    selectedFoods.innerHTML = "";

    items.forEach(item => {
        const li = document.createElement("li");

        li.textContent =
            `${item.name} - ${item.quantity} g`;

        selectedFoods.appendChild(li);
    });
}


// Create or update nutrition graphs
function displayGraphs(nutrients) {

    if (macroChartInstance) {
        macroChartInstance.destroy();
    }

    if (mineralChartInstance) {
        mineralChartInstance.destroy();
    }

    // Display values above the bars
    const valueLabelPlugin = {
        id: "valueLabels",

        afterDatasetsDraw(chart) {
            const ctx = chart.ctx;

            chart.data.datasets.forEach((dataset, datasetIndex) => {
                const meta = chart.getDatasetMeta(datasetIndex);

                meta.data.forEach((bar, index) => {
                    const value = dataset.data[index];

                    // Skip missing values
                    if (value === null || value === undefined) {
                        return;
                    }

                    ctx.save();
                    ctx.fillStyle = "#164b35";
                    ctx.font = "bold 12px Arial";
                    ctx.textAlign = "center";
                    ctx.fillText(
                        Number(value).toFixed(2),
                        bar.x,
                        bar.y - 8
                    );
                    ctx.restore();
                });
            });
        }
    };

    // Macronutrients
    const macroKeys = [
        "protein",
        "carbohydrates",
        "fat",
        "fiber",
        "sugar"
    ];

    const macroLabels = [
        "Protein",
        "Carbohydrates",
        "Fat",
        "Fibre",
        "Sugar"
    ];

    const macroValues = macroKeys.map(key =>
        nutrients[key]?.value ?? null
    );

    const macroCtx = document.getElementById("macroChart");

    macroChartInstance = new Chart(macroCtx, {
        type: "bar",

        data: {
            labels: macroLabels,

            datasets: [{
                label: "Amount (g)",
                data: macroValues,

                backgroundColor: [
                    "#17613e",
                    "#8bbf55",
                    "#c7e65b",
                    "#4b9b72",
                    "#a4c878"
                ],

                borderRadius: 8,
                maxBarThickness: 65
            }]
        },

        plugins: [valueLabelPlugin],

        options: {
            responsive: true,
            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 25
                }
            },

            plugins: {
                legend: {
                    labels: {
                        color: "#365b48",
                        font: {
                            size: 13
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (context.raw === null) {
                                return "Data unavailable";
                            }

                            return "Amount: " +
                                Number(context.raw).toFixed(2) + " g";
                        }
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#365b48"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Amount (g)"
                    }
                }
            }
        }
    });

    // Vitamins and minerals
    const mineralKeys = [
        "sodium",
        "calcium",
        "iron",
        "vitamin_c"
    ];

    const mineralLabels = [
        "Sodium",
        "Calcium",
        "Iron",
        "Vitamin C"
    ];

    const mineralValues = mineralKeys.map(key =>
        nutrients[key]?.value ?? null
    );

    const mineralCtx = document.getElementById("mineralChart");

    mineralChartInstance = new Chart(mineralCtx, {
        type: "bar",

        data: {
            labels: mineralLabels,

            datasets: [{
                label: "Amount (mg)",
                data: mineralValues,

                backgroundColor: [
                    "#17613e",
                    "#8bbf55",
                    "#c7e65b",
                    "#4b9b72"
                ],

                borderRadius: 8,
                maxBarThickness: 75
            }]
        },

        plugins: [valueLabelPlugin],

        options: {
            responsive: true,
            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 25
                }
            },

            plugins: {
                legend: {
                    labels: {
                        color: "#365b48",
                        font: {
                            size: 13
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (context.raw === null) {
                                return "Data unavailable";
                            }

                            return "Amount: " +
                                Number(context.raw).toFixed(2) + " mg";
                        }
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#365b48"
                    },
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Amount (mg)"
                    }
                }
            }
        }
    });
}

// Generate Nutrition Insights
function displayInsights(nutrients) {

    const insightsBox = document.getElementById("nutrition-insights");

    insightsBox.innerHTML = "";

    const insights = [
        {
            key: "calories",
            label: "Energy",
            unit: "kcal",
            message: "Total energy from your selected foods."
        },
        {
            key: "protein",
            label: "Protein",
            unit: "g",
            message: "Total protein from your selected foods."
        },
        {
            key: "fiber",
            label: "Fibre",
            unit: "g",
            message: "Total dietary fibre from your selected foods."
        },
        {
            key: "carbohydrates",
            label: "Carbohydrates",
            unit: "g",
            message: "Total carbohydrates from your selected foods."
        }
    ];

    insights.forEach(item => {

        const nutrient = nutrients[item.key];

        const card = document.createElement("div");
        card.className = "insight-card";

        const heading = document.createElement("h4");
        heading.textContent = item.label;

        const description = document.createElement("p");

        if (nutrient && nutrient.value !== null) {
            description.textContent =
                `${item.message} Amount: ${nutrient.value} ${item.unit}.`;
        } else {
            description.textContent =
                "This nutrient information is incomplete in the dataset.";
        }

        card.appendChild(heading);
        card.appendChild(description);

        insightsBox.appendChild(card);
    });
}


// Calculate nutrition using Flask backend
async function calculateNutrition() {

    const result = document.getElementById("result");

    const rows = document.querySelectorAll(".food-row");

    const foods = [];

    for (const row of rows) {

        const foodName = row.querySelector(".food-name").value.trim();

        const quantity = row.querySelector(".food-quantity").value;

        if (!foodName || !quantity) {
            alert("Please enter both food name and quantity.");
            return;
        }

        if (Number(quantity) <= 0) {
            alert("Quantity must be greater than zero.");
            return;
        }

        foods.push({
            food: foodName,
            quantity: Number(quantity)
        });
    }

    result.innerHTML = "<p>Calculating nutrients...</p>";

    try {

        const response = await fetch("/api/calculate", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                foods: foods
            })
        });

        const data = await response.json();
        latestReportData = data;

        if (!response.ok) {
            throw new Error(data.error || "Calculation failed.");
        }

        result.innerHTML = `
            <div class="result-heading">
                <h3>Nutrition Summary</h3>
                <p>Your calculated food nutrients</p>
            </div>
            <button type="button"
        class="download-button"
        onclick="downloadReport()">
    Download Nutrition Report (PDF)
</button>

            <h3>Selected Food Items</h3>
            <ul id="selected-foods"></ul>

            <h3 class="nutrient-title">Nutrient Breakdown</h3>

            <div class="nutrient-grid" id="nutrient-grid"></div>

            <div class="graph-section">
                <h3>Nutrition Visualization</h3>

                <div class="graph-card">
                    <h4>Macronutrient Analysis</h4>
                    <canvas id="macroChart"></canvas>
                </div>

                <div class="graph-card">
                    <h4>Vitamins and Minerals</h4>
                    <canvas id="mineralChart"></canvas>
                </div>
            </div>
                    <div class="insights-section">
    <h3>Nutrition Insights</h3>
    <div id="nutrition-insights"></div>
</div>
            <p class="result-note">
                These are educational estimates based on the
                selected dataset records and quantities.
                They are not a medical diagnosis.
            </p>
        `;

        displayFoods(data.items);

        displayNutrients(data.nutrients);

        displayGraphs(data.nutrients);
        displayInsights(data.nutrients);

    } catch (error) {

        result.innerHTML = "";

        const errorMessage = document.createElement("p");
        errorMessage.textContent = error.message;

        result.appendChild(errorMessage);

        console.error("NutriPredict error:", error);
    }
}

// Download Nutrition Report as PDF
async function downloadReport() {

    if (!latestReportData) {
        alert("Please calculate nutrition first.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const data = latestReportData;

    // Load NutriPredict logo
    let logoData = null;

    try {
        const response = await fetch("/logo.png");

        if (response.ok) {
            const blob = await response.blob();

            logoData = await new Promise((resolve, reject) => {
                const reader = new FileReader();

                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;

                reader.readAsDataURL(blob);
            });
        }
    } catch (error) {
        console.warn("Logo could not be loaded:", error);
    }

    // Dark green PDF header
    doc.setFillColor(11, 51, 38);
    doc.rect(0, 0, 210, 43, "F");

    // Add logo
    if (logoData) {
        doc.addImage(logoData, "PNG", 18, 7, 48, 28);
    }

    // Report title
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text("Nutrition Calculation Report", 75, 22);


   // Date
doc.setFontSize(10);
doc.setTextColor(0, 0, 0);
doc.text(
    "Date: " + new Date().toLocaleString(),
    20, 53
);

    // Selected foods
    doc.setFontSize(14);
    doc.text("Selected Food Items", 20, 68);

    doc.setFontSize(11);

    let y = 78;

    data.items.forEach(item => {
        doc.text(
            `${item.name} - ${item.quantity} g`,
            25, y
        );
        y += 8;
    });

    // Nutrient summary
    y += 8;

    doc.setFontSize(14);
    doc.text("Nutrient Summary", 20, y);

    y += 10;

    doc.setFontSize(10);

    const labels = {
        calories: "Calories",
        protein: "Protein",
        carbohydrates: "Carbohydrates",
        fat: "Fat",
        fiber: "Fibre",
        sugar: "Sugar",
        sodium: "Sodium",
        cholesterol: "Cholesterol",
        calcium: "Calcium",
        iron: "Iron",
        vitamin_c: "Vitamin C"
    };

    Object.entries(labels).forEach(([key, label]) => {

        const nutrient = data.nutrients[key];

        const value = nutrient && nutrient.value !== null
            ? `${nutrient.value} ${nutrient.unit}`
            : "Incomplete data";

        if (y > 260) {
            doc.addPage();
            y = 20;
        }

        doc.text(`${label}: ${value}`, 25, y);
        y += 8;
    });

    // Disclaimer
    if (y > 260) {
        doc.addPage();
        y = 20;
    }

    y += 10;

    doc.setFontSize(9);

    doc.text(
        "Educational nutrition information only.",
        20, y
    );

    doc.text(
        "This report is not a medical diagnosis.",
        20, y + 6
    );

    // Download PDF
    
// Add footer to every PDF page
const totalPages = doc.internal.getNumberOfPages();

for (let i = 1; i <= totalPages; i++) {

    doc.setPage(i);

    // Footer line
    doc.setDrawColor(23, 97, 62);
    doc.setLineWidth(0.5);
    doc.line(20, 280, 190, 280);

    // Footer text
    doc.setFontSize(9);
    doc.setTextColor(23, 97, 62);

    doc.text(
        "NutriPredict - Smart Nutrition",
        20,
        287
    );

    doc.text(
        "Understand your food. Explore your nutrition.",
        105,
        287
    );

    // Page number
    doc.text(
        "Page " + i + " of " + totalPages,
        190,
        294,
        { align: "right" }
    );
}

// Download PDF
doc.save("NutriPredict_Nutrition_Report.pdf");

}


function showNutrient(type) {

    const info = document.getElementById("nutrient-info");

    const nutrientData = {

        carbohydrates: {
            title: "Carbohydrates",
            description: "Carbohydrates are an important source of energy for the body.",
            foods: ["Rice", "Chapati", "Potatoes", "Oats", "Banana", "Millets","Corn","Sweet Potato","Whole Wheat Bread"]
        },

        protein: {
            title: "Protein",
            description: "Protein supports growth and helps repair body tissues.",
            foods: ["Dal", "Chickpeas", "Paneer", "Milk", "Eggs", "Soybeans", "Chicken","Moong Sprouts","Fish"]
        },

        fats: {
            title: "Healthy Fats",
            description: "Fats provide energy and help the body absorb certain vitamins.",
            foods: ["Almonds", "Walnuts", "Peanuts", "Flaxseeds", "Pistachios", "Vegetable Oils","Avocado","Chia Seeds","Coconut"]
        },

        vitamins: {
            title: "Vitamins",
            description: "Vitamins support different functions of the body.",
            foods: ["Orange", "Guava", "Papaya", "Carrot", "Spinach", "Amla"]
        },

        minerals: {
            title: "Minerals",
            description: "Minerals support bones, blood and other body functions.",
            foods: ["Ragi", "Milk", "Spinach", "Beans", "Nuts", "Dates"]
        },

        fibre: {
            title: "Dietary Fibre",
            description: "Dietary fibre supports healthy digestion.",
            foods: ["Oats", "Whole Grains", "Apples", "Carrot", "Beans", "Vegetables"]
        }
    };

    const selected = nutrientData[type];

info.innerHTML = `
    <h2>${selected.title}</h2>
    <p>${selected.description}</p>

    <h3>Foods containing ${selected.title}</h3>

    <div class="food-source-grid">
        ${selected.foods.map(food => `
            <div class="food-source-card"
                 style="background-image:
                 linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.65)),
                 url('${getFoodImage(food)}')">

                <h3>${food}</h3>
            </div>
        `).join("")}
    </div>
`;

function getFoodImage(food) {

    const images = {
        "Rice": "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=600",
        "Chapati": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600",
        "Potatoes": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600",
        "Oats": "https://tse2.mm.bing.net/th/id/OIP.McKsW9Hg66cG09iewDCmPwHaFr?r=0&pid=Api&h=220&P=0",
        "Banana": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600",
        "Millets": "https://images.unsplash.com/photo-1518843875459-f738682238a6?w=600",
        "Corn": "https://tse3.mm.bing.net/th/id/OIP.YXvGSPKhHGtdOSWApnrk_QHaE8?r=0&pid=Api&h=220&P=0",
        "Sweet Potato": "https://wallpapers.com/images/hd/isolated-sweet-potato-ewt6yxhzvj0bg5we.jpg",
        "Whole Wheat Bread": "https://tse4.mm.bing.net/th/id/OIP.XWZTJN9N6PHM8vlxNgpqLQHaLH?r=0&pid=Api&h=220&P=0",

        "Dal": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600",
        "Chickpeas": "https://joyfoodsunshine.com/wp-content/uploads/2023/08/crispy-roasted-chickpeas-recipe-2.jpg",
        "Paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600",
        "Milk": "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600",
        "Eggs": "https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=600",
        "Soybeans": "https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=600",
        "Chicken": "https://www.healthtoday.com/wp-content/uploads/2023/08/chicken-protein-3-1024x576.webp",
        "Moong Sprouts": "https://images.squarespace-cdn.com/content/v1/5ea040f559ec8929f4921981/1603893226441-TVST5B171EDUIW34PTVG/Sprouts.jpg",
        "Fish": "https://grishana.life/wp-content/uploads/2024/06/12-High-Protein-Fish-to-Add-to-Your-Diet.jpg",

        "Almonds": "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=600",
        "Walnuts": "https://cdn.pixabay.com/photo/2021/10/31/14/02/walnut-6757506_1280.jpg",
        "Peanuts": "https://images.unsplash.com/photo-1567892737950-30c4db37cd89?w=600",
        "Flaxseeds": "https://tse3.mm.bing.net/th/id/OIP.unX-2p4fDCdvfdZwZ1qrrwHaDr?r=0&pid=Api&h=220&P=0",
        "Pistachios": "https://tse2.mm.bing.net/th/id/OIP.l6Jh09mmquQPpwYEW0mjCwHaE8?r=0&pid=Api&h=220&P=0",
        "Vegetable Oils": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600",
        "Avocado": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQd8arZw3O--isE8M_CRyR9zWlllOQBYIDFb_1CiBxZhQ&s=10",
        "Chia Seeds": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVmnGemd9C8oSLCiLeHsuZ1bLuG2sfbJdFAJ4IC-xwAg&s=10",
        "Coconut": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNLva47WdmqboixzQpQlphsFxXYet5z6PctLT-45L1aA&s=10",
        "Amla": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTVuqT7bvLeFoHY7MeYV6V6LI_kN5fVfpVxvPCl97YmgA&s=10",
        "Orange":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRlPBf2wG-cBHgJa0oiZfdMREhzTRgRNtA1OtQbaBvQ0g&s=10",
        "Papaya": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-vt5qDyHohgvjiMo97vnkFT6a1KmBIFZAoY5VJPFkUg&s=10",
        "Carrot":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSdgzcrQwdIpc7FGO44YoysRU9UGFc1_vCEqcMZcoEHLA&s=10",
        "Guava": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRval8IrfEkJWMWKxhYg5FwTlWPNUcdlQpXerx87Xy4jw&s=10",
        "Spinach": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZ8XDcsA2Pa1cVTbAvzzCpja7EHX8rDY6JS1XjqMDYnQ&s=10",
        "Ragi": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUraptE_3H9cIHeHC_OenPKVlMSKCx_6aSlvx-N7Rz0Q&s=10",
        "Beans":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTRKA96t7GgdA_KDa-q7y812PALQ_oi0Sh-z-H9L0uhVA&s=10",
        "Nuts":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpH89zhjNUlq1gy9Mm4JpvMOLEgr9cLOyrJ0_n8CBjcA&s=10",
        "Dates": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSkTsGNdaEaKvG9TTWgFaIxDi7fwsKXYPQNAhxWatJXLg&s=10",
        "Apples":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRC8pirE8DLbuGxUwYk7vixD-zDY9oFSB_ZxX0aFilutQ&s=10",
        "Whole Grains":"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSzMF-UeLq9268A9ADVMz11rpF6AO8iX4eioJxnTHnI-Xkz466ehvjivgSC&s=10",
        "Vegetables": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQfoIZCZOkJq4Yg00gVdyXr49xxOJsFjSjABE_SAzOiDQ&s=10"
    };

    return images[food] || "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600";
}

}
