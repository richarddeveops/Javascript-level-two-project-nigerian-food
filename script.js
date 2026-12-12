const apiUrl = "https://mongotest2026.vercel.app/api/foods";

let allFoods = [];
let displayedFoods = [];
let favoriteFoods = [];
let showingFavorites = false;
let showingAll = false;
let selectedFood = null;

function getFavorites() {
    let savedFavorites = localStorage.getItem("choplifeFavorites");

    if (savedFavorites) {
        favoriteFoods = JSON.parse(savedFavorites);
    } else {
        favoriteFoods = [];
    }

    if (Array.isArray(favoriteFoods) === false) {
        favoriteFoods = [];
    }

    updateFavoriteCount();
}

function saveFavorites() {
    localStorage.setItem("choplifeFavorites", JSON.stringify(favoriteFoods));
    updateFavoriteCount();
}

function updateFavoriteCount() {
    document.getElementById("favoriteCount").innerHTML = favoriteFoods.length;
}

async function getFoods() {
    document.getElementById("loadingState").style.display = "block";
    document.getElementById("errorState").style.display = "none";
    document.getElementById("emptyState").style.display = "none";
    document.getElementById("foodGrid").innerHTML = "";
    document.getElementById("resultsText").innerHTML = "Loading Nigerian dishes...";

    let response = await fetch(apiUrl);

    if (response.ok === false) {
        document.getElementById("loadingState").style.display = "none";
        document.getElementById("errorState").style.display = "block";
        document.getElementById("errorMessage").innerHTML = "The food service returned an error. Please try again.";
        document.getElementById("resultsText").innerHTML = "Food collection unavailable";
        return;
    }

    let result = await response.json();

    if (Array.isArray(result)) {
        allFoods = result;
    } else if (result.data && Array.isArray(result.data)) {
        allFoods = result.data;
    } else if (result.foods && Array.isArray(result.foods)) {
        allFoods = result.foods;
    } else {
        document.getElementById("loadingState").style.display = "none";
        document.getElementById("errorState").style.display = "block";
        document.getElementById("errorMessage").innerHTML = "The API returned data in an unexpected format.";
        document.getElementById("resultsText").innerHTML = "Food collection unavailable";
        return;
    }

    fillFilterOptions();
    showingFavorites = false;
    showingAll = false;
    document.getElementById("favoritesButton").style.background = "transparent";
    filterFoods();

    document.getElementById("loadingState").style.display = "none";
}
function fillFilterOptions() {
    let categories = [];
    let regions = [];
    let categorySelect = document.getElementById("categoryFilter");
    let regionSelect = document.getElementById("regionFilter");
    categorySelect.innerHTML = '<option value="">All categories</option>';
    regionSelect.innerHTML = '<option value="">All regions</option>';

    for (let i = 0; i < allFoods.length; i++) {
        let category = allFoods[i].category;
        let region = allFoods[i].region;
        if (category && categories.indexOf(category) === -1) {
            categories.push(category);
        }
        if (region && regions.indexOf(region) === -1) {
            regions.push(region);
        }
    }

    categories.sort();
    regions.sort();
    for (let i = 0; i < categories.length; i++) {
        categorySelect.innerHTML += '<option value="' + categories[i] + '">' + categories[i] + '</option>';
    }
    for (let i = 0; i < regions.length; i++) {
        regionSelect.innerHTML += '<option value="' + regions[i] + '">' + regions[i] + '</option>';
    }
}

function searchFoods() {
    filterFoods();
}

function filterFoods() {
    let searchText = document.getElementById("searchInput").value.toLowerCase().trim();
    let selectedCategory = document.getElementById("categoryFilter").value;
    let selectedRegion = document.getElementById("regionFilter").value;
    let vegetarianOnly = document.getElementById("vegetarianFilter").checked;
    let spicyOnly = document.getElementById("spicyFilter").checked;
    let filteredFoods = [];

    for (let i = 0; i < allFoods.length; i++) {
        let food = allFoods[i];
        let foodName = food.name ? food.name.toLowerCase() : "";
        let foodDescription = food.description ? food.description.toLowerCase() : "";
        let foodIngredients = "";

        if (Array.isArray(food.ingredients)) {
            for (let j = 0; j < food.ingredients.length; j++) {
                foodIngredients += food.ingredients[j].toLowerCase() + " ";
            }
        }

        let matchesSearch = foodName.indexOf(searchText) !== -1 ||
            foodDescription.indexOf(searchText) !== -1 ||
            foodIngredients.indexOf(searchText) !== -1;
        let matchesCategory = selectedCategory === "" || food.category === selectedCategory;
        let matchesRegion = selectedRegion === "" || food.region === selectedRegion;
        let matchesVegetarian = vegetarianOnly === false || food.isVegetarian === true;
        let matchesSpicy = spicyOnly === false || food.isSpicy === true;

        if (matchesSearch && matchesCategory && matchesRegion && matchesVegetarian && matchesSpicy) {
            filteredFoods.push(food);
        }
    }

    if (showingFavorites) {
        let savedFoods = [];
        for (let i = 0; i < filteredFoods.length; i++) {
            if (isFavorite(filteredFoods[i].id)) {
                savedFoods.push(filteredFoods[i]);
            }
        }
        filteredFoods = savedFoods;
    }

    displayedFoods = filteredFoods;
    showingAll = false;
    displayFoods();
}

