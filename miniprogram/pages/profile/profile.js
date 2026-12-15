/**
 * 我的（tabBar）
 * ------------------------------------------------------------
 * 三块内容：
 *   1. 账号卡：登录态来自本地 storage，与 PC 端同一套账号（admin / visitor）；
 *   2. 概览：收藏数（账号级）+ 收录项目数 + 门类数，数字都来自真实接口；
 *   3. 工具：数据源重探、清本机收藏、关于。离线时收藏数取本机 storage。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');
const session = require('../../utils/session');

const APP_VERSION = '1.0.0';

Page({
  data: {
    state: 'loading',
    errMsg: '',
    modeText: '检测中',
    modeCls: 'badge',
    probing: false,

    loggedIn: false,
    user: null,

    favCount: 0,
    itemCount: 0,
    catCount: 0,

    version: APP_VERSION
  },

  onShow() {
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  syncMode() {
    const badge = view.modeBadge(api.getMode());
    this.setData({ modeText: badge.text, modeCls: badge.cls });
  },

  load() {
    const that = this;

    return api
      .probe()
      .then(function () {
        that.syncMode();
        const user = session.profile();
        that.setData({ loggedIn: !!user, user: user });

        return Promise.all([
          // 在线未登录时不请求收藏（服务端必回 1002）；离线模式收藏在本机
          api.isRemote() && !user ? Promise.resolve([]) : api.listFavorites().catch(function () {
            return [];
          }),
          api.listItems({ page: 1, pageSize: 1 }).catch(function () {
            return null;
          }),
          api.getCategories().catch(function () {
            return [];
          })
        ]);
      })
      .then(function (res) {
        const favs = res[0] || [];
        const page = res[1];
        const cats = res[2] || [];
        that.setData({
          state: 'ready',
          favCount: favs.length,
          itemCount: page ? page.total || 0 : 0,
          catCount: cats.length
        });
      })
      .catch(function (err) {
        that.setData({
          state: 'error',
          errMsg: (err && err.message) || '加载失败'
        });
      });
  },

  /** 重新探测数据源：后端起来或断网恢复后，不用重启小程序 */
  onReprobe() {
    const that = this;
    if (this.data.probing) return;
    this.setData({ probing: true });

    api
      .resetAndProbe()
      .then(function (mode) {
        that.syncMode();
        wx.showToast({ title: mode === 'remote' ? '已连接后端' : '仍不可达，保持离线示例', icon: 'none' });
        return that.load();
      })
      .then(function () {
        that.setData({ probing: false });
      })
      .catch(function () {
        that.setData({ probing: false });
      });
  },

  onGoLogin() {
    wx.navigateTo({ url: '/pages/login/login?from=profile' });
  },

  onGoFavorites() {
    wx.switchTab({ url: '/pages/favorites/favorites' });
  },

  onGoItems() {
    wx.switchTab({ url: '/pages/items/items' });
  },

  /** 清空本机收藏：只影响离线示例模式下的 storage，不碰服务器 */
  onClearLocal() {
    const that = this;
    wx.showModal({
      title: '清空本机收藏',
      content: '仅清除离线示例模式下存在本机的收藏，不影响服务器上的账号收藏。',
      confirmColor: '#9a4a3c',
      success(res) {
        if (!res.confirm) return;
        api.localStore.clearLocal();
        wx.showToast({ title: '已清空本机收藏', icon: 'none' });
        that.load();
      }
    });
  },

  onAbout() {
    wx.showModal({
      title: '关于《非遗·迹》',
      content:
        '数字展馆 · 随身端 v' +
        APP_VERSION +
        '\n与 PC 管理端、PC 门户共用 Express + SQLite 接口与账号体系。\n接口契约来自 shared/endpoints.js，小程序侧由 tools/sync-contract.mjs 镜像。\n素材全部由 AIGC 生成，台账见 server/docs/prompts.md。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  onLogout() {
    const that = this;
    wx.showModal({
      title: '退出登录',
      content: '退出后收藏、个人标识将从本机清除，下次需重新登录。',
      confirmColor: '#9a4a3c',
      success(res) {
        if (!res.confirm) return;
        api.logout();
        that.setData({ loggedIn: false, user: null, favCount: 0 });
        wx.showToast({ title: '已退出登录', icon: 'none' });
        that.load();
      }
    });
  }
});
