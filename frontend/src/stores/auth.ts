import { defineStore } from 'pinia';
import api from '@/api/axios';
import type { User } from '@/types/api';

interface LoginCredentials {
  username: string;
  password: string;
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: null as User | null,
  }),
  getters: {
    isAuthenticated: (state): boolean => !!state.token,
    userRole: (state): string | null => (state.user ? state.user.role : null),
    userName: (state): string =>
      state.user ? `${state.user.lastname} ${state.user.firstname}` : '',
  },
  actions: {
    async login(credentials: LoginCredentials) {
      const response = await api.post<{ access_token: string }>('/auth/login', credentials);
      this.token = response.data.access_token;
      localStorage.setItem('token', this.token);
      await this.fetchProfile();
    },
    async fetchProfile() {
      try {
        const response = await api.get<User>('/auth/profile');
        this.user = response.data;
      } catch {
        this.logout();
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      localStorage.removeItem('token');
    },
  },
});