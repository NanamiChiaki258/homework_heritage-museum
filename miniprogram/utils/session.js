/**
 * 登录态（token + 用户信息）
 * ------------------------------------------------------------
 * 存储键与 PC 端一致（hm_token / hm_user），令牌同样是 JWT、8 小时有效。
 * 小程序不保存密码，退出即清空；令牌失效（1002）由 request 层统一清理。
 */

const KEYS = require('./keys');

function token() {
  return wx.getStorageSync(KEYS.TOKEN) || '';
}

function user() {
  const u = wx.getStorageSync(KEYS.USER);
  return u && typeof u === 'object' ? u : null;
}

function save(payload) {
  const data = payload || {};
  if (data.token) wx.setStorageSync(KEYS.TOKEN, data.token);
  if (data.user) wx.setStorageSync(KEYS.USER, data.user);
}

function clear() {
  wx.removeStorageSync(KEYS.TOKEN);
  wx.removeStorageSync(KEYS.USER);
}

function isLoggedIn() {
  return !!token();
}

/** 展示用：昵称、角色、姓首字 */
function profile() {
  const u = user();
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname || u.username,
    role: u.role === 'admin' ? '管理员' : '访客',
    initial: require('./format').initial(u.nickname || u.username)
  };
}

module.exports = {
  token: token,
  user: user,
  save: save,
  clear: clear,
  isLoggedIn: isLoggedIn,
  profile: profile
};
