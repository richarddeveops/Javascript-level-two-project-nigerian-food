const apiUrl = "https://mongotest2026.vercel.app/api/foods";

let allFoods = [];
let currentFilterFoods = [];
let displayedFoods = [];
let favoriteFoods = [];
let showingFavorites = false;
let showingAll = false;
let selectedFood = null;
let modalReturnFocus = null;
let latestFilterRequest = 0;

function getFavorites() {
    let savedFavorites = localStorage.getItem("choplifeFavorites");
    favoriteFoods = [];

    if (savedFavorites) {
        try {
            favoriteFoods = JSON.parse(savedFavorites);
        } catch (error) {
            favoriteFoods = [];
            console.warn("Saved dishes could not be read.");
        }
    }

    if (Array.isArray(favoriteFoods) === false) {
        favoriteFoods = [];
    }

    updateFavoriteCount();
}

function saveFavorites() {
    try {
        let favoriteText = JSON.stringify(favoriteFoods);
        localStorage.setItem("choplifeFavorites", favoriteText);
        updateFavoriteCount();
        return true;
    } catch (error) {
        showErrorMessage("Your browser could not save favourites. Check its storage settings.");
        console.error("Saving favourites failed:", error);
        return false;
    }
}

function updateFavoriteCount() {
    let count = document.getElementById("favoriteCount");

    if (count) {
        count.textContent = String(favoriteFoods.length);
    }
}

function showLoading() {
    document.getElementById("loadingState").style.display = "block";
    document.getElementById("errorState").style.display = "none";
    document.getElementById("emptyState").style.display = "none";
    document.getElementById("foodGrid").innerHTML = "";
    document.getElementById("resultsText").textContent = "Loading Nigerian dishes...";
}

function showErrorMessage(message) {
    document.getElementById("errorMessage").textContent = message;
    document.getElementById("errorState").style.display = "block";
}

function hideLoading() {
    document.getElementById("loadingState").style.display = "none";
}

function getFoodArray(result) {
    if (Array.isArray(result)) {
        return result;
    } else if (result && Array.isArray(result.data)) {
        return result.data;
    } else if (result && Array.isArray(result.foods)) {
        return result.foods;
    }

    return [];
}

async function getFoods() {
    showLoading();

    try {
        let response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Food service returned " + response.status);
        }

        let result = await response.json();
        allFoods = getFoodArray(result);

        if (allFoods.length === 0) {
            throw new Error("The API returned no food records.");
        }

        fillFilterOptions();
        showingFavorites = false;
        showingAll = false;
        displayFoodsFrom(allFoods);
    } catch (error) {
        showErrorMessage("The API could not be loaded. Check your connection and try again.");
        document.getElementById("resultsText").textContent = "Food collection unavailable";
        console.error("Loading foods failed:", error);
    } finally {
        hideLoading();
    }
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

        if (category && categories.includes(category) === false) {
            categories.push(category);
        }

        if (region && regions.includes(region) === false) {
            regions.push(region);
        }
    }

    categories.sort();
    regions.sort();

    for (let i = 0; i < categories.length; i++) {
        categorySelect.innerHTML += `<option value="${categories[i]}">${categories[i]}</option>`;
    }

    for (let i = 0; i < regions.length; i++) {
        regionSelect.innerHTML += `<option value="${regions[i]}">${regions[i]}</option>`;
    }
}

function searchFoods() {
    applyLocalFilters(currentFilterFoods);
}

async function fetchFilteredFoods(path) {
    let response = await fetch(apiUrl + path);

    if (!response.ok) {
        throw new Error("Filter endpoint failed: " + path + " (" + response.status + ")");
    }

    let result = await response.json();
    let foods = getFoodArray(result);
    let recognized = Array.isArray(result);

    if (result && Array.isArray(result.data)) {
        recognized = true;
    }

    if (result && Array.isArray(result.foods)) {
        recognized = true;
    }

    if (foods.length === 0 && recognized === false) {
        throw new Error("Filter response format was not recognized: " + path);
    }

    return foods;
}

