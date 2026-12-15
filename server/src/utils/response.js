/**
 * 统一响应体：{ code, message, data }
 * code 约定：
 *   0     成功
 *   1001  参数校验失败
 *   1002  未登录 / token 失效
 *   1003  权限不足
 *   1004  资源不存在
 *   1005  账号或密码错误
 *   1006  文件类型或大小不合规
 *   1007  请求过于频繁（限流，HTTP 429）
 *   5000  服务器内部错误（对外不暴露堆栈）
 */
const CODES = {
  OK: 0,
  PARAM: 1001,
  UNAUTHORIZED: 1002,
  FORBIDDEN: 1003,
  NOT_FOUND: 1004,
  BAD_CREDENTIALS: 1005,
  BAD_FILE: 1006,
  RATE_LIMIT: 1007,
  SERVER: 5000
};

function ok(res, data = null, message = 'ok') {
  return res.json({ code: CODES.OK, message, data });
}

function fail(res, code, message, httpStatus = 200) {
  return res.status(httpStatus).json({ code, message, data: null });
}

/** 业务异常：在 service 层 throw，由全局错误中间件翻译成响应 */
class BizError extends Error {
  constructor(code, message, httpStatus = 200) {
    super(message);
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

module.exports = { CODES, ok, fail, BizError };
