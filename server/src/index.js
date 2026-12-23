
import express from 'express';
import cors from 'cors';
import redis from 'redis';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import session from 'express-session';
import { RedisStore } from 'connect-redis';
import bcrypt from 'bcrypt';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url))
});

console.log('Путь к .env:', fileURLToPath(new URL('../../.env', import.meta.url)));
console.log('Пароль загружен:', Boolean(process.env.REDIS_PASSWORD));
console.log('Длина пароля:', process.env.REDIS_PASSWORD?.length);

const app = express();
const PORT = 5000;

// Папка для фотографий рецептов
const uploadsDir = fileURLToPath(
  new URL('../uploads/', import.meta.url)
);

fs.mkdirSync(uploadsDir, { recursive: true });

// Разрешаем браузеру получать загруженные фотографии
app.use('/uploads', express.static(uploadsDir));

// Настройка загрузки фотографий
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  }
});

// Разрешаем только изображения
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Можно загружать только изображения'));
    }
  }
});

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET не задан в файле .env');
}

// Настройка взаимодействия с React
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

// Подключение к Redis
const redisClient = redis.createClient({
  password: process.env.REDIS_PASSWORD,
  socket: {
    host: '127.0.0.1',
    port: 6379
  }
});

redisClient.on('error', (error) => {
  console.error('Ошибка Redis:', error);
});

// Настройка хранения пользовательских сессий в Redis
const sessionStore = new RedisStore({
  client: redisClient,
  prefix: 'tarelka:session:'
});

// Подключение сессий к Express
app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  name: 'tarelka.sid',
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

// Проверка авторизации пользователя
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: 'Необходимо войти в аккаунт'
    });
  }

  next();
}

// Проверка работы сервера
app.get('/', (req, res) => {
  res.send('Сервер приложения Тарелка работает!');
});

// Проверка сервера и базы данных
app.get('/api/health', async (req, res) => {
  try {
    await redisClient.ping();

    res.json({
      status: 'ok',
      server: 'connected',
      redis: 'connected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      redis: 'disconnected'
    });
  }
});

// Регистрация нового пользователя
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Проверяем заполнение полей
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: 'Заполните все поля'
      });
    }

    // Проверяем длину пароля
    if (password.length < 6) {
      return res.status(400).json({
        message: 'Пароль должен содержать минимум 6 символов'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Проверяем, существует ли пользователь
    const existingUserId = await redisClient.get(
      `user:email:${normalizedEmail}`
    );

    if (existingUserId) {
      return res.status(409).json({
        message: 'Пользователь с таким email уже существует'
      });
    }

    // Создаём идентификатор пользователя
    const userId = randomUUID();

    // Хешируем пароль
    const passwordHash = await bcrypt.hash(password, 12);

    // Создаём данные пользователя
    const user = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash
    };

    // Сохраняем пользователя в Redis
    await redisClient.set(
      `user:${userId}`,
      JSON.stringify(user)
    );

    // Сохраняем связь email и ID пользователя
    await redisClient.set(
      `user:email:${normalizedEmail}`,
      userId
    );

    // Создаём пользовательскую сессию
    req.session.userId = userId;

    res.status(201).json({
      message: 'Регистрация прошла успешно',
      user: {
        id: userId,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка регистрации:', error);

    res.status(500).json({
      message: 'Не удалось зарегистрировать пользователя'
    });
  }
});

// Вход пользователя
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: 'Введите email и пароль'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Ищем пользователя по email
    const userId = await redisClient.get(
      `user:email:${normalizedEmail}`
    );

    if (!userId) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      });
    }

    // Получаем данные пользователя
    const userData = await redisClient.get(`user:${userId}`);

    if (!userData) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      });
    }

    const user = JSON.parse(userData);

    // Сравниваем введённый пароль с хешем
    const passwordIsValid = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      });
    }

    // Создаём новую сессию
    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    req.session.userId = userId;

    res.json({
      message: 'Вход выполнен успешно',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка входа:', error);

    res.status(500).json({
      message: 'Не удалось выполнить вход'
    });
  }
});

// Получение информации о текущем пользователе
app.get('/api/auth/me', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Пользователь не авторизован'
      });
    }

    const userData = await redisClient.get(
      `user:${req.session.userId}`
    );

    if (!userData) {
      return res.status(401).json({
        message: 'Пользователь не найден'
      });
    }

    const user = JSON.parse(userData);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка получения пользователя:', error);

    res.status(500).json({
      message: 'Не удалось получить данные пользователя'
    });
  }
});

// Изменение имени пользователя
app.put('/api/auth/profile', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Необходимо войти в аккаунт'
      });
    }

    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Имя не может быть пустым'
      });
    }

    const userId = req.session.userId;

    const userData = await redisClient.get(`user:${userId}`);

    if (!userData) {
      return res.status(404).json({
        message: 'Пользователь не найден'
      });
    }

    const user = JSON.parse(userData);

    user.name = name.trim();

    await redisClient.set(
      `user:${userId}`,
      JSON.stringify(user)
    );

    res.json({
      message: 'Имя успешно изменено',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка изменения имени:', error);

    res.status(500).json({
      message: 'Не удалось изменить имя'
    });
  }
});