function displayFoods() {
    let foodGrid = document.getElementById("foodGrid");
    let emptyState = document.getElementById("emptyState");
    let loadMoreWrap = document.getElementById("loadMoreWrap");
    foodGrid.innerHTML = "";

    if (displayedFoods.length === 0) {
        emptyState.style.display = "block";
        foodGrid.style.display = "none";
        loadMoreWrap.style.display = "none";
        document.getElementById("resultsText").innerHTML = "No dishes to show";
        return;
    }

    emptyState.style.display = "none";
    foodGrid.style.display = "grid";
    let foodLimit = displayedFoods.length;
    if (showingAll === false && foodLimit > 9) {
        foodLimit = 9;
    }

    for (let i = 0; i < foodLimit; i++) {
        let food = displayedFoods[i];
        let imageUrl = getFoodImage(food);
        let foodPrice = food.price ? "₦" + Number(food.price) : "";
        let prepTime = food.preparationTime ? food.preparationTime : "Not listed";
        let calories = food.calories ? food.calories + " kcal" : "Calories not listed";
        let category = food.category ? food.category : "Nigerian dish";
        let description = food.description ? food.description : "Discover this much-loved Nigerian dish.";
        let favoriteClass = isFavorite(food.id) ? "saved" : "";
        let favoriteIcon = isFavorite(food.id) ? "♥" : "♡";
        let vegetarianBadge = food.isVegetarian === true ? '<span>Vegetarian</span>' : "";
        let spicyBadge = food.isSpicy === true ? '<span class="hot">Spicy</span>' : "";

        foodGrid.innerHTML += '<article class="food-card">' +
            '<div class="food-image-wrap"><img class="food-image" onclick="showFoodDetails(' + i + ')" src="' + imageUrl + '" alt="' + food.name + '" onerror="this.src=\'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=75\'"><span class="food-category">' + category + '</span>' +
            '<button class="save-button ' + favoriteClass + '" onclick="toggleFavorite(' + JSON.stringify(food.id) + ')" aria-label="Save ' + food.name + '">' + favoriteIcon + '</button></div>' +
            '<div class="food-info"><div class="food-title-row"><h3 onclick="showFoodDetails(' + i + ')">' + food.name + '</h3><span class="food-price">' + foodPrice + '</span></div>' +
            '<p class="food-description">' + description + '</p><div class="food-meta"><span>' + prepTime + '</span><span>' + calories + '</span></div>' +
            '<div class="food-badges">' + vegetarianBadge + spicyBadge + '</div></div></article>';
    }

    loadMoreWrap.style.display = displayedFoods.length > 9 && showingAll === false ? "block" : "none";
    document.getElementById("resultsText").innerHTML = displayedFoods.length + (displayedFoods.length === 1 ? " dish found" : " dishes found");
    document.getElementById("activeViewLabel").innerHTML = showingFavorites ? "SAVED DISHES" : "ALL DISHES";
    document.getElementById("removeFavoritesButton").style.display = showingFavorites && favoriteFoods.length > 0 ? "inline-block" : "none";
}

function getFoodImage(food) {
    let foodImages = {
        1: "jollof rice.jpeg",
        2: "egusi-soup.jpeg",
        3: "pounded-yam.jpeg",
        4: "suya.jpeg",
        5: "akara.jpeg",
        6: "moi-moi.jpeg",
        7: "efo-riro.jpeg",
        8: "fried-rice.jpeg",
        9: "pepper-soup.jpeg",
        10: "amala.jpeg",
        11: "boli.jpeg",
        12: "ofada-rice.jpeg",
        13: "edikang-ikong.jpeg",
        14: "tuwo-shikafa.jpeg",
        15: "puff-puff.jpeg",
        16: "oha-soup.jpeg",
        17: "chin-chin.jpeg",
        18: "afang-soup.jpeg",
        19: "nkwobi.jpeg",
        20: "ewa-agoyin.jpeg",
        21: "gizdodo.jpeg",
        22: "okro-soup.jpeg",
        23: "banger-soup.jpeg",
        24: "masa.jpeg",
        25: "abacha(african salad).jpeg",
        26: "ofensala (white soup).jpeg",
        27: "dodo (fried plantain).jpeg",
        28: "miyan kuka.jpeg",
        29: "asaro(yam porridge).jpeg",
        30: "yamarita (egg-coated yam).jpeg"
    };

    if (foodImages[food.id]) {
        return "assets/images/" + foodImages[food.id];
    }
    if (food.image) {
        return food.image;
    }
    if (food.imageUrl) {
        return food.imageUrl;
    }
    if (food.photo) {
        return food.photo;
    }
    return "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80";
}

function showAllFoods() {
    showingAll = true;
    displayFoods();
}

