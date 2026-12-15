/**
 * 全局配置
 * 注意：uni-app 运行到小程序 / App 时无法使用本地代理，
 *       必须填后端真实地址；真机调试请改为局域网 IP（如 http://192.168.1.10:3000）。
 */
export const BASE_URL = 'http://localhost:3000';

/** 相对路径补全为完整地址 */
export function imageUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return BASE_URL + path;
}