// Изменение пароля пользователя
app.put('/api/auth/password', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        message: 'Необходимо войти в аккаунт'
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Заполни оба поля пароля'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'Новый пароль должен содержать минимум 8 символов'
      });
    }

    const userId = req.session.userId;
    const userData = await redisClient.get(`user:${userId}`);

    if (!userData) {
      return res.status(404).json({
        message: 'Пользователь не найден'
      });
    }

    const user = JSON.parse(userData);

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(400).json({
        message: 'Текущий пароль указан неверно'
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    user.passwordHash = newPasswordHash;

    await redisClient.set(
      `user:${userId}`,
      JSON.stringify(user)
    );

    // Проверяем, что новый хеш действительно сохранился
    const savedUserData = await redisClient.get(`user:${userId}`);
    const savedUser = JSON.parse(savedUserData);

    const passwordSaved = await bcrypt.compare(
      newPassword,
      savedUser.passwordHash
    );

    if (!passwordSaved) {
      return res.status(500).json({
        message: 'Новый пароль не удалось сохранить'
      });
    }

    res.json({
      message: 'Пароль успешно изменён'
    });

  } catch (error) {
    console.error('Ошибка изменения пароля:', error);

    res.status(500).json({
      message: 'Не удалось изменить пароль'
    });
  }
});

// Выход пользователя
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('Ошибка выхода:', error);

      return res.status(500).json({
        message: 'Не удалось выйти из аккаунта'
      });
    }

    res.clearCookie('tarelka.sid');

    res.json({
      message: 'Выход выполнен успешно'
    });
  });
});

// Получение рецептов текущего пользователя
app.get('/api/recipes', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const recipesKey = `user:${userId}:recipes`;

    const recipesData = await redisClient.hGetAll(recipesKey);

    const recipes = Object.entries(recipesData).map(([id, value]) => ({
      ...JSON.parse(value),
      id
    }));

    res.json(recipes);
  } catch (error) {
    console.error('Ошибка получения рецептов:', error);
    res.status(500).json({
      message: 'Не удалось получить рецепты'
    });
  }
});

// Создание нового рецепта
app.post('/api/recipes', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    const userId = req.session.userId;
    const recipesKey = `user:${userId}:recipes`;

    const { name, category, time, image, ingredients, instructions, nutrition } = req.body;

let parsedNutrition = null;

if (nutrition) {
  try {
    parsedNutrition = JSON.parse(nutrition);
  } catch {
    return res.status(400).json({
      message: 'Некорректные данные БЖУ'
    });
  }
}

    if (!name?.trim() || !category || !time ||
        !ingredients?.trim() || !instructions?.trim()) {
      return res.status(400).json({
        message: 'Заполните все обязательные поля'
      });
    }

    const id = randomUUID();

    const recipe = {
  name: name.trim(),
  category,
  time: String(time),
  image: image || '🍽️',
  imageUrl: req.file ? `/uploads/${req.file.filename}` : '',
  ingredients: ingredients.trim(),
  instructions: instructions.trim(),
  nutrition: parsedNutrition
};

    await redisClient.hSet(recipesKey, id, JSON.stringify(recipe));

    res.status(201).json({ ...recipe, id });
  } catch (error) {
    console.error('Ошибка создания рецепта:', error);
    res.status(500).json({
      message: 'Не удалось создать рецепт'
    });
  }
});

// Редактирование рецепта текущего пользователя
app.put('/api/recipes/:id', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    const userId = req.session.userId;
    const recipesKey = `user:${userId}:recipes`;
    const { id } = req.params;

    const existingRecipe = await redisClient.hGet(recipesKey, id);

    if (!existingRecipe) {
      return res.status(404).json({
        message: 'Рецепт не найден'
      });
    }

    const { name, category, time, image, ingredients, instructions, nutrition } = req.body;

let parsedNutrition = null;

if (nutrition) {
  try {
    parsedNutrition = JSON.parse(nutrition);
  } catch {
    return res.status(400).json({
      message: 'Некорректные данные БЖУ'
    });
  }
}

    if (!name?.trim() || !category || !time ||
        !ingredients?.trim() || !instructions?.trim()) {
      return res.status(400).json({
        message: 'Заполните все обязательные поля'
      });
    }

    const oldRecipe = JSON.parse(existingRecipe);

const recipe = {
  name: name.trim(),
  category,
  time: String(time),
  image: image || '🍽️',
  imageUrl: req.file
    ? `/uploads/${req.file.filename}`
    : oldRecipe.imageUrl || '',
  ingredients: ingredients.trim(),
  instructions: instructions.trim(),
  nutrition: parsedNutrition || oldRecipe.nutrition || null
};

    await redisClient.hSet(recipesKey, id, JSON.stringify(recipe));

    res.json({ ...recipe, id });
  } catch (error) {
    console.error('Ошибка редактирования рецепта:', error);
    res.status(500).json({
      message: 'Не удалось изменить рецепт'
    });
  }
});

