import { computed, reactive } from 'vue';
import { authApi, favoriteApi } from '@/api';

/**
 * 会话与收藏状态（门户唯一的全局状态）
 * - token / user 持久化到 localStorage，与管理端共用同一个键名，
 *   所以同一浏览器登录后台后，门户直接是登录态（反之亦然）
 * - favorites 只缓存「当前用户收藏的项目 id」，用于详情页按钮与收藏页
 * - loginOpen 控制全局登录弹窗（门户允许匿名浏览，登录只在写操作时要求）
 */

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('hm_user') || 'null');
  } catch {
    return null;
  }
}

const state = reactive({
  token: localStorage.getItem('hm_token') || '',
  user: readUser(),
  favorites: new Set(),
  favLoading: false,
  loginOpen: false,
  loginReason: ''
});

export const session = state;

export const isLoggedIn = computed(() => Boolean(state.token));

export const displayName = computed(() => {
  if (!state.user) return '';
  return state.user.nickname || state.user.username || '已登录';
});

export const roleLabel = computed(() =>
  state.user && state.user.role === 'admin' ? '管理员' : '浏览用户'
);

export function openLogin(reason = '') {
  state.loginReason = reason;
  state.loginOpen = true;
}

export function closeLogin() {
  state.loginOpen = false;
}

export async function login(payload) {
  const data = await authApi.login(payload);
  state.token = data.token;
  state.user = data.user;
  localStorage.setItem('hm_token', data.token);
  localStorage.setItem('hm_user', JSON.stringify(data.user || null));
  state.loginOpen = false;
  await loadFavorites(true);
  return data.user;
}

export function logout() {
  state.token = '';
  state.user = null;
  state.favorites = new Set();
  localStorage.removeItem('hm_token');
  localStorage.removeItem('hm_user');
}

/** 拉取「我的收藏」并转成 id 集合；未登录直接返回 */
export async function loadFavorites(force = false) {
  if (!state.token) {
    state.favorites = new Set();
    return;
  }
  if (state.favLoading) return;
  if (!force && state.favorites.size) return;
  state.favLoading = true;
  try {
    const rows = await favoriteApi.mine();
    state.favorites = new Set((rows || []).map((r) => Number(r.item_id)));
  } finally {
    state.favLoading = false;
  }
}

export function isFavorited(itemId) {
  return state.favorites.has(Number(itemId));
}

/** 收藏切换：以服务端返回为准，避免前端计数与明细不一致 */
export async function toggleFavorite(itemId) {
  if (!state.token) {
    openLogin('登录后可收藏项目');
    return null;
  }
  const res = await favoriteApi.toggle(itemId);
  const id = Number(itemId);
  if (res.favorited) state.favorites.add(id);
  else state.favorites.delete(id);
  return res;
}

// 令牌失效时由请求层广播，这里统一收起登录态并提示
window.addEventListener('hm:need-login', () => {
  state.token = '';
  state.user = null;
  state.favorites = new Set();
  openLogin('登录状态已失效，请重新登录');
});
