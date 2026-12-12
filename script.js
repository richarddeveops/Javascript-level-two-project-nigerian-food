const apiUrl = "https://mongotest2026.vercel.app/api/foods";
let allFoods = [];
let currentFilterFoods = [];
let displayedFoods = [];
let favoriteFoods = [];
let showingFavorites = false;
let showingAll = false;
let selectedFood = null;
let modalReturnFocus = null;
let activeRequest = 0;

function getFavorites() {
    try {
        let savedFavorites = localStorage.getItem("choplifeFavorites");
        favoriteFoods = savedFavorites ? JSON.parse(savedFavorites) : [];
        if (Array.isArray(favoriteFoods) === false) favoriteFoods = [];
    } catch (error) {
        favoriteFoods = [];
        console.warn("Saved dishes could not be read from this browser.");
    }
    updateFavoriteCount();
}

function saveFavorites() {
    try {
        localStorage.setItem("choplifeFavorites", JSON.stringify(favoriteFoods));
        updateFavoriteCount();
        return true;
    } catch (error) {
        showErrorMessage("Your browser could not save favourites. Check its storage settings and try again.");
        return false;
    }
}

function updateFavoriteCount() {
    let count = document.getElementById("favoriteCount");
    if (count) count.textContent = favoriteFoods.length;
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
    if (Array.isArray(result)) return result;
    if (result && Array.isArray(result.data)) return result.data;
    if (result && Array.isArray(result.foods)) return result.foods;
    return [];
}

