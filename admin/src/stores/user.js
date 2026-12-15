import { defineStore } from 'pinia';
import { authApi } from '../api';

/** 登录态：token + 用户信息，持久化到 localStorage */
export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('hm_token') || '',
    user: JSON.parse(localStorage.getItem('hm_user') || 'null')
  }),
  getters: {
    isLogin: (s) => !!s.token,
    isAdmin: (s) => !!s.user && s.user.role === 'admin'
  },
  actions: {
    async login(payload) {
      const data = await authApi.login(payload);
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('hm_token', data.token);
      localStorage.setItem('hm_user', JSON.stringify(data.user));
      return data;
    },
    logout() {
      this.token = '';
      this.user = null;
      localStorage.removeItem('hm_token');
      localStorage.removeItem('hm_user');
    }
  }
});
