<template>
  <div class="app-wrapper">
    <header v-if="authStore.isAuthenticated" class="navbar">
      <div class="logo">Журнал.ру</div>
      <div class="user-info">
        <span class="role-badge">{{ authStore.userRole }}</span>
        <span class="user-name">{{ authStore.userName }}</span>
        <button @click="handleLogout" class="logout-btn">Выйти</button>
      </div>
    </header>

    <main class="main-content" :class="{ 'with-navbar': authStore.isAuthenticated }">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const router = useRouter();

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};
</script>

<style>
body {
  margin: 0;
  background-color: #f3f4f6;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.app-wrapper {
  min-height: 100vh;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.navbar {
  background-color: #1e293b;
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #60a5fa;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.role-badge {
  background-color: #3b82f6;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: bold;
}

.user-name {
  font-weight: 500;
}

.logout-btn {
  background-color: transparent;
  color: #f87171;
  border: 1px solid #f87171;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.logout-btn:hover {
  background-color: #f87171;
  color: white;
}

.main-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.main-content.with-navbar {
  padding: 2rem;
  display: block;
  overflow-y: auto;
}
</style>