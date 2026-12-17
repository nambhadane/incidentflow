import { api } from './api.js';

export const authService = {
  async me(signal) {
    const { data } = await api.get('/auth/me', { signal });
    return data.user;
  },
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return data.user;
  },
  async register(fields) {
    const { data } = await api.post('/auth/register', fields);
    return data.user;
  },
  async logout() {
    await api.post('/auth/logout');
  },
};