// Удаление рецепта текущего пользователя
app.delete('/api/recipes/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const recipesKey = `user:${userId}:recipes`;
    const { id } = req.params;

    const deleted = await redisClient.hDel(recipesKey, id);

    if (!deleted) {
      return res.status(404).json({
        message: 'Рецепт не найден'
      });
    }

    res.json({
      message: 'Рецепт успешно удалён'
    });
  } catch (error) {
    console.error('Ошибка удаления рецепта:', error);
    res.status(500).json({
      message: 'Не удалось удалить рецепт'
    });
  }
});

// Получение избранного текущего пользователя
app.get('/api/favorites', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const favoritesKey = `user:${userId}:favorites`;

    const favorites = await redisClient.sMembers(favoritesKey);

    res.json(favorites);
  } catch (error) {
    console.error('Ошибка получения избранного:', error);
    res.status(500).json({
      message: 'Не удалось получить избранное'
    });
  }
});

// Добавление рецепта в избранное
app.post('/api/favorites/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const recipesKey = `user:${userId}:recipes`;
    const favoritesKey = `user:${userId}:favorites`;
    const { id } = req.params;

    const recipeExists = await redisClient.hExists(recipesKey, id);

    if (!recipeExists) {
      return res.status(404).json({
        message: 'Рецепт не найден'
      });
    }

    await redisClient.sAdd(favoritesKey, id);

    res.json({ message: 'Рецепт добавлен в избранное' });
  } catch (error) {
    console.error('Ошибка добавления в избранное:', error);
    res.status(500).json({
      message: 'Не удалось добавить рецепт в избранное'
    });
  }
});

// Удаление рецепта из избранного
app.delete('/api/favorites/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const favoritesKey = `user:${userId}:favorites`;
    const { id } = req.params;

    await redisClient.sRem(favoritesKey, id);

    res.json({ message: 'Рецепт удалён из избранного' });
  } catch (error) {
    console.error('Ошибка удаления из избранного:', error);
    res.status(500).json({
      message: 'Не удалось удалить рецепт из избранного'
    });
  }
});


// Получение плана питания текущего пользователя
app.get('/api/meal-plan', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const mealPlanKey = `user:${userId}:mealplan:current`;

    const mealPlan = await redisClient.get(mealPlanKey);

    res.json(mealPlan ? JSON.parse(mealPlan) : {});
  } catch (error) {
    console.error('Ошибка получения плана питания:', error);
    res.status(500).json({
      message: 'Не удалось получить план питания'
    });
  }
});

// Сохранение плана питания текущего пользователя
app.put('/api/meal-plan', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const mealPlanKey = `user:${userId}:mealplan:current`;
    const mealPlan = req.body;

    if (!mealPlan || typeof mealPlan !== 'object' || Array.isArray(mealPlan)) {
      return res.status(400).json({
        message: 'Некорректный план питания'
      });
    }

    await redisClient.set(mealPlanKey, JSON.stringify(mealPlan));

    res.json({
      message: 'План питания успешно сохранён'
    });
  } catch (error) {
    console.error('Ошибка сохранения плана питания:', error);
    res.status(500).json({
      message: 'Не удалось сохранить план питания'
    });
  }
});


 // Получение списка покупок текущего пользователя
app.get('/api/shopping-list', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const shoppingKey = `user:${userId}:shopping-list:current`;

    const shoppingList = await redisClient.get(shoppingKey);

    res.json(shoppingList ? JSON.parse(shoppingList) : []);
  } catch (error) {
    console.error('Ошибка получения списка покупок:', error);
    res.status(500).json({
      message: 'Не удалось получить список покупок'
    });
  }
});

// Сохранение списка покупок
app.put('/api/shopping-list', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const shoppingKey = `user:${userId}:shopping-list:current`;
    const shoppingList = req.body;

    if (!Array.isArray(shoppingList)) {
      return res.status(400).json({
        message: 'Некорректный список покупок'
      });
    }

    await redisClient.set(shoppingKey, JSON.stringify(shoppingList));

    res.json({
      message: 'Список покупок успешно сохранён'
    });
  } catch (error) {
    console.error('Ошибка сохранения списка покупок:', error);
    res.status(500).json({
      message: 'Не удалось сохранить список покупок'
    });
  }
});


// Запуск сервера
async function startServer() {
  try {
    await redisClient.connect();

    console.log('Подключение к Redis успешно!');

    app.listen(PORT, () => {
      console.log(`Сервер запущен: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Не удалось запустить сервер:', error);
    process.exit(1);
  }
}

startServer();
