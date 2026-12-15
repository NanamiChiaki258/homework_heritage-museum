/**
 * 本地存储键名
 * ------------------------------------------------------------
 * hm_token / hm_user 与 PC 管理端、门户的 localStorage 键名一致，
 * 便于文档统一口径（但小程序存储区与浏览器互不相通，账号不会自动同步）。
 */

module.exports = {
  TOKEN: 'hm_token',
  USER: 'hm_user',
  // 离线示例模式下的收藏（仅本机，不写服务器）
  LOCAL_FAV: 'mp_local_fav',
  // 最近一次数据源模式，用于下次启动先按上次结果渲染
  MODE: 'mp_mode'
};