async function filterFoods() {
    latestFilterRequest = latestFilterRequest + 1;
    let requestNumber = latestFilterRequest;

    showLoading();

    let category = document.getElementById("categoryFilter").value;
    let region = document.getElementById("regionFilter").value;
    let vegetarian = document.getElementById("vegetarianFilter").checked;
    let spicy = document.getElementById("spicyFilter").checked;
    let requests = [];

    if (category) {
        requests.push(fetchFilteredFoods("/category/" + encodeURIComponent(category)));
    }

    if (region) {
        requests.push(fetchFilteredFoods("/region/" + encodeURIComponent(region)));
    }

    if (vegetarian) {
        requests.push(fetchFilteredFoods("/filter/vegetarian"));
    }

    if (spicy) {
        requests.push(fetchFilteredFoods("/filter/spicy"));
    }

    try {
        let results = await Promise.all(requests);

        if (requestNumber !== latestFilterRequest) {
            return;
        }

        let matchingFoods = allFoods.slice();

        for (let i = 0; i < results.length; i++) {
            let ids = [];

            for (let j = 0; j < results[i].length; j++) {
                ids.push(String(results[i][j].id));
            }

            matchingFoods = matchingFoods.filter(function (food) {
                return ids.includes(String(food.id));
            });
        }

        currentFilterFoods = matchingFoods;
        applyLocalFilters(currentFilterFoods);
    } catch (error) {
        if (requestNumber === latestFilterRequest) {
            showErrorMessage("A filter request failed. Clear filters or retry the food collection.");
            document.getElementById("resultsText").textContent = "Could not apply filters";
            console.error("Filtering foods failed:", error);
        }
    } finally {
        if (requestNumber === latestFilterRequest) {
            hideLoading();
        }
    }
}

function applyLocalFilters(sourceFoods) {
    let searchText = document.getElementById("searchInput").value.toLowerCase().trim();
    let filteredFoods = [];

    for (let i = 0; i < sourceFoods.length; i++) {
        let food = sourceFoods[i];
        let name = "";
        let description = "";

        if (food.name) {
            name = food.name.toLowerCase();
        }

        if (food.description) {
            description = food.description.toLowerCase();
        }

        let matchesSearch = name.includes(searchText) || description.includes(searchText);
        let matchesSavedView = !showingFavorites || isFavorite(food.id);

        if (matchesSearch && matchesSavedView) {
            filteredFoods.push(food);
        }
    }

    displayedFoods = filteredFoods;
    showingAll = false;
    displayFoods();
}

function displayFoodsFrom(foods) {
    currentFilterFoods = foods.slice();
    applyLocalFilters(currentFilterFoods);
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
        document.getElementById("resultsText").textContent = "No dishes to show";
        updateViewLabels();
        return;
    }

    emptyState.style.display = "none";
    foodGrid.style.display = "grid";

    let foodLimit = displayedFoods.length;

    if (!showingAll && foodLimit > 9) {
        foodLimit = 9;
    }

    for (let i = 0; i < foodLimit; i++) {
        let food = displayedFoods[i];
        let imageUrl = getFoodImage(food);
        let foodPrice = "";
        let calories = "Calories not listed";
        let favoriteClass = "";
        let favoriteIcon = "♡";
        let vegetarianBadge = "";
        let spicyBadge = "";
        let prepTime = "Not listed";
        let category = "Nigerian dish";
        let description = "Discover this much-loved Nigerian dish.";

        if (food.preparationTime) {
            prepTime = food.preparationTime;
        }

        if (food.category) {
            category = food.category;
        }

        if (food.description) {
            description = food.description;
        }

        if (food.price) {
            foodPrice = "₦" + Number(food.price);
        }

        if (food.calories) {
            calories = food.calories + " kcal";
        }

        if (isFavorite(food.id)) {
            favoriteClass = "saved";
            favoriteIcon = "♥";
        }

        if (food.isVegetarian === true) {
            vegetarianBadge = "<span>Vegetarian</span>";
        }

        if (food.isSpicy === true) {
            spicyBadge = '<span class="hot">Spicy</span>';
        }

        foodGrid.innerHTML += `<article class="food-card" tabindex="0" role="button" aria-label="View details for ${food.name}" onkeydown="handleDishKey(event,${i})" onclick="showFoodDetails(${i})">
            <div class="food-image-wrap"><img class="food-image" tabindex="0" role="button" onkeydown="handleDishKey(event,${i})" onclick="showFoodDetails(${i})" src="${imageUrl}" alt="${food.name}" onerror="this.src='https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=75'"><span class="food-category">${category}</span>
            <button class="save-button ${favoriteClass}" onclick="event.stopPropagation();toggleFavorite(${JSON.stringify(food.id)})" aria-label="Save ${food.name}" type="button">${favoriteIcon}</button></div>
            <div class="food-info"><div class="food-title-row"><h3 tabindex="0" role="button" onkeydown="handleDishKey(event,${i})" onclick="event.stopPropagation();showFoodDetails(${i})">${food.name}</h3><span class="food-price">${foodPrice}</span></div>
            <p class="food-description">${description}</p><div class="food-meta"><span>${prepTime}</span><span>${calories}</span></div>
            <div class="food-badges">${vegetarianBadge}${spicyBadge}</div></div></article>`;
    }

    if (displayedFoods.length > 9 && !showingAll) {
        loadMoreWrap.style.display = "block";
    } else {
        loadMoreWrap.style.display = "none";
    }

    let dishWord = "dishes";

    if (displayedFoods.length === 1) {
        dishWord = "dish";
    }

    document.getElementById("resultsText").textContent = displayedFoods.length + " " + dishWord + " found";
    updateViewLabels();
}

