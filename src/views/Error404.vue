<template>
  <div class="error-page">
    <h1 class="error-code">404</h1>
    <h2>Страница не найдена</h2>
    <p>Возможно, она была удалена или вы ввели неверный адрес.</p>
    <button @click="goHome">Вернуться на главную</button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

defineOptions({ name: 'ErrorPage404' });

const router = useRouter();
const authStore = useAuthStore();

const goHome = () => {
  if (authStore.isAuthenticated && authStore.userRole) {
    if (authStore.userRole === 'Учитель') router.push('/teacher');
    else if (authStore.userRole === 'Ученик') router.push('/student');
    else if (authStore.userRole === 'Родитель') router.push('/parent');
  } else {
    router.push('/login');
  }
};
</script>

<style scoped>
.error-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 80vh;
  text-align: center;
  font-family: Arial, sans-serif;
}

.error-code {
  font-size: 8rem;
  margin: 0;
  color: #3b82f6;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
}

h2 {
  font-size: 2rem;
  color: #1e293b;
  margin-bottom: 1rem;
}

p {
  color: #64748b;
  margin-bottom: 2rem;
}

button {
  padding: 0.75rem 1.5rem;
  background-color: #3b82f6;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
}

button:hover {
  background-color: #2563eb;
}
</style>