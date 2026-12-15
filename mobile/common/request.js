/**
 * 移动端请求封装（uni.request → Promise）
 * 与 PC 端共用同一套后端接口与响应体约定 { code, message, data }
 */
import { BASE_URL } from './config';

const TOKEN_KEY = 'hm_token';
const USER_KEY = 'hm_user';

export function getToken() {
  return uni.getStorageSync(TOKEN_KEY) || '';
}

export function setAuth(token, user) {
  uni.setStorageSync(TOKEN_KEY, token);
  uni.setStorageSync(USER_KEY, user || null);
}

export function getUser() {
  return uni.getStorageSync(USER_KEY) || null;
}

export function clearAuth() {
  uni.removeStorageSync(TOKEN_KEY);
  uni.removeStorageSync(USER_KEY);
}

export function request({ url, method = 'GET', data = {}, auth = false, silent = false }) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) header.Authorization = `Bearer ${token}`;

    uni.request({
      url: BASE_URL + url,
      method,
      data,
      header,
      timeout: 10000,
      success: (res) => {
        const body = res.data || {};
        if (body.code === 0) {
          resolve(body.data);
          return;
        }
        if (body.code === 1002) {
          clearAuth();
          if (auth) uni.showToast({ title: '请先登录', icon: 'none' });
        } else if (!silent) {
          uni.showToast({ title: body.message || '请求失败', icon: 'none' });
        }
        reject(new Error(body.message || '请求失败'));
      },
      fail: (err) => {
        // 最常见的现场故障：手机与电脑不在同一网段 / 后端未启动
        if (!silent) uni.showToast({ title: '网络异常，请检查后端地址', icon: 'none' });
        reject(err);
      }
    });
  });
}

export const api = {
  list: (params) => request({ url: '/api/items', data: params, silent: true }),
  detail: (id) => request({ url: `/api/items/${id}` }),
  categories: () => request({ url: '/api/categories', data: { enabled: '1' }, silent: true }),
  login: (payload) => request({ url: '/api/auth/login', method: 'POST', data: payload }),
  toggleFavorite: (itemId) => request({ url: '/api/favorites/toggle', method: 'POST', data: { itemId }, auth: true }),
  myFavorites: () => request({ url: '/api/favorites/mine', auth: true })
};
