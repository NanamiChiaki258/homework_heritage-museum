import request from './request';
import { createApi } from '@shared/endpoints.js';

/**
 * 接口清单：定义已抽到 shared/endpoints.js，PC 管理端与 PC 门户共用同一份契约。
 * 这里只做实例绑定，导出名保持不变，页面代码无需改动。
 */
export const { authApi, categoryApi, itemApi, favoriteApi, statsApi, uploadApi } = createApi(request);
