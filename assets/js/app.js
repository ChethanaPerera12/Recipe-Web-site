const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

const elements = {
    searchInput: document.getElementById('search-input'),
    searchBtn: document.getElementById('search-btn'),
    randomMealBtn: document.getElementById('random-meal-btn'),
    categoryFilter: document.getElementById('category-filter'),
    areaFilter: document.getElementById('area-filter'),
    ingredientInput: document.getElementById('ingredient-input'),
    ingredientSearchBtn: document.getElementById('ingredient-search-btn'),
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('error-message'),
    featuredSection: document.getElementById('featured-section'),
    searchResults: document.getElementById('search-results'),
    resultsTitle: document.getElementById('results-title'),
    mealsGrid: document.getElementById('meals-grid'),
    featuredMeals: document.getElementById('featured-meals'),
    mealDetail: document.getElementById('meal-detail')
};

let currentCategory = '';
let currentArea = '';

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        showLoading();
        await loadCategories();
        await loadAreas();
        await loadFeaturedMeals();
        hideLoading();
    } catch (error) {
        showError('Failed to initialize application');
    }
}


elements.searchBtn.addEventListener('click', handleSearch);
elements.randomMealBtn.addEventListener('click', handleRandomMeal);
elements.ingredientSearchBtn.addEventListener('click', handleIngredientSearch);
elements.categoryFilter.addEventListener('change', handleCategoryFilter);
elements.areaFilter.addEventListener('change', handleAreaFilter);

elements.searchInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

elements.ingredientInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        handleIngredientSearch();
    }
});


async function fetchData(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching data:', error);
        throw error;
    }
}

async function searchMeals(query) {
    const data = await fetchData(`${API_BASE}/search.php?s=${encodeURIComponent(query)}`);
    return data.meals || [];
}

async function getRandomMeal() {
    const data = await fetchData(`${API_BASE}/random.php`);
    return data.meals ? data.meals[0] : null;
}

async function filterByCategory(category) {
    const data = await fetchData(`${API_BASE}/filter.php?c=${encodeURIComponent(category)}`);
    return data.meals || [];
}

async function filterByArea(area) {
    const data = await fetchData(`${API_BASE}/filter.php?a=${encodeURIComponent(area)}`);
    return data.meals || [];
}

async function filterByIngredient(ingredient) {
    const data = await fetchData(`${API_BASE}/filter.php?i=${encodeURIComponent(ingredient)}`);
    return data.meals || [];
}

async function getMealById(id) {
    const data = await fetchData(`${API_BASE}/lookup.php?i=${id}`);
    return data.meals ? data.meals[0] : null;
}

