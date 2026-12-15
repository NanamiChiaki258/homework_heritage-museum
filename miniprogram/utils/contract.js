/**
 * 接口契约（小程序镜像）—— 生成文件，请勿手改
 * ------------------------------------------------------------
 * 来源：shared/endpoints.js（PC 管理端 / PC 门户 / 小程序 共用同一份定义）
 * 生成：node tools/sync-contract.mjs
 * 校验：node tools/sync-contract.mjs --check
 *
 * 与源文件仅两处差异：模块语法由 ESM 换成 CommonJS。
 * 端能力不同，使用范围也不同：小程序只用 auth / category / item / favorite，
 * 不调用 stats（管理端看板）与 upload（写操作留在管理端）。
 */

/**
 * 接口契约（PC 管理端 / PC 门户 / 移动端 共用同一套后端）
 * ------------------------------------------------------------
 * 与《需求与设计说明书》第 5 节接口清单一一对应：
 *   16 个业务接口 + 1 个健康检查，统一响应体 { code, message, data }。
 * 本文件只描述「方法与参数」，不关心 UI，也不创建实例；
 * 传入任意满足 axios 实例接口的 request 即可（createHttp 的产物）。
 */

function createApi(request) {
  /** 鉴权：登录、当前用户信息 */
  const authApi = {
    login: (data) => request.post('/auth/login', data),
    profile: () => request.get('/auth/profile')
  };

  /** 门类：enabled 为 true 时只取启用的门类（门户用这个） */
  const categoryApi = {
    list: (onlyEnabled = false) =>
      request.get('/categories', { params: { enabled: onlyEnabled ? '1' : '0' } }),
    create: (data) => request.post('/categories', data),
    update: (id, data) => request.put(`/categories/${id}`, data),
    remove: (id) => request.delete(`/categories/${id}`)
  };

  /**
   * 非遗项目
   * list 支持：page / pageSize / keyword / categoryId / status / sort
   *   - 门户固定传 status=1（仅已发布），管理端不传（看全部）
   *   - sort=latest（默认，按更新时间）/ hot（按浏览量）
   */
  const itemApi = {
    list: (params) => request.get('/items', { params }),
    detail: (id) => request.get(`/items/${id}`),
    create: (data) => request.post('/items', data),
    update: (id, data) => request.put(`/items/${id}`, data),
    changeStatus: (id, status) => request.patch(`/items/${id}/status`, { status }),
    remove: (id) => request.delete(`/items/${id}`)
  };

  /** 收藏：幂等切换 + 我的收藏（两端共用同一份收藏明细） */
  const favoriteApi = {
    toggle: (itemId) => request.post('/favorites/toggle', { itemId }),
    mine: () => request.get('/favorites/mine')
  };

  /** 统计看板（管理员） */
  const statsApi = {
    overview: () => request.get('/stats/overview')
  };

  /** 图片上传：字段名固定 file，服务端做类型与体积白名单 */
  const uploadApi = {
    image: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      return request.post('/upload/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    }
  };

  return { authApi, categoryApi, itemApi, favoriteApi, statsApi, uploadApi };
}

module.exports = { createApi };