function isFavorite(foodId) {
    for (let i = 0; i < favoriteFoods.length; i++) {
        if (favoriteFoods[i].id === foodId) {
            return true;
        }
    }
    return false;
}

function toggleFavorite(foodId) {
    let foodIndex = -1;
    for (let i = 0; i < favoriteFoods.length; i++) {
        if (favoriteFoods[i].id === foodId) {
            foodIndex = i;
        }
    }

    if (foodIndex === -1) {
        let foodToSave = allFoods.find(function (food) {
            return food.id === foodId;
        });
        if (foodToSave) {
            favoriteFoods.push(foodToSave);
        }
    } else {
        favoriteFoods.splice(foodIndex, 1);
    }

    saveFavorites();
    if (showingFavorites) {
        filterFoods();
    } else {
        displayFoods();
    }
    if (selectedFood && selectedFood.id === foodId) {
        showFoodDetailsById(foodId);
    }
}

function toggleFavoritesView() {
    showingFavorites = !showingFavorites;
    document.getElementById("favoritesButton").style.background = showingFavorites ? "#edf1e4" : "transparent";
    document.getElementById("sectionTitle").innerHTML = showingFavorites ? "Your saved <em>dishes.</em>" : "Find your next <em>favourite.</em>";
    document.getElementById("searchInput").value = "";
    document.getElementById("categoryFilter").value = "";
    document.getElementById("regionFilter").value = "";
    document.getElementById("vegetarianFilter").checked = false;
    document.getElementById("spicyFilter").checked = false;
    filterFoods();
}

function clearFavorites() {
    let shouldRemove = confirm("Remove all saved dishes?");
    if (shouldRemove) {
        favoriteFoods = [];
        saveFavorites();
        filterFoods();
    }
}

function clearFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("categoryFilter").value = "";
    document.getElementById("regionFilter").value = "";
    document.getElementById("vegetarianFilter").checked = false;
    document.getElementById("spicyFilter").checked = false;
    filterFoods();
}

function showFoodDetails(foodIndex) {
    let food = displayedFoods[foodIndex];
    if (food) {
        showFoodDetailsById(food.id);
    }
}

async function showFoodDetailsById(foodId) {
    let food = allFoods.find(function (item) {
        return item.id === foodId;
    });

    if (!food) {
        return;
    }

    selectedFood = food;
    let detailFood = food;
    let response = await fetch(apiUrl + "/" + foodId);

    if (response.ok) {
        let result = await response.json();

        if (result.data) {
            detailFood = result.data;
        } else if (result.food) {
            detailFood = result.food;
        } else if (result.id) {
            detailFood = result;
        }
    }

    selectedFood = detailFood;
    let ingredients = detailFood.ingredients;
    let ingredientHtml = "";

    if (Array.isArray(ingredients)) {
        for (let i = 0; i < ingredients.length; i++) {
            ingredientHtml += "<span>" + ingredients[i] + "</span>";
        }
    }

    if (ingredientHtml === "") {
        ingredientHtml = "<span>Ingredients not listed</span>";
    }

    let price = detailFood.price ? "₦" + Number(detailFood.price) : "Not listed";
    let vegetarian = detailFood.isVegetarian === true ? "Vegetarian" : "Not vegetarian";
    let spicy = detailFood.isSpicy === true ? "Spicy" : "Not spicy";

    document.getElementById("modalContent").innerHTML = '<img class="modal-image" src="' + getFoodImage(detailFood) + '" alt="' + detailFood.name + '">' +
        '<div class="modal-body"><p class="eyebrow">' + (detailFood.region || "NIGERIA") + ' · ' + (detailFood.category || "DISH") + '</p><h2 id="modalFoodName">' + detailFood.name + '</h2>' +
        '<p>' + (detailFood.description || "A Nigerian dish worth discovering.") + '</p><div class="modal-facts"><span>◷ ' + (detailFood.preparationTime || "Time not listed") + '</span><span>◉ ' + (detailFood.difficulty || "Difficulty not listed") + '</span><span>♨ ' + (detailFood.calories || "—") + ' kcal</span><span>' + price + '</span><span>' + vegetarian + '</span><span>' + spicy + '</span></div>' +
        '<h3>What goes into it?</h3><div class="ingredient-list">' + ingredientHtml + '</div><p>Serving size: ' + (detailFood.servingSize || "Not listed") + '</p>' +
        '<button class="modal-save ' + (isFavorite(detailFood.id) ? "saved" : "") + '" onclick="toggleFavorite(' + JSON.stringify(detailFood.id) + ')">' + (isFavorite(detailFood.id) ? "♥ Saved to favourites" : "♡ Save this dish") + '</button></div>';

    document.getElementById("foodModal").style.display = "flex";
    document.body.style.overflow = "hidden";
}
function closeFoodModal() {
    document.getElementById("foodModal").style.display = "none";
    document.body.style.overflow = "";
    selectedFood = null;
}

function closeModalWithEscape(event) {
    if (event.keyCode === 27) {
        closeFoodModal();
    }
}

getFavorites();
getFoods();