function updateViewLabels() {
    let activeViewText = "ALL DISHES";
    let sectionTitleText = "Find your next <em>favourite.</em>";
    let removeButtonDisplay = "none";

    if (showingFavorites) {
        activeViewText = "SAVED DISHES";
        sectionTitleText = "Your saved <em>dishes.</em>";
    }

    if (showingFavorites && favoriteFoods.length > 0) {
        removeButtonDisplay = "inline-block";
    }

    document.getElementById("activeViewLabel").textContent = activeViewText;
    document.getElementById("removeFavoritesButton").style.display = removeButtonDisplay;
    document.getElementById("sectionTitle").innerHTML = sectionTitleText;
}

function handleDishKey(event, index) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showFoodDetails(index);
    }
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
    } else if (food.image) {
        return food.image;
    } else if (food.imageUrl) {
        return food.imageUrl;
    } else if (food.photo) {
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
        if (String(favoriteFoods[i].id) === String(foodId)) {
            return true;
        }
    }

    return false;
}

function toggleFavorite(foodId) {
    let foodIndex = -1;

    for (let i = 0; i < favoriteFoods.length; i++) {
        if (String(favoriteFoods[i].id) === String(foodId)) {
            foodIndex = i;
        }
    }

    if (foodIndex === -1) {
        let foodToSave = null;

        for (let i = 0; i < allFoods.length; i++) {
            if (String(allFoods[i].id) === String(foodId)) {
                foodToSave = allFoods[i];
            }
        }

        if (foodToSave) {
            favoriteFoods.push(foodToSave);
        }
    } else {
        favoriteFoods.splice(foodIndex, 1);
    }

    if (saveFavorites()) {
        if (showingFavorites) {
            applyLocalFilters(currentFilterFoods);
        } else {
            displayFoods();
        }

        if (selectedFood && String(selectedFood.id) === String(foodId)) {
            showFoodDetailsById(foodId);
        }
    }
}

function toggleFavoritesView() {
    showingFavorites = !showingFavorites;

    document.getElementById("favoritesButton").setAttribute("aria-pressed", showingFavorites);
    document.getElementById("searchInput").value = "";
    document.getElementById("categoryFilter").value = "";
    document.getElementById("regionFilter").value = "";
    document.getElementById("vegetarianFilter").checked = false;
    document.getElementById("spicyFilter").checked = false;

    currentFilterFoods = allFoods.slice();
    applyLocalFilters(currentFilterFoods);
    document.getElementById("foodGrid").scrollIntoView({ behavior: "smooth", block: "start" });
}

