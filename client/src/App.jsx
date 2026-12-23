import { useState, useEffect } from 'react';
import {
  checkServer,
  getRecipes,
  createRecipe,
  updateRecipe,
  deleteRecipe as deleteRecipeFromServer,
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
  getFavorites,
  addFavorite,
  removeFavorite,
  getMealPlan,
  saveMealPlan,
  getShoppingList,
  saveShoppingList,
  updateProfile,
  updatePassword,
  createRecipeWithPhoto,
  updateRecipeWithPhoto
} from './api';
import './App.css';

const initialRecipes = [
  {
    id: 1,
    name: 'Паста с томатами',
    category: 'Обед',
    time: '25',
    image: '🍝',
    color: 'peach',
    ingredients: 'Паста, помидоры, чеснок, оливковое масло, сыр',
    instructions: 'Отвари пасту. Обжарь чеснок и помидоры на оливковом масле. Смешай с пастой и добавь сыр.',
  },
  {
    id: 2,
    name: 'Боул с авокадо',
    category: 'Завтрак',
    time: '15',
    image: '🥑',
    color: 'green',
    ingredients: 'Авокадо, рис, огурец, яйцо, зелень',
    instructions: 'Отвари рис и яйцо. Нарежь авокадо и огурец. Выложи всё в тарелку и добавь зелень.',
  },
  {
    id: 3,
    name: 'Сырники с ягодами',
    category: 'Завтрак',
    time: '30',
    image: '🥞',
    color: 'cream',
    ingredients: 'Творог, яйцо, мука, сахар, ягоды',
    instructions: 'Смешай творог с яйцом, сахаром и мукой. Сформируй сырники и обжарь до золотистой корочки. Подай с ягодами.',
  },
];

const menuItems = [
  { icon: '⌂', label: 'Главная' },
  { icon: '▤', label: 'Рецепты' },
  { icon: '▦', label: 'План питания' },
  { icon: '☷', label: 'Список покупок' },
  { icon: '♡', label: 'Избранное' },
  { icon: '◎', label: 'Профиль' },
];

const emptyForm = {
  name: '',
  category: 'Завтрак',
  time: '',
  image: '🍽️',
  ingredients: '',
  instructions: '',
};


// Разбор ингредиентов из текста рецепта

function parseIngredients(ingredientsText) {
  const result = [];

  const lines = ingredientsText.split('\n');

  for (const line of lines) {
    const match = line.trim().match(
      /^(.+?)\s*[—–-]\s*(\d+(?:[.,]\d+)?)\s*(кг|г|гр|мл|шт\.?)$/i
    );

    if (!match) {
      continue;
    }

    const name = match[1].trim();
    let amount = Number(match[2].replace(',', '.'));
    let unit = match[3].toLowerCase().trim();

    // Переводим килограммы в граммы
    if (unit === 'кг') {
      amount *= 1000;
      unit = 'г';
    }

    // Нормализуем обозначение граммов
    if (unit === 'гр') {
      unit = 'г';
    }

    // Нормализуем обозначение штук
    if (unit === 'шт') {
      unit = 'шт.';
    }

    result.push({
      name,
      amount,
      unit
    });
  }

  return result;
}



// Справочник пищевой ценности продуктов на 100 г

const nutritionDatabase = [
  {
    names: ['творог'],
    protein: 17,
    fat: 5,
    carbs: 1.8
  },
  {
    names: ['яйцо', 'яйца'],
    protein: 12.7,
    fat: 10.9,
    carbs: 0.7,
    gramsPerPiece: 50
  },
  {
    names: ['мука', 'мука пшеничная'],
    protein: 10.3,
    fat: 1.1,
    carbs: 70.6
  },
  {
    names: ['сахар'],
    protein: 0,
    fat: 0,
    carbs: 99.8
  },
  {
    names: ['молоко'],
    protein: 3.2,
    fat: 3.2,
    carbs: 4.7
  },
  {
    names: ['овсяные хлопья', 'овсянка'],
    protein: 12.3,
    fat: 6.1,
    carbs: 59.5
  },
  {
    names: ['банан'],
    protein: 1.5,
    fat: 0.2,
    carbs: 21.8,
    gramsPerPiece: 120
  },
  {
    names: ['рис'],
    protein: 7,
    fat: 0.7,
    carbs: 78.9
  },
  {
    names: ['паста', 'макароны'],
    protein: 12,
    fat: 1.1,
    carbs: 71.5
  },
  {
    names: ['помидор', 'помидоры', 'томат'],
    protein: 0.9,
    fat: 0.2,
    carbs: 3.9
  },
  {
    names: ['огурец', 'огурцы'],
    protein: 0.8,
    fat: 0.1,
    carbs: 2.8
  },
  {
    names: ['авокадо'],
    protein: 2,
    fat: 14.7,
    carbs: 8.5
  },
  {
    names: ['сыр'],
    protein: 24,
    fat: 29,
    carbs: 0
  },
  {
    names: ['оливковое масло'],
    protein: 0,
    fat: 100,
    carbs: 0
  },
  {
    names: ['апельсин'],
    protein: 0.9,
    fat: 0.2,
    carbs: 8.1,
    gramsPerPiece: 150
  },

  // Мясо и птица
  {
    names: ['курица', 'куриное филе', 'филе курицы'],
    protein: 23.6,
    fat: 1.9,
    carbs: 0,
    gramsPerPiece: 200
  },
  {
    names: ['индейка', 'филе индейки'],
    protein: 22,
    fat: 2,
    carbs: 0
  },
  {
    names: ['говядина'],
    protein: 18.9,
    fat: 12.4,
    carbs: 0
  },
  {
    names: ['свинина'],
    protein: 16,
    fat: 21.6,
    carbs: 0
  },

  // Овощи
  {
    names: ['картофель', 'картошка'],
    protein: 2,
    fat: 0.4,
    carbs: 16.3,
    gramsPerPiece: 150
  },
  {
    names: ['морковь'],
    protein: 1.3,
    fat: 0.1,
    carbs: 6.9,
    gramsPerPiece: 80
  },
  {
    names: ['лук', 'репчатый лук'],
    protein: 1.4,
    fat: 0.2,
    carbs: 10.4,
    gramsPerPiece: 75
  },
  {
    names: ['капуста', 'белокочанная капуста'],
    protein: 1.8,
    fat: 0.1,
    carbs: 4.7
  },
  {
    names: ['брокколи'],
    protein: 2.8,
    fat: 0.4,
    carbs: 6.6
  },
  {
    names: ['чеснок'],
    protein: 6.5,
    fat: 0.5,
    carbs: 29.9,
    gramsPerPiece: 5
  },

  // Крупы и бобовые
  {
    names: ['гречка', 'гречневая крупа'],
    protein: 12.6,
    fat: 3.3,
    carbs: 62.1
  },
  {
    names: ['пшено'],
    protein: 11.5,
    fat: 3.3,
    carbs: 69.3
  },
  {
    names: ['фасоль'],
    protein: 21,
    fat: 1.5,
    carbs: 47
  },
  {
    names: ['чечевица'],
    protein: 24,
    fat: 1.5,
    carbs: 46
  },

  // Дополнительные продукты
  {
    names: ['сливочное масло', 'масло сливочное'],
    protein: 0.5,
    fat: 82.5,
    carbs: 0.8
  },
  {
    names: ['грецкий орех', 'грецкие орехи', 'грецкий орехи'],
    protein: 15.2,
    fat: 65.2,
    carbs: 7
  }
];


