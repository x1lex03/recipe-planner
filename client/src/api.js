
const API_URL = 'http://localhost:5000';

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Ошибка обращения к серверу');
    }

    return data;
}


// Запрос для загрузки файлов (например, фотографий рецептов)
async function apiUploadRequest(endpoint, formData, method = 'POST') {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        credentials: 'include',
        body: formData
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Ошибка загрузки файла');
    }

    return data;
}


// Проверка подключения
export async function checkServer() {
    return await apiRequest('/api/health');
}

// Получение рецептов
export async function getRecipes() {
    return await apiRequest('/api/recipes');
}

// Создание рецепта
export async function createRecipe(recipe) {
    return await apiRequest('/api/recipes', {
        method: 'POST',
        body: JSON.stringify(recipe)
    });
}

// Редактирование рецепта
export async function updateRecipe(id, recipe) {
    return await apiRequest(`/api/recipes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(recipe)
    });
}


export async function createRecipeWithPhoto(formData) {
    return await apiUploadRequest('/api/recipes', formData, 'POST');
}

export async function updateRecipeWithPhoto(id, formData) {
    return await apiUploadRequest(`/api/recipes/${id}`, formData, 'PUT');
}


// Удаление рецепта
export async function deleteRecipe(id) {
    return await apiRequest(`/api/recipes/${id}`, {
        method: 'DELETE'
    });
}

// Регистрация пользователя
export async function registerUser(userData) {
  return await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
}

// Вход пользователя
export async function loginUser(userData) {
  return await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
}

// Получение текущего пользователя
export async function getCurrentUser() {
  return await apiRequest('/api/auth/me');
}

// Выход пользователя
export async function logoutUser() {
  return await apiRequest('/api/auth/logout', {
    method: 'POST'
  });
}

// Получение избранного
export async function getFavorites() {
  return await apiRequest('/api/favorites');
}

// Добавление рецепта в избранное
export async function addFavorite(id) {
  return await apiRequest(`/api/favorites/${id}`, {
    method: 'POST'
  });
}

// Удаление рецепта из избранного
export async function removeFavorite(id) {
  return await apiRequest(`/api/favorites/${id}`, {
    method: 'DELETE'
  });
}

// Получение плана питания
export async function getMealPlan() {
  return await apiRequest('/api/meal-plan');
}

// Сохранение плана питания
export async function saveMealPlan(mealPlan) {
  return await apiRequest('/api/meal-plan', {
    method: 'PUT',
    body: JSON.stringify(mealPlan)
  });
}

// Получение списка покупок
export async function getShoppingList() {
  return await apiRequest('/api/shopping-list');
}

// Сохранение списка покупок
export async function saveShoppingList(shoppingList) {
  return await apiRequest('/api/shopping-list', {
    method: 'PUT',
    body: JSON.stringify(shoppingList)
  });
}

// Изменение имени пользователя
export async function updateProfile(name) {
  return await apiRequest('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({ name })
  });
}

// Изменение пароля пользователя
export async function updatePassword(currentPassword, newPassword) {
  return await apiRequest('/api/auth/password', {
    method: 'PUT',
    body: JSON.stringify({
      currentPassword,
      newPassword
    })
  });
}