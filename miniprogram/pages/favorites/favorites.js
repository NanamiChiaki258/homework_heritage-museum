/**
 * 我的收藏（tabBar）
 * ------------------------------------------------------------
 * 收藏是「账号级」数据，与 PC 管理端、门户共用 favorites 表：
 *   在线：GET /api/favorites/mine，返回「收藏明细 + 项目字段」扁平行，
 *         其中 id 是明细主键、item_id 才是项目主键，api.js 已统一映射成 id；
 *   离线：读本机 storage，界面标注「离线示例」，恢复在线后以服务器为准。
 * 取消收藏走同一个幂等 toggle 接口，成功后从列表移除并置 favDirty。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');
const session = require('../../utils/session');

const app = getApp();

Page({
  data: {
    state: 'loading',
    errMsg: '',
    modeText: '检测中',
    modeCls: 'badge',
    loggedIn: false,
    list: [],
    count: 0,
    offlineWrite: false
  },

  onShow() {
    // 切回本页即刷新：详情页可能刚收藏/取消过
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  syncMode() {
    const badge = view.modeBadge(api.getMode());
    this.setData({
      modeText: badge.text,
      modeCls: badge.cls,
      offlineWrite: api.getMode() === 'local'
    });
  },

  load() {
    const that = this;
    this.setData({ state: 'loading', errMsg: '' });

    return api
      .probe()
      .then(function () {
        that.syncMode();
        const loggedIn = session.isLoggedIn();
        that.setData({ loggedIn: loggedIn });

        // 在线未登录：不发请求，直接给登录引导（服务端会回 1002，没必要试）
        if (api.isRemote() && !loggedIn) {
          that.setData({ state: 'empty', list: [], count: 0 });
          return null;
        }
        return api.listFavorites();
      })
      .then(function (rows) {
        if (rows === null) return; // 上面已置空态
        const cards = view.toCards(rows || []);
        that.setData({
          state: cards.length ? 'ready' : 'empty',
          list: cards,
          count: cards.length
        });
      })
      .catch(function (err) {
        that.setData({
          state: 'error',
          errMsg: (err && err.message) || '加载失败'
        });
      });
  },

  /** 取消收藏：二次确认，避免误触把收藏清掉 */
  onCancel(e) {
    const id = Number(e.detail.id);
    const that = this;
    const row = this.data.list.filter(function (it) {
      return Number(it.id) === id;
    })[0];
    if (!row) return;

    wx.showModal({
      title: '取消收藏',
      content: '确定不再收藏《' + row.title + '》？',
      confirmText: '取消收藏',
      confirmColor: '#9a4a3c',
      success(res) {
        if (!res.confirm) return;
        that.remove(id);
      }
    });
  },

  remove(id) {
    const that = this;
    wx.showLoading({ title: '处理中', mask: true });

    api
      .toggleFavorite(id)
      .then(function () {
        const list = that.data.list.filter(function (it) {
          return Number(it.id) !== id;
        });
        that.setData({
          list: list,
          count: list.length,
          state: list.length ? 'ready' : 'empty'
        });
        // 详情页/列表页下次 onShow 需要重新读收藏态
        app.globalData.favDirty = true;
        wx.hideLoading();
        wx.showToast({ title: '已取消收藏', icon: 'none' });
      })
      .catch(function (err) {
        wx.hideLoading();
        wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
      });
  },

  onOpenItem(e) {
    wx.navigateTo({ url: '/pages/item/item?id=' + e.detail.id });
  },

  onGoLogin() {
    wx.navigateTo({ url: '/pages/login/login?from=favorites' });
  },

  onBrowse() {
    wx.switchTab({ url: '/pages/items/items' });
  },

  onRetry() {
    if (api.getMode() === 'local') {
      api.resetAndProbe().then(this.load.bind(this));
      return;
    }
    this.load();
  }
});
