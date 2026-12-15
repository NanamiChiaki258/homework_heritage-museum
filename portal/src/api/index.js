import axios from 'axios';
import { ElMessage } from 'element-plus';
import { createHttp } from '@shared/http.js';
import { createApi } from '@shared/endpoints.js';

/**
 * 门户请求实例：与 PC 管理端共用 shared/http.js 与 shared/endpoints.js，
 * 差别只在 UI 行为：令牌失效时不跳登录页，而是弹登录框（门户允许匿名浏览）。
 */
export const request = createHttp(axios, {
  onError: (msg) => ElMessage.error(msg),
  onUnauthorized: () => {
    // 交由 session 层处理：清空本地状态并提示，页面自行决定是否弹登录
    sessionStorage.setItem('hm_need_login', '1');
    window.dispatchEvent(new CustomEvent('hm:need-login'));
  }
});

export const { authApi, categoryApi, itemApi, favoriteApi } = createApi(request);

export default request;