async function getFoods() {
    showLoading();
    try {
        let response = await fetch(apiUrl);
        if (!response.ok) throw new Error("Food service returned " + response.status);
        let result = await response.json();
        allFoods = getFoodArray(result);
        if (allFoods.length === 0) throw new Error("The API returned no food records.");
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
        if (category && categories.indexOf(category) === -1) categories.push(category);
        if (region && regions.indexOf(region) === -1) regions.push(region);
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
    applyLocalFilters(currentFilterFoods);
}

async function filterFoods() {
    let requestNumber = ++activeRequest;
    showLoading();
    let category = document.getElementById("categoryFilter").value;
    let region = document.getElementById("regionFilter").value;
    let vegetarian = document.getElementById("vegetarianFilter").checked;
    let spicy = document.getElementById("spicyFilter").checked;
    let requests = [];
    try {
        if (category) requests.push(fetchFilteredFoods("/category/" + encodeURIComponent(category)));
        if (region) requests.push(fetchFilteredFoods("/region/" + encodeURIComponent(region)));
        if (vegetarian) requests.push(fetchFilteredFoods("/filter/vegetarian"));
        if (spicy) requests.push(fetchFilteredFoods("/filter/spicy"));
        let results = await Promise.all(requests);
        if (requestNumber !== activeRequest) return;
        let matchingFoods = allFoods.slice();
        for (let i = 0; i < results.length; i++) {
            let ids = results[i].map(function (food) { return String(food.id); });
            matchingFoods = matchingFoods.filter(function (food) { return ids.indexOf(String(food.id)) !== -1; });
        }
        currentFilterFoods = matchingFoods;
        applyLocalFilters(currentFilterFoods);
    } catch (error) {
        if (requestNumber === activeRequest) {
            showErrorMessage("A filter request failed. Clear filters or retry the food collection.");
            document.getElementById("resultsText").textContent = "Could not apply filters";
            console.error("Filtering foods failed:", error);
        }
    } finally {
        if (requestNumber === activeRequest) hideLoading();
    }
}

async function fetchFilteredFoods(path) {
    let response = await fetch(apiUrl + path);
    if (!response.ok) throw new Error("Filter endpoint failed: " + path + " (" + response.status + ")");
    let result = await response.json();
    let foods = getFoodArray(result);
    if (foods.length === 0 && Array.isArray(result) === false && !(result && (Array.isArray(result.data) || Array.isArray(result.foods)))) {
        throw new Error("Filter response format was not recognized: " + path);
    }
    return foods;
}

function applyLocalFilters(sourceFoods) {
    let searchText = document.getElementById("searchInput").value.toLowerCase().trim();
    let filteredFoods = [];
    for (let i = 0; i < sourceFoods.length; i++) {
        let food = sourceFoods[i];
        let name = food.name ? food.name.toLowerCase() : "";
        let description = food.description ? food.description.toLowerCase() : "";
        let matchesSearch = name.indexOf(searchText) !== -1 || description.indexOf(searchText) !== -1;
        if (matchesSearch && (!showingFavorites || isFavorite(food.id))) filteredFoods.push(food);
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
    if (!showingAll && foodLimit > 9) foodLimit = 9;
    for (let i = 0; i < foodLimit; i++) {
        let food = displayedFoods[i];
        let imageUrl = getFoodImage(food);
        let foodPrice = food.price ? "₦" + Number(food.price) : "";
        let prepTime = food.preparationTime || "Not listed";
        let calories = food.calories ? food.calories + " kcal" : "Calories not listed";
        let category = food.category || "Nigerian dish";
        let description = food.description || "Discover this much-loved Nigerian dish.";
        let favoriteClass = isFavorite(food.id) ? "saved" : "";
        let favoriteIcon = isFavorite(food.id) ? "♥" : "♡";
        let vegetarianBadge = food.isVegetarian === true ? "<span>Vegetarian</span>" : "";
        let spicyBadge = food.isSpicy === true ? '<span class="hot">Spicy</span>' : "";
        foodGrid.innerHTML += '<article class="food-card" tabindex="0" role="button" aria-label="View details for ' + food.name + '" onkeydown="handleDishKey(event,' + i + ')" onclick="showFoodDetails(' + i + ')">' +
            '<div class="food-image-wrap"><img class="food-image" tabindex="0" role="button" onkeydown="handleDishKey(event,' + i + ')" onclick="showFoodDetails(' + i + ')" src="' + imageUrl + '" alt="' + food.name + '" onerror="this.src=\'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=75\'"><span class="food-category">' + category + '</span>' +
            '<button class="save-button ' + favoriteClass + '" onclick="event.stopPropagation();toggleFavorite(' + JSON.stringify(food.id) + ')" aria-label="Save ' + food.name + '" type="button">' + favoriteIcon + '</button></div>' +
            '<div class="food-info"><div class="food-title-row"><h3 tabindex="0" role="button" onkeydown="handleDishKey(event,' + i + ')" onclick="event.stopPropagation();showFoodDetails(' + i + ')">' + food.name + '</h3><span class="food-price">' + foodPrice + '</span></div>' +
            '<p class="food-description">' + description + '</p><div class="food-meta"><span>' + prepTime + '</span><span>' + calories + '</span></div>' +
            '<div class="food-badges">' + vegetarianBadge + spicyBadge + '</div></div></article>';
    }
    loadMoreWrap.style.display = displayedFoods.length > 9 && !showingAll ? "block" : "none";
    document.getElementById("resultsText").textContent = displayedFoods.length + (displayedFoods.length === 1 ? " dish found" : " dishes found");
    updateViewLabels();
}

function updateViewLabels() {
    document.getElementById("activeViewLabel").textContent = showingFavorites ? "SAVED DISHES" : "ALL DISHES";
    document.getElementById("removeFavoritesButton").style.display = showingFavorites && favoriteFoods.length > 0 ? "inline-block" : "none";
    document.getElementById("sectionTitle").innerHTML = showingFavorites ? "Your saved <em>dishes.</em>" : "Find your next <em>favourite.</em>";
}

function handleDishKey(event, index) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showFoodDetails(index);
    }
}

function getFoodImage(food) {
    let foodImages = {
        1:"jollof rice.jpeg",2:"egusi-soup.jpeg",3:"pounded-yam.jpeg",4:"suya.jpeg",5:"akara.jpeg",
        6:"moi-moi.jpeg",7:"efo-riro.jpeg",8:"fried-rice.jpeg",9:"pepper-soup.jpeg",10:"amala.jpeg",
        11:"boli.jpeg",12:"ofada-rice.jpeg",13:"edikang-ikong.jpeg",14:"tuwo-shikafa.jpeg",15:"puff-puff.jpeg",
        16:"oha-soup.jpeg",17:"chin-chin.jpeg",18:"afang-soup.jpeg",19:"nkwobi.jpeg",20:"ewa-agoyin.jpeg",
        21:"gizdodo.jpeg",22:"okro-soup.jpeg",23:"banger-soup.jpeg",24:"masa.jpeg",25:"abacha(african salad).jpeg",
        26:"ofensala (white soup).jpeg",27:"dodo (fried plantain).jpeg",28:"miyan kuka.jpeg",29:"asaro(yam porridge).jpeg",
        30:"yamarita (egg-coated yam).jpeg"
    };
    if (foodImages[food.id]) return "assets/images/" + foodImages[food.id];
    return food.image || food.imageUrl || food.photo || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80";
}

