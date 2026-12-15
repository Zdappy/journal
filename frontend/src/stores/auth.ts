import { defineStore } from 'pinia';
import api from '@/api/axios';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: null as any,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    userRole: (state: any) => state.user ? state.user.role : null,
    userName: (state: any) => state.user ? `${state.user.lastname} ${state.user.firstname}` : '',
  },
  actions: {
    async login(credentials: any) {
      const response = await api.post('/auth/login', credentials);
      this.token = response.data.access_token;
      localStorage.setItem('token', this.token);
      await this.fetchProfile();
    },
    async fetchProfile() {
      try {
        const response = await api.get('/auth/profile');
        this.user = response.data;
      } catch {
        this.logout();
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      localStorage.removeItem('token');
    }
  },
});