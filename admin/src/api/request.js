import axios from 'axios';
import { ElMessage } from 'element-plus';
import { createHttp } from '@shared/http.js';

/**
 * 管理端请求实例：复用 shared/http.js 的拦截逻辑，只注入本端的 UI 行为。
 * - 错误提示走 Element Plus 的 ElMessage
 * - 令牌失效（1002）回登录页
 */
const request = createHttp(axios, {
  onError: (msg) => ElMessage.error(msg),
  onUnauthorized: () => {
    if (!location.hash.includes('/login')) location.hash = '#/login';
  }
});

export default request;
