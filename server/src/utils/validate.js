/**
 * 参数校验小工具（不引三方库，保持依赖最小）
 * 所有接口的入参都必须过一遍，避免脏参数直达 SQL / 越界分页
 */
const { BizError, CODES } = require('./response');

const PAGE_MAX = 100;      // 分页上限（自测项「分页参数有上限」）
const PAGE_DEFAULT = 10;

function toInt(v, def = 0) {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
}

/** 分页参数归一化：page >= 1，pageSize ∈ [1, PAGE_MAX] */
function pageParams(q) {
  let page = toInt(q.page, 1);
  let pageSize = toInt(q.pageSize, PAGE_DEFAULT);
  if (page < 1) page = 1;
  if (pageSize < 1) pageSize = PAGE_DEFAULT;
  if (pageSize > PAGE_MAX) pageSize = PAGE_MAX;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** 必填字符串校验 + 长度上限 */
function requireStr(v, field, max = 255) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) throw new BizError(CODES.PARAM, `${field} 不能为空`);
  if (s.length > max) throw new BizError(CODES.PARAM, `${field} 长度不能超过 ${max} 个字符`);
  return s;
}

/** 可选字符串：缺失时用默认值，超长截断并报错 */
function optionalStr(v, field, max = 255, def = '') {
  if (v === undefined || v === null) return def;
  const s = String(v).trim();
  if (s.length > max) throw new BizError(CODES.PARAM, `${field} 长度不能超过 ${max} 个字符`);
  return s;
}

/** 枚举校验 */
function oneOf(v, allowed, field, def) {
  if (v === undefined || v === null || v === '') return def;
  const n = toInt(v, NaN);
  if (!allowed.includes(n)) throw new BizError(CODES.PARAM, `${field} 取值只能是 ${allowed.join(' / ')}`);
  return n;
}

/** 字符串枚举校验（sort 这类词值参数，不做数字转换） */
function oneOfStr(v, allowed, field, def) {
  if (v === undefined || v === null || v === '') return def;
  const s = String(v).trim();
  if (!allowed.includes(s)) throw new BizError(CODES.PARAM, `${field} 取值只能是 ${allowed.join(' / ')}`);
  return s;
}

module.exports = { PAGE_MAX, toInt, pageParams, requireStr, optionalStr, oneOf, oneOfStr };
