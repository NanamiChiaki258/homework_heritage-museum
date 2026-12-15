/**
 * 接口限流中间件（固定窗口计数法 Fixed Window Counter）
 *
 * 为什么自己写而不引入 express-rate-limit：
 *   1) 少一个生产依赖，降低部署与版本冲突的风险；
 *   2) 算法与状态全部在本文件内可见，答辩时可逐行解释「窗口 / 计数 / 过期 / 清理」四要素。
 *
 * 存储：进程内 Map（单机演示足够）。
 *   key   = 作用域 + 客户端 IP
 *   value = { count, resetAt }
 * 多实例部署时应把 Map 换成 Redis（INCR + EXPIRE），createLimiter 的调用方式不用改。
 */
const { CODES, fail } = require('../utils/response');

/** 所有限流桶共享一张表，靠作用域前缀隔离 */
const buckets = new Map();

/** 取客户端 IP：优先代理头，其次 socket 地址 */
function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

/**
 * 创建一个限流中间件
 * @param {object} opts
 * @param {number} opts.windowMs 窗口长度（毫秒）
 * @param {number} opts.max      窗口内允许的最大请求数
 * @param {string} opts.scope    作用域名，用于隔离不同限流策略的计数
 * @param {string} opts.message  超限提示语
 */
function createLimiter({ windowMs = 60 * 1000, max = 120, scope = 'default', message } = {}) {
  return function rateLimit(req, res, next) {
    const key = scope + '|' + clientIp(req);
    const now = Date.now();

    let bucket = buckets.get(key);
    // 窗口过期或首次访问 → 重建窗口
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    // 无论是否超限都回写标准限流头，便于前端与压测工具感知配额
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(retryAfter));
      return fail(
        res,
        CODES.RATE_LIMIT,
        message || `请求过于频繁，请 ${retryAfter} 秒后再试`,
        429
      );
    }

    return next();
  };
}

/**
 * 定时清理过期窗口，防止 Map 因大量不同 IP 无限增长。
 * unref() 保证这个定时器不会阻止进程退出（否则 Node 会挂住不结束）。
 */
const sweeper = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) buckets.delete(key);
  }
}, 60 * 1000);
if (typeof sweeper.unref === 'function') sweeper.unref();

/** 对外暴露的两个策略 */
// 通用业务接口：120 次 / 分钟 / IP
const apiLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 120,
  scope: 'api',
  message: '请求过于频繁，请稍后再试'
});

// 登录接口：10 次 / 5 分钟 / IP（防暴力破解，比通用接口严格得多）
const loginLimiter = createLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  scope: 'login',
  message: '登录尝试过于频繁，请 5 分钟后再试'
});

/** 供测试脚本查看当前桶状态（不对外暴露为接口） */
function _stats() {
  return { keys: buckets.size, buckets: [...buckets.entries()] };
}

module.exports = { createLimiter, apiLimiter, loginLimiter, _stats };