// Автоматический расчёт БЖУ всего блюда

function calculateNutrition(ingredientsText) {
  const ingredients = parseIngredients(ingredientsText);

  const total = {
    protein: 0,
    fat: 0,
    carbs: 0
  };

  const notFound = [];

  ingredients.forEach((ingredient) => {
    const ingredientName = ingredient.name
      .toLowerCase()
      .trim()
      .replace(/ё/g, 'е');

    const product = nutritionDatabase.find((item) =>
      item.names.some((name) => {
        const normalizedName = name
          .toLowerCase()
          .replace(/ё/g, 'е');

        return (
          ingredientName === normalizedName ||
          ingredientName.startsWith(normalizedName + ' ') ||
          ingredientName.startsWith(normalizedName + '-')
        );
      })
    );

    if (!product) {
      notFound.push(ingredient.name);
      return;
    }

    let weight;

    if (ingredient.unit === 'г') {
      weight = ingredient.amount;
    } else if (ingredient.unit === 'кг') {
      weight = ingredient.amount * 1000;
    } else if (ingredient.unit === 'мл') {
      weight = ingredient.amount;
    } else if (ingredient.unit === 'шт.') {
      if (!product.gramsPerPiece) {
        notFound.push(ingredient.name);
        return;
      }

      weight = ingredient.amount * product.gramsPerPiece;
    } else {
      notFound.push(ingredient.name);
      return;
    }

    const coefficient = weight / 100;

    total.protein += product.protein * coefficient;
    total.fat += product.fat * coefficient;
    total.carbs += product.carbs * coefficient;
  });

  return {
    protein: Number(total.protein.toFixed(1)),
    fat: Number(total.fat.toFixed(1)),
    carbs: Number(total.carbs.toFixed(1)),
    notFound
  };
}


// Дневные ориентиры по БЖУ
const DAILY_NUTRITION_LIMITS = {
  protein: 50,
  fat: 70,
  carbs: 260
};

// Подсчёт суммарного БЖУ за один день
function calculateDayNutrition(mealPlan, day, mealTypes = ['Завтрак', 'Обед', 'Ужин']) {
  const total = {
    protein: 0,
    fat: 0,
    carbs: 0
  };

  mealTypes.forEach((type) => {
    const recipe = mealPlan[`${day}-${type}`];

    if (!recipe) return;

    // Берём сохранённое БЖУ или рассчитываем по ингредиентам
    const nutrition = recipe.nutrition ||
      calculateNutrition(recipe.ingredients || '');

    total.protein += Number(nutrition.protein) || 0;
    total.fat += Number(nutrition.fat) || 0;
    total.carbs += Number(nutrition.carbs) || 0;
  });

  return {
    protein: Number(total.protein.toFixed(1)),
    fat: Number(total.fat.toFixed(1)),
    carbs: Number(total.carbs.toFixed(1))
  };
}



function generateShoppingItems(mealPlan) {
  const products = {};

  // Перебираем все блюда недельного плана
  Object.values(mealPlan).forEach((recipe) => {
    if (!recipe || !recipe.ingredients) return;

    const ingredients = parseIngredients(recipe.ingredients);

    ingredients.forEach((ingredient) => {
      const key = `${ingredient.name.toLowerCase()}_${ingredient.unit}`;

      if (products[key]) {
        products[key].amount += ingredient.amount;
      } else {
        products[key] = {
          id: crypto.randomUUID(),
          name: ingredient.name,
          amount: ingredient.amount,
          unit: ingredient.unit,
          purchased: false
        };
      }
    });
  });

  return Object.values(products).map((item) => ({
    ...item,
    amount: Number(item.amount.toFixed(2))
  }));
}



