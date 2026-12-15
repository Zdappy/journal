<template>
  <div class="login-container">
    <div class="login-card">
      <h1>Журнал.ру</h1>
      <h2>Вход в систему</h2>

      <!-- Блок для вывода ошибок от сервера -->
      <div v-if="errorMessage" class="error-alert">
        {{ errorMessage }}
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label>Логин</label>
          <input 
            v-model="form.username" 
            type="text" 
            placeholder="Введите логин"
            @blur="validateUsername"
          />
          <span v-if="errors.username" class="error-text">{{ errors.username }}</span>
        </div>

        <div class="form-group">
          <label>Пароль</label>
          <input 
            v-model="form.password" 
            type="password" 
            placeholder="Введите пароль"
            @blur="validatePassword"
          />
          <span v-if="errors.password" class="error-text">{{ errors.password }}</span>
        </div>

        <button type="submit" :disabled="isLoading" class="submit-btn">
          {{ isLoading ? 'Загрузка...' : 'Войти' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const form = reactive({
  username: '',
  password: ''
});

const errors = reactive({
  username: '',
  password: ''
});

const errorMessage = ref('');
const isLoading = ref(false);

// --- Валидация ---
const validateUsername = () => {
  if (!form.username) {
    errors.username = 'Логин обязателен для заполнения';
  } else if (form.username.length < 3) {
    errors.username = 'Логин должен содержать минимум 3 символа';
  } else {
    errors.username = '';
  }
};

const validatePassword = () => {
  if (!form.password) {
    errors.password = 'Пароль обязателен для заполнения';
  } else if (form.password.length < 6) {
    errors.password = 'Пароль должен содержать минимум 6 символов';
  } else {
    errors.password = '';
  }
};

// --- Отправка формы ---
const handleLogin = async () => {
  errorMessage.value = '';
  validateUsername();
  validatePassword();

  // Если есть ошибки, не отправляем запрос
  if (errors.username || errors.password) return;

  isLoading.value = true;
  try {
    await authStore.login({
      username: form.username,
      password: form.password
    });

    // После успешного входа редиректим в зависимости от роли
    if (authStore.userRole === 'Учитель') {
      router.push('/teacher');
    } else if (authStore.userRole === 'Ученик') {
      router.push('/student');
    } else if (authStore.userRole === 'Родитель') {
      router.push('/parent');
    } else {
      router.push('/'); // fallback
    }
  } catch (error: any) {
    // Обработка ошибки от сервера
    if (error.response?.status === 401) {
      errorMessage.value = 'Неверный логин или пароль';
    } else {
      errorMessage.value = 'Ошибка сервера. Попробуйте позже.';
    }
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f3f4f6;
  font-family: Arial, sans-serif;
}

.login-card {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

h1 {
  text-align: center;
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

h2 {
  text-align: center;
  color: #6b7280;
  font-size: 1.2rem;
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
}

label {
  margin-bottom: 0.5rem;
  font-weight: bold;
  color: #374151;
}

input {
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 1rem;
}

input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.error-text {
  color: #ef4444;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.error-alert {
  background-color: #fee2e2;
  color: #b91c1c;
  padding: 0.75rem;
  border-radius: 4px;
  margin-bottom: 1.5rem;
  text-align: center;
  font-size: 0.9rem;
}

.submit-btn {
  width: 100%;
  padding: 0.75rem;
  background-color: #3b82f6;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background-color: #2563eb;
}

.submit-btn:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
}
</style>