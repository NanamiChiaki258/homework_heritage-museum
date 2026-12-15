/**
 * 鉴权与错误处理中间件
 */
const jwt = require('jsonwebtoken');
const { CODES, fail, BizError } = require('../utils/response');

const SECRET = process.env.JWT_SECRET || 'heritage-museum-dev-secret-2026';
const EXPIRES_IN = '8h';

/** 签发 token */
function sign(user) {
  return jwt.sign({ uid: user.id, role: user.role }, SECRET, { expiresIn: EXPIRES_IN });
}

/** 解析 token（不强制）：用于详情页判断「是否已收藏」这类可选逻辑 */
function optionalAuth(req, _res, next) {
  const raw = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (token) {
    try {
      req.user = jwt.verify(token, SECRET);
    } catch (_e) {
      req.user = null;
    }
  }
  next();
}

/** 强制登录 */
function requireAuth(req, res, next) {
  const raw = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (!token) return fail(res, CODES.UNAUTHORIZED, '未登录或登录已过期');
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (_e) {
    return fail(res, CODES.UNAUTHORIZED, '未登录或登录已过期');
  }
}

/** 仅管理员（写操作全部挂这个，防越权） */
function requireAdmin(req, res, next) {
  if (!req.user) return fail(res, CODES.UNAUTHORIZED, '未登录或登录已过期');
  if (req.user.role !== 'admin') return fail(res, CODES.FORBIDDEN, '仅管理员可执行该操作');
  next();
}

/** 404 */
function notFound(_req, res) {
  return fail(res, CODES.NOT_FOUND, '接口不存在', 404);
}

/** 全局错误：只回业务信息，绝不回堆栈（对应自测项「错误信息不外泄」） */
function errorHandler(err, _req, res, _next) {
  if (err instanceof BizError) {
    return fail(res, err.code, err.message, err.httpStatus);
  }
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return fail(res, CODES.BAD_FILE, '图片大小不能超过 5MB');
  }
  console.error('[unhandled]', err && err.message);
  return fail(res, CODES.SERVER, '服务器开小差了，请稍后再试', 500);
}

module.exports = { sign, optionalAuth, requireAuth, requireAdmin, notFound, errorHandler, SECRET };
