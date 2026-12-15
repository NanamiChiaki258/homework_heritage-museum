/**
 * 首页（tabBar）
 * ------------------------------------------------------------
 * 一次并发取三个接口：门类、浏览最多前 3、最近更新前 3。
 * 数据源由 api.probe() 决定在线还是离线，页头徽标如实标注。
 * 跳到「项目库」时用 globalData 传参——switchTab 不支持 query。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');

const app = getApp();

Page({
  data: {
    state: 'loading',
    errMsg: '',
    modeText: '检测中',
    modeCls: 'badge',
    stats: { items: 0, cats: 0 },
    categories: [],
    hot: [],
    latest: [],
    keyword: ''
  },

  onLoad() {
    this.load();
  },

  onShow() {
    // 从详情页收藏回来，刷新收藏计数
    if (app.globalData.favDirty) {
      app.globalData.favDirty = false;
      if (this.data.state === 'ready') this.load(true);
    }
    this.syncMode();
  },

  onPullDownRefresh() {
    this.load(true).then(function () {
      wx.stopPullDownRefresh();
    });
  },

  syncMode() {
    const badge = view.modeBadge(api.getMode());
    this.setData({ modeText: badge.text, modeCls: badge.cls });
  },

  load(silent) {
    const that = this;
    if (!silent) this.setData({ state: 'loading', errMsg: '' });

    return api
      .probe()
      .then(function () {
        that.syncMode();
        return Promise.all([
          api.getCategories(),
          api.listItems({ sort: 'hot', page: 1, pageSize: 3 }),
          api.listItems({ sort: 'latest', page: 1, pageSize: 3 })
        ]);
      })
      .then(function (res) {
        const cats = res[0] || [];
        const hot = res[1];
        that.setData({
          state: 'ready',
          categories: cats,
          hot: view.toCards(hot.list),
          latest: view.toCards(res[2].list),
          stats: { items: hot.total, cats: cats.length }
        });
      })
      .catch(function (err) {
        that.setData({
          state: 'error',
          errMsg: (err && err.message) || '加载失败'
        });
      });
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  onSearch() {
    this.pushToItems({ keyword: (this.data.keyword || '').trim() });
  },

  onAllCategories() {
    this.pushToItems({});
  },

  onCategory(e) {
    this.pushToItems({ categoryId: e.currentTarget.dataset.cat });
  },

  /** tabBar 页不能带 query，用 globalData 交接，项目库 onShow 取走 */
  pushToItems(query) {
    app.globalData.pendingQuery = query;
    wx.switchTab({ url: '/pages/items/items' });
  },

  onOpenItem(e) {
    wx.navigateTo({ url: '/pages/item/item?id=' + e.detail.id });
  },

  onRetry() {
    this.load();
  }
});
