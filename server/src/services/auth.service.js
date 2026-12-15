/**
 * 认证服务：登录、当前用户信息
 * 安全要点：
 *  - 密码只存 bcrypt 哈希，比对用 bcrypt.compare
 *  - 账号不存在与密码错误返回同一句提示，避免枚举用户名
 *  - 响应体不返回 password_hash（敏感字段脱敏）
 */
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { BizError, CODES } = require('../utils/response');
const { sign } = require('../middleware/auth');
const { requireStr } = require('../utils/validate');

/** 对外输出的用户视图，剔除敏感字段 */
function toPublicUser(row) {
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    role: row.role,
    createdAt: row.created_at
  };
}

function login({ username, password }) {
  const name = requireStr(username, '用户名', 50);
  const pwd = requireStr(password, '密码', 64);

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(name);
  // 统一提示：不区分「用户不存在」与「密码错误」
  if (!row || !bcrypt.compareSync(pwd, row.password_hash)) {
    throw new BizError(CODES.BAD_CREDENTIALS, '用户名或密码错误');
  }
  if (row.status !== 1) throw new BizError(CODES.FORBIDDEN, '账号已被禁用，请联系管理员');

  return { token: sign(row), user: toPublicUser(row) };
}

function getProfile(uid) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
  if (!row) throw new BizError(CODES.NOT_FOUND, '用户不存在');
  return toPublicUser(row);
}

module.exports = { login, getProfile, toPublicUser };