function App() {
    // План питания
  const [mealPlan, setMealPlan] = useState({});
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [mealPlanLoaded, setMealPlanLoaded] = useState(false);
    // Список покупок
  const [shoppingList, setShoppingList] = useState([]);
  const [shoppingListLoaded, setShoppingListLoaded] = useState(false);
  const [newShoppingItem, setNewShoppingItem] = useState('');

  const [serverStatus, setServerStatus] = useState('Проверка подключения...');

  useEffect(() => {
    checkServer()
      .then((data) => {
        if (data.status === 'ok' && data.redis === 'connected') {
          setServerStatus('Сервер и Redis подключены');
        } else {
          setServerStatus('Проблема с подключением');
        }
      })
      .catch((error) => {
        console.error('Ошибка подключения:', error);
        setServerStatus('Сервер недоступен');
      });
  }, []);
  
  const [activePage, setActivePage] = useState('Главная');

  // Состояние авторизации
const [currentUser, setCurrentUser] = useState(null);
const [editName, setEditName] = useState('');
const [profileSaving, setProfileSaving] = useState(false);
const [currentPassword, setCurrentPassword] = useState('');
const [newPassword, setNewPassword] = useState('');
const [passwordSaving, setPasswordSaving] = useState(false);
const [authMode, setAuthMode] = useState('login');
const [authForm, setAuthForm] = useState({
  name: '',
  email: '',
  password: ''
});
const [authLoading, setAuthLoading] = useState(true);
const [authError, setAuthError] = useState('');

// Проверка авторизации при открытии приложения
useEffect(() => {
  async function checkUserSession() {
    try {
      const data = await getCurrentUser();
      setCurrentUser(data.user);
    } catch (error) {
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }

  checkUserSession();
}, []);

// Загрузка рецептов после авторизации
useEffect(() => {
  if (!currentUser) return;

  async function loadRecipes() {
    try {
      const serverRecipes = await getRecipes();
      setRecipes(serverRecipes);

      console.log('Рецепты загружены из Redis:', serverRecipes);
    } catch (error) {
      console.error('Ошибка загрузки рецептов:', error);
    }
  }

  loadRecipes();
}, [currentUser]);

// Загрузка избранного после авторизации
useEffect(() => {
  if (!currentUser) return;

  async function loadFavorites() {
    try {
      const favoriteIds = await getFavorites();
      setFavorites(favoriteIds);
      console.log('Избранное загружено из Redis:', favoriteIds);
    } catch (error) {
      console.error('Ошибка загрузки избранного:', error);
    }
  }

  loadFavorites();
}, [currentUser]);

// Загрузка плана питания после авторизации
useEffect(() => {
  if (!currentUser) {
    setMealPlanLoaded(false);
    setMealPlan({});
    return;
  }

  async function loadMealPlan() {
    setMealPlanLoaded(false);

    try {
      const savedMealPlan = await getMealPlan();
      setMealPlan(savedMealPlan);

      console.log('План питания загружен из Redis:', savedMealPlan);
    } catch (error) {
      console.error('Ошибка загрузки плана питания:', error);
    } finally {
      setMealPlanLoaded(true);
    }
  }

  loadMealPlan();
}, [currentUser]);

// Загрузка списка покупок из Redis
useEffect(() => {
  if (!currentUser) {
    setShoppingListLoaded(false);
    setShoppingList([]);
    return;
  }

  async function loadShoppingList() {
    setShoppingListLoaded(false);

    try {
      const savedShoppingList = await getShoppingList();
      setShoppingList(savedShoppingList);

      console.log('Список покупок загружен из Redis:', savedShoppingList);
    } catch (error) {
      console.error('Ошибка загрузки списка покупок:', error);
    } finally {
      setShoppingListLoaded(true);
    }
  }

  loadShoppingList();
}, [currentUser]);

// Автоматическое сохранение плана питания в Redis
useEffect(() => {
  if (!currentUser || !mealPlanLoaded) return;

  async function saveCurrentMealPlan() {
    try {
      await saveMealPlan(mealPlan);
      console.log('План питания сохранён в Redis');
    } catch (error) {
      console.error('Ошибка сохранения плана питания:', error);
    }
  }

  saveCurrentMealPlan();
}, [mealPlan, currentUser, mealPlanLoaded]);

// Автоматическое сохранение списка покупок в Redis
useEffect(() => {
  if (!currentUser || !shoppingListLoaded) return;

  async function saveCurrentShoppingList() {
    try {
      await saveShoppingList(shoppingList);

      console.log('Список покупок сохранён в Redis');
    } catch (error) {
      console.error('Ошибка сохранения списка покупок:', error);
    }
  }

  saveCurrentShoppingList();
}, [shoppingList, currentUser, shoppingListLoaded]);

  const [recipes, setRecipes] = useState(initialRecipes);
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Все');
  
  function selectRecipeForMeal(recipe) {
  if (!selectedMeal) return;

  const key = `${selectedMeal.day}-${selectedMeal.type}`;

  setMealPlan((previous) => ({
    ...previous,
    [key]: recipe
  }));

  setSelectedMeal(null);
}

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const visibleRecipes = recipes.filter((recipe) => {
    const matchesSearch = recipe.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'Все' || recipe.category === category;
    const matchesPage = activePage !== 'Избранное' || favorites.includes(recipe.id);

    return matchesSearch && matchesCategory && matchesPage;
  });

  // Добавление покупки вручную
function addShoppingItem() {
  const name = newShoppingItem.trim();

  if (!name) {
    return;
  }

  const newItem = {
    id: crypto.randomUUID(),
    name: name,
    purchased: false
  };

  setShoppingList((previous) => [...previous, newItem]);
  setNewShoppingItem('');
}

// Отметка покупки
function toggleShoppingItem(id) {
  setShoppingList((previous) =>
    previous.map((item) =>
      item.id === id
        ? { ...item, purchased: !item.purchased }
        : item
    )
  );
}

// Удаление покупки
function deleteShoppingItem(id) {
  setShoppingList((previous) =>
    previous.filter((item) => item.id !== id)
  );
}

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(recipe) {
  setEditingId(recipe.id);

  setForm({
    name: recipe.name,
    category: recipe.category,
    time: recipe.time,
    image: recipe.image,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions,
  });

  setPhotoFile(null);
  setPhotoPreview(
    recipe.imageUrl
      ? `http://localhost:5000${recipe.imageUrl}`
      : ''
  );

  setShowForm(true);
  setSelectedRecipe(null);
}

 
async function saveRecipe(event) {
  event.preventDefault();

  if (!form.name.trim() || !form.time.trim() ||
      !form.ingredients.trim() || !form.instructions.trim()) {
    alert('Заполни все поля рецепта.');
    return;
  }

  if (!/^\d+$/.test(form.time.trim()) || Number(form.time) <= 0) {
    alert('Время приготовления должно быть положительным числом.');
    return;
  }

  try {
    const formData = new FormData();

    formData.append('name', form.name);
    formData.append('category', form.category);
    formData.append('time', form.time);
    formData.append('image', form.image || '🍽️');
    formData.append('ingredients', form.ingredients);
    formData.append('instructions', form.instructions);
    // Автоматически рассчитываем БЖУ всего блюда
const nutrition = calculateNutrition(form.ingredients);

// Добавляем рассчитанные значения в данные рецепта
formData.append('nutrition', JSON.stringify({
  protein: nutrition.protein,
  fat: nutrition.fat,
  carbs: nutrition.carbs
}));

    if (photoFile) {
      formData.append('photo', photoFile);
    }

    if (editingId !== null) {
      const updatedRecipe = await updateRecipeWithPhoto(
        editingId,
        formData
      );

      setRecipes((previous) =>
        previous.map((recipe) =>
          recipe.id === editingId
            ? { ...recipe, ...updatedRecipe }
            : recipe
        )
      );
    } else {
      const newRecipe = await createRecipeWithPhoto(formData);

      setRecipes((previous) => [...previous, newRecipe]);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
    setPhotoFile(null);
    setPhotoPreview('');

  } catch (error) {
    console.error('Ошибка сохранения рецепта:', error);
    alert(error.message || 'Не удалось сохранить рецепт.');
  }
}


  async function deleteRecipe(id) {
  if (!window.confirm('Ты действительно хочешь удалить этот рецепт?')) return;

  try {
    // Удаляем рецепт из Redis через сервер
    await deleteRecipeFromServer(id);

    // Удаляем рецепт из интерфейса
    setRecipes((previous) =>
      previous.filter((recipe) => recipe.id !== id)
    );

    // Убираем рецепт из избранного
    setFavorites((previous) =>
      previous.filter((favoriteId) => favoriteId !== id)
    );

    // Закрываем окно просмотра рецепта
    setSelectedRecipe(null);

  } catch (error) {
    console.error('Ошибка удаления рецепта:', error);
    alert(error.message || 'Не удалось удалить рецепт.');
  }
}

  async function toggleFavorite(id) {
  const isFavorite = favorites.includes(id);

  try {
    if (isFavorite) {
      await removeFavorite(id);

      setFavorites((previous) =>
        previous.filter((favoriteId) => favoriteId !== id)
      );
    } else {
      await addFavorite(id);

      setFavorites((previous) =>
        [...previous, id]
      );
    }
  } catch (error) {
    console.error('Ошибка изменения избранного:', error);
    alert(error.message || 'Не удалось изменить избранное.');
  }
}

  function changePage(page) {
    setActivePage(page);
    setSearch('');
    setCategory('Все');
    setSelectedRecipe(null);
  }

  // Обработка входа и регистрации
async function handleAuthSubmit(event) {
  event.preventDefault();
  setAuthError('');

  try {
    let data;

    if (authMode === 'register') {
      data = await registerUser(authForm);
    } else {
      data = await loginUser({
        email: authForm.email,
        password: authForm.password
      });
    }

    setCurrentUser(data.user);

    setAuthForm({
      name: '',
      email: '',
      password: ''
    });
  } catch (error) {
    setAuthError(error.message);
  }
}

// Изменение полей формы
function handleAuthChange(event) {
  const { name, value } = event.target;

  setAuthForm(previous => ({
    ...previous,
    [name]: value
  }));
}

  // Пока проверяется авторизация
if (authLoading) {
  return (
    <div className="auth-loading">
      Проверяем авторизацию...
    </div>
  );
}

// Если пользователь не вошёл — показываем форму
if (!currentUser) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🥗</div>

        <h1>Тарелка</h1>
        <p className="auth-subtitle">
          Твой рацион. Твои рецепты. Твоя неделя.
        </p>

        <h2>
          {authMode === 'login'
            ? 'С возвращением!'
            : 'Создать аккаунт'}
        </h2>

        <p>
          {authMode === 'login'
            ? 'Войди, чтобы продолжить.'
            : 'Зарегистрируйся и начни планировать питание.'}
        </p>

        <form onSubmit={handleAuthSubmit}>
          {authMode === 'register' && (
            <label>
              Имя
              <input
                type="text"
                name="name"
                value={authForm.name}
                onChange={handleAuthChange}
                placeholder="Как тебя зовут?"
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              name="email"
              value={authForm.email}
              onChange={handleAuthChange}
              placeholder="example@mail.com"
              required
            />
          </label>

          <label>
            Пароль
            <input
              type="password"
              name="password"
              value={authForm.password}
              onChange={handleAuthChange}
              placeholder="Минимум 6 символов"
              required
              minLength={6}
            />
          </label>

          {authError && (
            <p className="auth-error">{authError}</p>
          )}

          <button type="submit" className="primary-button">
            {authMode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <div className="auth-switch">
          {authMode === 'login'
            ? 'Ещё нет аккаунта?'
            : 'Уже есть аккаунт?'}

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login');
              setAuthError('');
            }}
          >
            {authMode === 'login' ? 'Регистрация' : 'Войти'}
          </button>
        </div>
      </div>
    </div>
  );
}

return (
  <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div>
            <h2>Тарелка</h2>
          </div>
        </div>


        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${activePage === item.label ? 'active' : ''}`}
              onClick={() => changePage(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-mini">
  <div className="avatar">
    {currentUser?.name?.charAt(0).toUpperCase()}
  </div>

  <div>
    <strong>{currentUser?.name}</strong>
    <span>{currentUser?.email}</span>
  </div>

  <button
    type="button"
    onClick={async () => {
      try {
        await logoutUser();
        setCurrentUser(null);
        setAuthMode('login');
        setAuthError('');
      } catch (error) {
        alert(error.message);
      }
    }}
    title="Выйти из аккаунта"
  >
    Выйти
  </button>
</div>
        </div>
      </aside>

      <main className="main-content">

        {activePage === 'Главная' && (
          <>
            
<section className="home-page-heading">
  <div>
    <h1>Главная</h1>
    <p>Мои рецепты и блюда на неделю</p>
  </div>

  <button
    className="primary-button"
    onClick={openCreateForm}
  >
    + Добавить рецепт
  </button>
</section>


            <section className="recipes-section">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">ИДЕИ ДЛЯ ТЕБЯ</div>
                  <h2>Популярные рецепты</h2>
                </div>
                <button className="text-button" onClick={() => changePage('Рецепты')}>
                  Все рецепты →
                </button>
              </div>

              <div className="recipe-grid">
                {recipes.slice(0, 3).map((recipe) => (
                  <article className="recipe-card" key={recipe.id}>
                    <div className={`recipe-image ${recipe.color}`}>
  {recipe.imageUrl ? (
    <img
      src={`http://localhost:5000${recipe.imageUrl}`}
      alt={recipe.name}
    />
  ) : (
  <span className="recipe-image-placeholder">
    Фото не добавлено
  </span>
  )}

  <button
    className={`favorite-button ${favorites.includes(recipe.id) ? 'is-favorite' : ''}`}
    onClick={() => toggleFavorite(recipe.id)}
    aria-label="Добавить в избранное"
  >
    {favorites.includes(recipe.id) ? '♥' : '♡'}
  </button>
</div>
                    <div className="recipe-info">
                      <span className="recipe-category">{recipe.category}</span>
                      <h3>{recipe.name}</h3>
                      <div className="recipe-time">◷ {recipe.time} минут</div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="meal-section">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">ТВОЙ РАЦИОН</div>
                  <h2>План на сегодня</h2>
                </div>
                <button className="text-button" onClick={() => changePage('План питания')}>
                  Весь план →
                </button>
              </div>
              <div className="meal-list">
                <div className="meal-item">
                  <span className="meal-emoji">🥣</span>
                  <div><strong>Завтрак</strong><span>Овсяная каша с ягодами</span></div>
                  <span className="meal-time">09:00</span>
                </div>
                <div className="meal-item">
                  <span className="meal-emoji">🍝</span>
                  <div><strong>Обед</strong><span>Паста с томатами</span></div>
                  <span className="meal-time">13:00</span>
                </div>
                <div className="meal-item">
                  <span className="meal-emoji">🥗</span>
                  <div><strong>Ужин</strong><span>Пока не выбран</span></div>
                  <span className="meal-time">19:00</span>
                </div>
              </div>
            </section>
          </>
        )}

        {(activePage === 'Рецепты' || activePage === 'Избранное') && (
          <section className="recipes-page">
            <div className="recipes-page-heading">
              <div>
                <div className="eyebrow">
                  {activePage === 'Избранное' ? 'ТВОИ ЛЮБИМЫЕ БЛЮДА' : 'КОЛЛЕКЦИЯ ВКУСНЫХ ИДЕЙ'}
                </div>
                <h1>{activePage}</h1>
                <p>
                  {activePage === 'Избранное'
                    ? 'Рецепты, которые ты сохранил.'
                    : 'Собирай свои любимые блюда в одном месте.'}
                </p>
              </div>
              {activePage === 'Рецепты' && (
                <button className="primary-button add-recipe-button" onClick={openCreateForm}>
                  + Добавить рецепт
                </button>
              )}
            </div>

            <div className="recipe-toolbar">
              <div className="search-box">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Найти рецепт..."
                />
              </div>
              <div className="category-filters">
                {['Все', 'Завтрак', 'Обед', 'Ужин', 'Десерт'].map((item) => (
                  <button
                    key={item}
                    className={`filter-button ${category === item ? 'selected' : ''}`}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="recipe-count">Найдено рецептов: {visibleRecipes.length}</div>

            {visibleRecipes.length > 0 ? (
              <div className="recipe-grid full-recipe-grid">
                {visibleRecipes.map((recipe) => (
                  <article className="recipe-card" key={recipe.id}>
                   <div className={`recipe-image ${recipe.color}`}>
  {recipe.imageUrl ? (
    <img
      src={`http://localhost:5000${recipe.imageUrl}`}
      alt={recipe.name}
    />
  ) : (
    <span className="recipe-image-placeholder">
  Фото не добавлено
</span>
  )}

  <button
    className={`favorite-button ${favorites.includes(recipe.id) ? 'is-favorite' : ''}`}
    onClick={() => toggleFavorite(recipe.id)}
    aria-label="Добавить в избранное"
  >
    {favorites.includes(recipe.id) ? '♥' : '♡'}
  </button>
</div>
                    <div className="recipe-info">
                      <span className="recipe-category">{recipe.category}</span>
                      <h3>{recipe.name}</h3>
                      <div className="recipe-time">◷ {recipe.time} минут</div>
                      <button
                        className="recipe-open-button"
                        onClick={() => setSelectedRecipe(recipe)}
                      >
                        Подробнее →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="no-recipes">
                <span>🍽️</span>
                <h3>Рецепты не найдены</h3>
                <p>Попробуй изменить поиск или выбрать другую категорию.</p>
              </div>
            )}
          </section>
        )}

        {activePage === 'План питания' && (
  <section className="meal-plan-page">
  <div className="meal-plan-heading">
    <h1>План питания</h1>
    <p>Меню на неделю</p>
  </div>

    <div className="meal-plan-grid">
      {[
        'Понедельник',
        'Вторник',
        'Среда',
        'Четверг',
        'Пятница',
        'Суббота',
        'Воскресенье'
      ].map((day) => (
        <div className="meal-day-card" key={day}>
          <h2>{day}</h2>

      {(() => {
  const dayNutrition = calculateDayNutrition(mealPlan, day);

  const limits = DAILY_NUTRITION_LIMITS;

  const breakfastAndLunch = calculateDayNutrition(
    mealPlan,
    day,
    ['Завтрак', 'Обед']
  );

  const nutrients = [
    { key: 'protein', label: 'Белки', unit: 'г' },
    { key: 'fat', label: 'Жиры', unit: 'г' },
    { key: 'carbs', label: 'Углеводы', unit: 'г' }
  ];

  return (
    <div className="day-nutrition">
      <h3>Итого за день</h3>

      <div className="day-nutrition-grid">
        {nutrients.map((item) => {
          const value = dayNutrition[item.key];
          const limit = limits[item.key];
          const percent = Math.min((value / limit) * 100, 100);
          const remaining = Math.max(limit - value, 0);

          return (
            <div className="day-nutrition-item" key={item.key}>
              <div className="day-nutrition-info">
                <span>{item.label}</span>
                <strong>
                  {value} / {limit} {item.unit}
                </strong>
              </div>

              <div className="day-nutrition-progress">
                <div
  className="day-nutrition-progress-fill"
  style={{
    width: `${percent}%`,
    background:
      value > limit
        ? '#bd6252'
        : value >= limit * 0.9
          ? '#d6a04b'
          : '#7b9b78'
  }}
/>
              </div>

              <small>
                {value > limit
                  ? `Превышение: ${(value - limit).toFixed(1)} ${item.unit}`
                  : `Осталось: ${remaining.toFixed(1)} ${item.unit}`}
              </small>
            </div>
          );
        })}
      </div>

      {!mealPlan[`${day}-Ужин`] &&
        nutrients.some(
          (item) => breakfastAndLunch[item.key] >= limits[item.key]
        ) && (
          <p className="day-nutrition-warning">
            Дневной ориентир по одному или нескольким показателям уже достигнут
            до ужина. Учитывайте это при выборе блюда и порции.
          </p>
        )}
    </div>
  );
})()}

          {[
            { type: 'Завтрак', icon: '🍳' },
            { type: 'Обед', icon: '🍲' },
            { type: 'Ужин', icon: '🍽️' }
          ].map((meal) => (
            <div className="meal-slot" key={meal.type}>
              <div className="meal-slot-heading">
                <span>{meal.icon}</span>
                <strong>{meal.type}</strong>
              </div>

              {mealPlan[`${day}-${meal.type}`] ? (
  <div className="meal-selected-recipe">
    <div className="meal-selected-name">
  <strong>
    ✓ {mealPlan[`${day}-${meal.type}`].name}
  </strong>

  <small>
    ◷ {mealPlan[`${day}-${meal.type}`].time} минут
  </small>
</div>

{/* Пищевая ценность всего блюда */}
{mealPlan[`${day}-${meal.type}`].nutrition && (
  <div className="meal-nutrition">
    <span>
      Б: {Number(mealPlan[`${day}-${meal.type}`].nutrition.protein).toFixed(1)} г
    </span>

    <span>
      Ж: {Number(mealPlan[`${day}-${meal.type}`].nutrition.fat).toFixed(1)} г
    </span>

    <span>
      У: {Number(mealPlan[`${day}-${meal.type}`].nutrition.carbs).toFixed(1)} г
    </span>
  </div>
)}

    <button
      className="meal-add-button"
      onClick={() => setSelectedMeal({ day, type: meal.type })}
    >
      Заменить блюдо
    </button>

    <button
      className="meal-remove-button"
      onClick={() => {
        const key = `${day}-${meal.type}`;

        setMealPlan((previous) => {
          const updated = { ...previous };
          delete updated[key];
          return updated;
        });
      }}
    >
      Удалить блюдо ×
    </button>
  </div>
) : (
  <button
    className="meal-add-button"
    onClick={() => setSelectedMeal({ day, type: meal.type })}
  >
    + Добавить рецепт
  </button>
)}
            </div>
          ))}
        </div>
      ))}
    </div>
  </section>
)}

{/* Страница списка покупок */}
{activePage === 'Список покупок' && (
  <section className="shopping-page">
    <div className="eyebrow">ТВОЙ СПИСОК</div>

    <h1>Список покупок</h1>

    <p>
      Все продукты, которые понадобятся для твоих блюд.
    </p>

    <button
  className="generate-shopping-button"
  onClick={() => {
    const generatedItems = generateShoppingItems(mealPlan);

    if (generatedItems.length === 0) {
      alert('В рецептах плана питания не найдены ингредиенты в нужном формате.');
      return;
    }

    setShoppingList((previous) => {
  const manualItems = previous.filter(
    (item) => item.source !== 'meal-plan'
  );

  const generatedWithStatus = generatedItems.map((item) => {
    const existingItem = previous.find(
      (oldItem) =>
        oldItem.source === 'meal-plan' &&
        oldItem.name.toLowerCase() === item.name.toLowerCase() &&
        oldItem.unit === item.unit
    );

    return {
      ...item,
      purchased: existingItem ? existingItem.purchased : false,
      source: 'meal-plan'
    };
  });

  return [...manualItems, ...generatedWithStatus];
});

    alert('Список покупок сформирован!');
  }}
>
  🛒 Сформировать из плана питания
</button>

    <div className="shopping-add-form">
      <input
        type="text"
        placeholder="Например, Молоко"
        value={newShoppingItem}
        onChange={(event) => setNewShoppingItem(event.target.value)}
      />

      <button onClick={addShoppingItem}>
        + Добавить
      </button>
    </div>

    <div className="shopping-list">
      {shoppingList.length === 0 ? (
        <div className="shopping-empty">
          <span>🛒</span>
          <h3>Список пока пуст</h3>
          <p>Добавь продукты вручную или сформируй список из плана питания.</p>
        </div>
      ) : (
        shoppingList.map((item) => (
          <div className="shopping-item" key={item.id}>
            <label>
              <input
                type="checkbox"
                checked={item.purchased}
                onChange={() => toggleShoppingItem(item.id)}
              />

              <span className={item.purchased ? 'purchased' : ''}>
  {item.name}
  {item.amount !== undefined && item.unit
    ? ` — ${item.amount} ${item.unit}`
    : ''}
</span>
            </label>

            <button
              className="shopping-delete"
              onClick={() => deleteShoppingItem(item.id)}
            >
              ×
            </button>
          </div>
        ))
      )}
    </div>
  </section>
)}


{/* Страница профиля */}
{activePage === 'Профиль' && (
  <section className="profile-page">
    <div className="eyebrow">ТВОЙ АККАУНТ</div>

    <h1>Мой профиль</h1>

    <p className="profile-description">
      Управляй своими данными и настройками аккаунта.
    </p>

    {/* Карточка пользователя */}
    <div className="profile-card">
      <div className="profile-avatar">
        {currentUser?.name?.charAt(0).toUpperCase() || '👤'}
      </div>

      <div className="profile-info">
        <h2>{currentUser?.name || 'Пользователь'}</h2>
        <p>{currentUser?.email || 'Email не указан'}</p>
      </div>
    </div>

    {/* Статистика профиля */}
    <div className="profile-stats">
      <div className="profile-stat-card">
        <span className="profile-stat-icon">📖</span>
        <strong>{recipes.length}</strong>
        <span>Мои рецепты</span>
      </div>

      <div className="profile-stat-card">
        <span className="profile-stat-icon">❤️</span>
        <strong>{favorites.length}</strong>
        <span>Избранное</span>
      </div>

      <div className="profile-stat-card">
        <span className="profile-stat-icon">🍽️</span>
        <strong>
          {Object.values(mealPlan).filter(Boolean).length}
        </strong>
        <span>Запланировано блюд</span>
      </div>
    </div>

    {/* Информация об аккаунте */}
    <div className="profile-details">
      <h3>Информация об аккаунте</h3>

      {/* Изменение имени */}
      <div className="profile-edit-form">
        <label htmlFor="editName">Изменить имя</label>

        <input
          id="editName"
          type="text"
          value={editName}
          onChange={(event) => setEditName(event.target.value)}
          placeholder="Введи новое имя"
        />

        <button
          type="button"
          disabled={profileSaving}
          onClick={async () => {
            if (!editName.trim()) {
              alert('Введи новое имя');
              return;
            }

            try {
              setProfileSaving(true);

              const data = await updateProfile(editName);

              setCurrentUser(data.user);
              setEditName('');

              alert('Имя успешно изменено');
            } catch (error) {
              alert(error.message);
            } finally {
              setProfileSaving(false);
            }
          }}
        >
          {profileSaving ? 'Сохранение...' : 'Сохранить имя'}
        </button>
      </div>

      {/* Смена пароля */}
<div className="profile-password-form">
  <h3>Безопасность аккаунта</h3>

  <label htmlFor="currentPassword">
    Текущий пароль
  </label>

  <input
    id="currentPassword"
    type="password"
    value={currentPassword}
    onChange={(event) => setCurrentPassword(event.target.value)}
    placeholder="Введи текущий пароль"
  />

  <label htmlFor="newPassword">
    Новый пароль
  </label>

  <input
    id="newPassword"
    type="password"
    value={newPassword}
    onChange={(event) => setNewPassword(event.target.value)}
    placeholder="Минимум 8 символов"
  />

  <button
    type="button"
    disabled={passwordSaving}
    onClick={async () => {
      if (!currentPassword || !newPassword) {
        alert('Заполни оба поля пароля');
        return;
      }

      if (newPassword.length < 8) {
        alert('Новый пароль должен содержать минимум 8 символов');
        return;
      }

      try {
        setPasswordSaving(true);

        const data = await updatePassword(
          currentPassword,
          newPassword
        );

        alert(data.message);

        setCurrentPassword('');
        setNewPassword('');
      } catch (error) {
        alert(error.message);
      } finally {
        setPasswordSaving(false);
      }
    }}
  >
    {passwordSaving ? 'Изменение...' : 'Изменить пароль'}
  </button>
</div>

      {/* Данные пользователя */}
      <div className="profile-detail-row">
        <span>Имя</span>
        <strong>{currentUser?.name || 'Не указано'}</strong>
      </div>

      <div className="profile-detail-row">
        <span>Электронная почта</span>
        <strong>{currentUser?.email || 'Не указана'}</strong>
      </div>
    </div>

    {/* Выход из аккаунта */}
    <button
      type="button"
      className="profile-logout-button"
      onClick={async () => {
        try {
          await logoutUser();
          setCurrentUser(null);
          setAuthMode('login');
          setAuthError('');
        } catch (error) {
          alert(error.message);
        }
      }}
    >
      Выйти из аккаунта
    </button>
  </section>
)}

{/* Заглушки остальных разделов */}
{activePage !== 'Главная' &&
  activePage !== 'Рецепты' &&
  activePage !== 'Избранное' &&
  activePage !== 'План питания' &&
  activePage !== 'Список покупок' &&
  activePage !== 'Профиль' && (
    <section className="placeholder-page">
      <div className="placeholder-icon">🥗</div>
      <div className="eyebrow">ПРОЕКТ «ТАРЕЛКА»</div>
      <h1>{activePage}</h1>
      <p>Этот раздел мы реализуем на следующих этапах разработки.</p>
      <button
        className="primary-button"
        onClick={() => changePage('Главная')}
      >
        Вернуться на главную →
      </button>
    </section>
  )}


  {selectedMeal && (
  <div className="modal-overlay">
    <div className="modal-card">
      <div className="modal-heading">
        <div>
          <div className="eyebrow">
            {selectedMeal.day.toUpperCase()}
          </div>
          <h2>Выбрать {selectedMeal.type.toLowerCase()}</h2>
        </div>

        <button
          className="modal-close"
          onClick={() => setSelectedMeal(null)}
        >
          ×
        </button>
      </div>

      {recipes.length === 0 ? (
        <p>У тебя пока нет рецептов. Сначала добавь блюдо в разделе «Рецепты».</p>
      ) : (
        <div className="meal-recipe-list">
          {recipes.map((recipe) => (
            <button
              key={recipe.id}
              className="meal-recipe-option"
              onClick={() => selectRecipeForMeal(recipe)}
            >
              <span className="recipe-image-placeholder">
  Фото не добавлено
</span>
              <span>
                <strong>{recipe.name}</strong>
                <small>{recipe.category} · {recipe.time} минут</small>
              </span>
              <span>→</span>
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
)}

                <div style={{
          padding: '10px 16px',
          marginTop: '20px',
          fontSize: '13px',
          color: '#777'
        }}>
          <span
            style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: serverStatus === 'Сервер и Redis подключены'
                ? '#3A9D5D'
                : '#C97842',
              marginRight: '8px'
            }}
          />
          {serverStatus}
        </div>

        <footer className="footer">
          Тарелка © 2026 · Твой рацион. Твои рецепты. Твоя неделя.
        </footer>
      </main>

      {showForm && (
        <div className="modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowForm(false);
        }}>
          <form className="recipe-form modal-card" onSubmit={saveRecipe}>
            <div className="modal-heading">
              <div>
                <div className="eyebrow">ТВОЯ КУЛИНАРНАЯ КОЛЛЕКЦИЯ</div>
                <h2>{editingId !== null ? 'Редактировать рецепт' : 'Новый рецепт'}</h2>
              </div>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)}>×</button>
            </div>

            <label>
              Название блюда
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Например, Овсяная каша с ягодами"
              />
            </label>

            <div className="photo-upload-field">
  <label>
    Фотография блюда
    <input
      type="file"
      accept="image/*"
      onChange={(event) => {
        const file = event.target.files[0];

        if (file) {
          setPhotoFile(file);
          setPhotoPreview(URL.createObjectURL(file));
        }
      }}
    />
  </label>

  {photoPreview && (
    <img
      src={photoPreview}
      alt="Предпросмотр блюда"
      className="photo-preview"
    />
  )}
</div>

            <div className="form-row">
              <label>
                Категория
                <select
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                >
                  <option>Завтрак</option>
                  <option>Обед</option>
                  <option>Ужин</option>
                  <option>Десерт</option>
                </select>
              </label>
              <label>
                Время (минут)
                <input
                  required
                  type="number"
                  min="1"
                  value={form.time}
                  onChange={(event) => setForm({ ...form, time: event.target.value })}
                  placeholder="30"
                />
              </label>
            </div>

            <label>
              
Ингредиенты
<textarea
  required
  rows="5"
  value={form.ingredients}
  onChange={(event) => setForm({ ...form, ingredients: event.target.value })}
  placeholder={`Каждый ингредиент с новой строки:

Молоко — 200 мл
Овсяные хлопья — 100 г
Банан — 1 шт.
Сахар — 2 ст. л.`}
/>
<small className="ingredient-hint">
  Указывай каждый продукт с новой строки в формате:
  название — количество — единица измерения.
</small>

            </label>

            <label>
              Способ приготовления
              <textarea
                required
                rows="4"
                value={form.instructions}
                onChange={(event) => setForm({ ...form, instructions: event.target.value })}
                placeholder="Опиши шаги приготовления..."
              />
            </label>

            <div className="form-actions">
              <button type="button" className="cancel-button" onClick={() => setShowForm(false)}>
                Отмена
              </button>
              <button type="submit" className="primary-button">
                {editingId !== null ? 'Сохранить изменения' : 'Добавить рецепт'}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecipe && (
        <div className="modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedRecipe(null);
        }}>
          <div className="modal-card recipe-details">
            <div className="modal-heading">
              <div>
                <div className="eyebrow">{selectedRecipe.category.toUpperCase()}</div>
                <h2>{selectedRecipe.image} {selectedRecipe.name}</h2>
              </div>
              <button className="modal-close" onClick={() => setSelectedRecipe(null)}>×</button>
            </div>
            <p className="detail-time">◷ Время приготовления: {selectedRecipe.time} минут</p>
            {selectedRecipe.nutrition && (
  <div className="detail-nutrition">
    <h3>Пищевая ценность всего блюда</h3>

    <div className="nutrition-values">
      <div>
        <strong>{Number(selectedRecipe.nutrition.protein).toFixed(1)} г</strong>
        <span>Белки</span>
      </div>

      <div>
        <strong>{Number(selectedRecipe.nutrition.fat).toFixed(1)} г</strong>
        <span>Жиры</span>
      </div>

      <div>
        <strong>{Number(selectedRecipe.nutrition.carbs).toFixed(1)} г</strong>
        <span>Углеводы</span>
      </div>
    </div>
  </div>
)}
            <h3>Ингредиенты</h3>
            <p className="detail-text">{selectedRecipe.ingredients}</p>
            <h3>Приготовление</h3>
            <p className="detail-text">{selectedRecipe.instructions}</p>
            <div className="form-actions">
              <button className="delete-button" onClick={() => deleteRecipe(selectedRecipe.id)}>
                Удалить
              </button>
              <button className="cancel-button" onClick={() => openEditForm(selectedRecipe)}>
                Редактировать
              </button>
              <button className="primary-button" onClick={() => setSelectedRecipe(null)}>
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