function showAllFoods() {
    showingAll = true;
    displayFoods();
}

function isFavorite(foodId) {
    for (let i = 0; i < favoriteFoods.length; i++) {
        if (String(favoriteFoods[i].id) === String(foodId)) return true;
    }
    return false;
}

function toggleFavorite(foodId) {
    let foodIndex = -1;
    for (let i = 0; i < favoriteFoods.length; i++) {
        if (String(favoriteFoods[i].id) === String(foodId)) foodIndex = i;
    }
    if (foodIndex === -1) {
        let foodToSave = allFoods.find(function (food) { return String(food.id) === String(foodId); });
        if (foodToSave) favoriteFoods.push(foodToSave);
    } else {
        favoriteFoods.splice(foodIndex, 1);
    }
    if (saveFavorites()) {
        if (showingFavorites) applyLocalFilters(currentFilterFoods);
        else displayFoods();
        if (selectedFood && String(selectedFood.id) === String(foodId)) showFoodDetailsById(foodId);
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
    if (confirm("Remove all saved dishes?")) {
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
    if (food) showFoodDetailsById(food.id);
}

async function showFoodDetailsById(foodId) {
    let food = allFoods.find(function (item) { return String(item.id) === String(foodId); });
    if (!food) return;
    selectedFood = food;
    modalReturnFocus = document.activeElement;
    let modal = document.getElementById("foodModal");
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    document.querySelector(".modal-close").focus();
    let detailFood = food;
    try {
        let response = await fetch(apiUrl + "/" + foodId);
        if (!response.ok) throw new Error("Dish details returned " + response.status);
        let result = await response.json();
        detailFood = result.data || result.food || result;
        if (!detailFood || !detailFood.id) detailFood = food;
    } catch (error) {
        console.error("Loading dish details failed:", error);
    }
    selectedFood = detailFood;
    let ingredients = detailFood.ingredients;
    let ingredientHtml = "";
    if (Array.isArray(ingredients)) {
        for (let i = 0; i < ingredients.length; i++) ingredientHtml += "<span>" + ingredients[i] + "</span>";
    }
    if (!ingredientHtml) ingredientHtml = "<span>Ingredients not listed</span>";
    let price = detailFood.price ? "₦" + Number(detailFood.price) : "Not listed";
    let vegetarian = detailFood.isVegetarian === true ? "Vegetarian" : "Not vegetarian";
    let spicy = detailFood.isSpicy === true ? "Spicy" : "Not spicy";
    document.getElementById("modalContent").innerHTML = '<img class="modal-image" src="' + getFoodImage(detailFood) + '" alt="' + detailFood.name + '">' +
        '<div class="modal-body"><p class="eyebrow">' + (detailFood.region || "NIGERIA") + " · " + (detailFood.category || "DISH") + '</p><h2 id="modalFoodName">' + detailFood.name + '</h2>' +
        '<p>' + (detailFood.description || "A Nigerian dish worth discovering.") + '</p><div class="modal-facts"><span>◷ ' + (detailFood.preparationTime || "Time not listed") + '</span><span>◉ ' + (detailFood.difficulty || "Difficulty not listed") + '</span><span>♨ ' + (detailFood.calories || "—") + ' kcal</span><span>' + price + '</span><span>' + vegetarian + '</span><span>' + spicy + '</span></div>' +
        '<h3>What goes into it?</h3><div class="ingredient-list">' + ingredientHtml + '</div><p>Serving size: ' + (detailFood.servingSize || "Not listed") + '</p>' +
        '<button class="modal-save ' + (isFavorite(detailFood.id) ? "saved" : "") + '" onclick="toggleFavorite(' + JSON.stringify(detailFood.id) + ')" type="button">' + (isFavorite(detailFood.id) ? "♥ Saved to favourites" : "♡ Save this dish") + '</button></div>';
}

function closeFoodModal() {
    let modal = document.getElementById("foodModal");
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    selectedFood = null;
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
}

function closeModalWithEscape(event) {
    let modal = document.getElementById("foodModal");
    if (event.key === "Escape" && modal.style.display !== "none") {
        closeFoodModal();
        return;
    }
    if (event.key === "Tab" && modal.style.display !== "none") {
        let focusable = modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
        if (focusable.length === 0) return;
        let first = focusable[0];
        let last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
}

try {
    getFavorites();
    getFoods();
} catch (error) {
    console.error("ChopLife could not initialize:", error);
    showErrorMessage("The app could not start. Reload the page and try again.");
    hideLoading();
}