async function loadCategories() {
    try {
        const data = await fetchData(`${API_BASE}/list.php?c=list`);
        if (data.meals) {
            data.meals.forEach(category => {
                const option = document.createElement('option');
                option.value = category.strCategory;
                option.textContent = category.strCategory;
                elements.categoryFilter.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        throw error;
    }
}

async function loadAreas() {
    try {
        const data = await fetchData(`${API_BASE}/list.php?a=list`);
        if (data.meals) {
            data.meals.forEach(area => {
                const option = document.createElement('option');
                option.value = area.strArea;
                option.textContent = area.strArea;
                elements.areaFilter.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading areas:', error);
        throw error;
    }
}

async function loadFeaturedMeals() {
    try {
        
        const mealPromises = [];
        for (let i = 0; i < 6; i++) {
            mealPromises.push(getRandomMeal());
        }
        
        const meals = await Promise.all(mealPromises);
        const validMeals = meals.filter(meal => meal !== null);
        displayMeals(validMeals, elements.featuredMeals);
    } catch (error) {
        console.error('Error loading featured meals:', error);
       
        const fallbackMeals = await searchMeals('chicken');
        displayMeals(fallbackMeals.slice(0, 6), elements.featuredMeals);
    }
}


function displayMeals(meals, container) {
    if (!meals || meals.length === 0) {
        container.innerHTML = '<p class="no-results">No meals found. Try a different search!</p>';
        return;
    }

    container.innerHTML = meals.map(meal => `
        <div class="meal-card" onclick="showMealDetail('${meal.idMeal}')">
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="meal-image" onerror="this.src='https://via.placeholder.com/300x200?text=Image+Not+Found'">
            <div class="meal-info">
                <div class="meal-name">${meal.strMeal}</div>
                ${meal.strCategory ? `<div class="meal-category">Category: ${meal.strCategory}</div>` : ''}
                ${meal.strArea ? `<div class="meal-area">Area: ${meal.strArea}</div>` : ''}
            </div>
        </div>
    `).join('');
}

async function showMealDetail(mealId) {
    try {
        showLoading();
        const meal = await getMealById(mealId);
        if (meal) {
            displayMealDetail(meal);
        } else {
            showError('Meal not found');
        }
        hideLoading();
    } catch (error) {
        showError('Failed to load meal details');
        hideLoading();
    }
}

function displayMealDetail(meal) {
    const ingredients = getIngredientsList(meal);
    
    elements.mealDetail.innerHTML = `
        <button class="back-btn" onclick="showFeaturedSection()">← Back to Meals</button>
        <div class="meal-header">
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="meal-detail-image" onerror="this.src='https://via.placeholder.com/400x300?text=Image+Not+Found'">
            <div class="meal-basic-info">
                <h2>${meal.strMeal}</h2>
                <div class="meal-meta">
                    ${meal.strCategory ? `<span class="meta-item">${meal.strCategory}</span>` : ''}
                    ${meal.strArea ? `<span class="meta-item">${meal.strArea}</span>` : ''}
                    ${meal.strTags ? `<span class="meta-item">${meal.strTags}</span>` : ''}
                </div>
                ${meal.strYoutube ? `
                    <a href="${meal.strYoutube}" target="_blank" class="btn-primary" style="display: inline-block; margin-top: 1rem; text-decoration: none;">
                         Watch on YouTube
                    </a>
                ` : ''}
                ${meal.strSource ? `
                    <a href="${meal.strSource}" target="_blank" class="btn-primary" style="display: inline-block; margin-top: 0.5rem; text-decoration: none; background: #28a745;">
                        View Original Recipe
                    </a>
                ` : ''}
            </div>
        </div>
        
        <div class="ingredients-section">
            <h3>Ingredients</h3>
            <div class="ingredients-grid">
                ${ingredients.map(ingredient => `
                    <div class="ingredient-item">
                        <strong>${ingredient.ingredient}</strong>: ${ingredient.measure}
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div class="instructions-section">
            <h3>Instructions</h3>
            <div class="instructions">${formatInstructions(meal.strInstructions)}</div>
        </div>
    `;
    
    showMealDetailSection();
}

function getIngredientsList(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        
        if (ingredient && ingredient.trim()) {
            ingredients.push({
                ingredient: ingredient.trim(),
                measure: measure ? measure.trim() : 'As needed'
            });
        }
    }
    return ingredients;
}

function formatInstructions(instructions) {
    if (!instructions) return 'No instructions available.';
    
    // Add line breaks for better readability
    return instructions
        .split('\r\n')
        .filter(step => step.trim())
        .map(step => step.trim())
        .join('\n\n');
}


function showFeaturedSection() {
    elements.featuredSection.classList.remove('hidden');
    elements.searchResults.classList.add('hidden');
    elements.mealDetail.classList.add('hidden');
    elements.errorMessage.classList.add('hidden');
}

function showSearchResults() {
    elements.featuredSection.classList.add('hidden');
    elements.searchResults.classList.remove('hidden');
    elements.mealDetail.classList.add('hidden');
    elements.errorMessage.classList.add('hidden');
}

function showMealDetailSection() {
    elements.featuredSection.classList.add('hidden');
    elements.searchResults.classList.add('hidden');
    elements.mealDetail.classList.remove('hidden');
    elements.errorMessage.classList.add('hidden');
}


function showLoading() {
    elements.loading.classList.remove('hidden');
}

function hideLoading() {
    elements.loading.classList.add('hidden');
}

function showError(message) {
    elements.errorMessage.querySelector('p').textContent = message;
    elements.errorMessage.classList.remove('hidden');
}

async function handleSearch() {
    const query = elements.searchInput.value.trim();
    if (!query) {
        showError('Please enter a search term');
        return;
    }
    
    try {
        showLoading();
        showSearchResults();
        elements.resultsTitle.textContent = `Search Results for "${query}"`;
        
        const meals = await searchMeals(query);
        displayMeals(meals, elements.mealsGrid);
        hideLoading();
        
       
        elements.searchInput.value = '';
    } catch (error) {
        showError('Failed to search meals. Please try again.');
        hideLoading();
    }
}

async function handleRandomMeal() {
    try {
        showLoading();
        const meal = await getRandomMeal();
        if (meal) {
            displayMealDetail(meal);
        } else {
            showError('No random meal found. Please try again.');
        }
        hideLoading();
    } catch (error) {
        showError('Failed to load random meal. Please check your connection.');
        hideLoading();
    }
}

async function handleIngredientSearch() {
    const ingredient = elements.ingredientInput.value.trim();
    if (!ingredient) {
        showError('Please enter an ingredient');
        return;
    }
    
    try {
        showLoading();
        showSearchResults();
        elements.resultsTitle.textContent = `Meals with "${ingredient}"`;
        
        const meals = await filterByIngredient(ingredient);
        displayMeals(meals, elements.mealsGrid);
        hideLoading();
        
        elements.ingredientInput.value = '';
    } catch (error) {
        showError('Failed to search by ingredient. Please try again.');
        hideLoading();
    }
}

async function handleCategoryFilter() {
    const category = elements.categoryFilter.value;
    if (category === currentCategory) return;
    
    currentCategory = category;
    
    try {
        showLoading();
        showSearchResults();
        elements.resultsTitle.textContent = category ? `${category} Meals` : 'All Meals';
        
        const meals = category ? await filterByCategory(category) : [];
        displayMeals(meals, elements.mealsGrid);
        hideLoading();
    } catch (error) {
        showError('Failed to filter by category. Please try again.');
        hideLoading();
    }
}

async function handleAreaFilter() {
    const area = elements.areaFilter.value;
    if (area === currentArea) return;
    
    currentArea = area;
    
    try {
        showLoading();
        showSearchResults();
        elements.resultsTitle.textContent = area ? `${area} Cuisine` : 'All Meals';
        
        const meals = area ? await filterByArea(area) : [];
        displayMeals(meals, elements.mealsGrid);
        hideLoading();
    } catch (error) {
        showError('Failed to filter by area. Please try again.');
        hideLoading();
    }
}

window.showMealDetail = showMealDetail;
window.showFeaturedSection = showFeaturedSection;