function clearFavorites() {
    let shouldClear = confirm("Remove all saved dishes?");

    if (shouldClear) {
        favoriteFoods = [];

        if (saveFavorites()) {
            currentFilterFoods = allFoods.slice();
            applyLocalFilters(currentFilterFoods);
        }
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

function showFoodDetails(index) {
    let food = displayedFoods[index];

    if (food) {
        showFoodDetailsById(food.id);
    }
}

function renderFoodDetails(detailFood) {
    selectedFood = detailFood;

    let ingredients = detailFood.ingredients;
    let ingredientHtml = "";

    if (Array.isArray(ingredients)) {
        for (let i = 0; i < ingredients.length; i++) {
            ingredientHtml += `<span>${ingredients[i]}</span>`;
        }
    }

    if (ingredientHtml === "") {
        ingredientHtml = "<span>Ingredients not listed</span>";
    }

    let price = "Not listed";
    let vegetarian = "Not vegetarian";
    let spicy = "Not spicy";
    let favoriteClass = "";
    let favoriteLabel = "♡ Save this dish";

    if (detailFood.price) {
        price = "₦" + Number(detailFood.price);
    }

    if (detailFood.isVegetarian === true) {
        vegetarian = "Vegetarian";
    }

    if (detailFood.isSpicy === true) {
        spicy = "Spicy";
    }

    if (isFavorite(detailFood.id)) {
        favoriteClass = "saved";
        favoriteLabel = "♥ Saved to favourites";
    }

    let region = "NIGERIA";
    let category = "DISH";
    let description = "A Nigerian dish worth discovering.";
    let preparationTime = "Time not listed";
    let difficulty = "Difficulty not listed";
    let calories = "—";
    let servingSize = "Not listed";

    if (detailFood.region) {
        region = detailFood.region;
    }

    if (detailFood.category) {
        category = detailFood.category;
    }

    if (detailFood.description) {
        description = detailFood.description;
    }

    if (detailFood.preparationTime) {
        preparationTime = detailFood.preparationTime;
    }

    if (detailFood.difficulty) {
        difficulty = detailFood.difficulty;
    }

    if (detailFood.calories) {
        calories = detailFood.calories;
    }

    if (detailFood.servingSize) {
        servingSize = detailFood.servingSize;
    }

    document.getElementById("modalContent").innerHTML = `<img class="modal-image" src="${getFoodImage(detailFood)}" alt="${detailFood.name}">
        <div class="modal-body"><p class="eyebrow">${region} · ${category}</p><h2 id="modalFoodName">${detailFood.name}</h2>
        <p>${description}</p><div class="modal-facts"><span>◷ ${preparationTime}</span><span>◉ ${difficulty}</span><span>♨ ${calories} kcal</span><span>${price}</span><span>${vegetarian}</span><span>${spicy}</span></div>
        <h3>What goes into it?</h3><div class="ingredient-list">${ingredientHtml}</div><p>Serving size: ${servingSize}</p>
        <button class="modal-save ${favoriteClass}" onclick="toggleFavorite(${JSON.stringify(detailFood.id)})" type="button">${favoriteLabel}</button></div>`;
}

async function showFoodDetailsById(foodId) {
    let food = null;

    for (let i = 0; i < allFoods.length; i++) {
        if (String(allFoods[i].id) === String(foodId)) {
            food = allFoods[i];
        }
    }

    if (!food) {
        return;
    }

    selectedFood = food;
    modalReturnFocus = document.activeElement;

    let modal = document.getElementById("foodModal");
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    try {
        let response = await fetch(apiUrl + "/" + foodId);

        if (!response.ok) {
            throw new Error("Dish details returned " + response.status);
        }

        let result = await response.json();
        let detailFood = result;

        if (result.data) {
            detailFood = result.data;
        } else if (result.food) {
            detailFood = result.food;
        }

        if (!detailFood || !detailFood.id) {
            detailFood = food;
        }

        renderFoodDetails(detailFood);
    } catch (error) {
        console.error("Loading dish details failed:", error);
        renderFoodDetails(food);
    }
}

function closeFoodModal() {
    let modal = document.getElementById("foodModal");

    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    selectedFood = null;

    if (modalReturnFocus && modalReturnFocus.focus) {
        modalReturnFocus.focus();
    }
}

function closeModalWithEscape(event) {
    let modal = document.getElementById("foodModal");

    if (event.key === "Escape" && modal.style.display !== "none") {
        closeFoodModal();
    }
}

getFavorites();
getFoods();
