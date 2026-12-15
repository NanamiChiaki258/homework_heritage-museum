/**
 * 统一请求封装（PC 管理端 / PC 门户 共用）
 * ------------------------------------------------------------
 * 依赖注入：axios 由调用方传入，shared/ 本身不安装依赖，
 * 这样同一份文件既能被 admin 使用，也能被 portal 使用。
 *
 * 只做四件事，不引入任何 UI 库：
 *   1. 自动携带 Bearer token
 *   2. 解包统一响应体 { code, message, data }
 *   3. 业务码非 0 抛错，页面只写成功分支
 *   4. code 1002（未登录/令牌失效）清本地登录态并回调
 *
 * 错误提示、跳转等 UI 行为通过 onError / onUnauthorized 注入，
 * 管理端用 ElMessage + hash 跳转，门户用 ElMessage + 弹登录框。
 */
export const TOKEN_KEY = 'hm_token';
export const USER_KEY = 'hm_user';

export function createHttp(
  axios,
  {
    baseURL = '/api',
    timeout = 10000,
    tokenKey = TOKEN_KEY,
    userKey = USER_KEY,
    onError,
    onUnauthorized
  } = {}
) {
  const http = axios.create({ baseURL, timeout });

  http.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  http.interceptors.response.use(
    (res) => {
      const body = res.data || {};
      if (body.code === 0) return body.data;

      if (body.code === 1002) {
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(userKey);
        if (onUnauthorized) onUnauthorized();
      }
      const msg = body.message || '请求失败';
      if (onError) onError(msg, body.code);
      return Promise.reject(new Error(msg));
    },
    (err) => {
      const msg =
        (err.response && err.response.data && err.response.data.message) ||
        '网络异常，请确认后端服务已启动';
      if (onError) onError(msg, err.response && err.response.status);
      return Promise.reject(err);
    }
  );

  return http;
}

export default createHttp;
