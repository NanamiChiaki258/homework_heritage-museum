/**
 * 项目库（tabBar）
 * ------------------------------------------------------------
 * 列表页要处理的四件事，这里都落到明确的 state 上，不靠「有没有数据」猜：
 *   1. 筛选：关键词 + 门类 + 排序，三者都进 query，翻页时原样带上；
 *   2. 分页：上拉加载，用 list.length < total 判断还有没有下一页，不猜 pageSize；
 *   3. 数据源：在线走接口，连不上自动降级离线快照，页头徽标如实标注；
 *   4. 交接：首页搜索/门类入口用 globalData.pendingQuery 传参（switchTab 不能带 query）。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');

const app = getApp();

const PAGE_SIZE = 10;

Page({
  data: {
    state: 'loading', // loading | ready | empty | error
    errMsg: '',
    modeText: '检测中',
    modeCls: 'badge',

    keyword: '',
    keywordInput: '',
    sort: 'latest',
    categoryId: 0,
    categories: [],

    list: [],
    total: 0,
    page: 1,
    hasMore: false,
    loadingMore: false,
    emptyText: '展馆还在布展中'
  },

  onLoad() {
    // 请求序号：连按筛选项时，只让最后一次请求落地，避免旧结果覆盖新结果
    this.seq = 0;
    this.moreLoading = false;
    this.reload();
  },

  onShow() {
    // 首页搜索或点门类跳进来：取走交接参数，直接按条件查
    const pending = app.globalData.pendingQuery;
    if (pending) {
      app.globalData.pendingQuery = null;
      this.applyQuery(pending);
      return;
    }

    // 详情页收藏过：只刷新当前列表里的收藏态，不打断滚动位置
    if (app.globalData.favDirty) {
      app.globalData.favDirty = false;
      if (this.data.state === 'ready' || this.data.state === 'empty') this.reload();
      return;
    }

    this.syncMode();
  },

  onPullDownRefresh() {
    this.reload().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    this.loadMore();
  },

  syncMode() {
    const badge = view.modeBadge(api.getMode());
    this.setData({ modeText: badge.text, modeCls: badge.cls });
  },

  /** 组装查询参数：空值交给 request 层丢弃，不要拼成 keyword=undefined */
  buildQuery(page) {
    const kw = (this.data.keyword || '').trim();
    return {
      page: page || 1,
      pageSize: PAGE_SIZE,
      sort: this.data.sort,
      keyword: kw || undefined,
      categoryId: this.data.categoryId || undefined
    };
  },

  /** 首屏 / 换筛选条件：整表重查，回到第 1 页 */
  reload() {
    const that = this;
    const seq = ++this.seq;

    this.moreLoading = false;
    this.setData({ state: 'loading', errMsg: '', loadingMore: false });

    return api
      .probe()
      .then(function () {
        that.syncMode();
        // 门类失败不该拖垮列表：拿到几个用几个，徽标仍如实显示数据源
        return Promise.all([
          api.getCategories().catch(function () {
            return [];
          }),
          api.listItems(that.buildQuery(1))
        ]);
      })
      .then(function (res) {
        if (seq !== that.seq) return; // 已有更新的请求，丢弃本次结果
        const cats = res[0] || [];
        const page = res[1];
        const rows = page.list || [];
        const filtered = !!(that.data.keyword || that.data.categoryId);

        that.setData({
          categories: cats,
          list: view.toCards(rows),
          total: page.total || 0,
          page: 1,
          hasMore: rows.length < (page.total || 0),
          state: rows.length ? 'ready' : 'empty',
          emptyText: filtered ? '没有匹配的非遗项目' : '展馆还在布展中'
        });
      })
      .catch(function (err) {
        if (seq !== that.seq) return;
        that.setData({
          state: 'error',
          errMsg: (err && err.message) || '加载失败'
        });
      });
  },

  /** 上拉加载下一页：追加而不是替换，失败只提示不清空已加载内容 */
  loadMore() {
    if (!this.data.hasMore || this.moreLoading || this.data.state !== 'ready') return;

    const that = this;
    const next = this.data.page + 1;
    this.moreLoading = true;
    this.setData({ loadingMore: true });

    api
      .listItems(this.buildQuery(next))
      .then(function (res) {
        const more = view.toCards(res.list || []);
        const list = that.data.list.concat(more);
        that.setData({
          list: list,
          page: next,
          total: res.total || 0,
          hasMore: list.length < (res.total || 0),
          loadingMore: false
        });
      })
      .catch(function (err) {
        that.setData({ loadingMore: false });
        wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' });
      })
      .then(function () {
        that.moreLoading = false;
      });
  },

  /** 首页交接：{ keyword } 或 { categoryId } 或空对象（全部） */
  applyQuery(query) {
    const next = {
      keyword: query.keyword || '',
      keywordInput: query.keyword || '',
      categoryId: Number(query.categoryId) || 0
    };
    this.setData(next, this.reload.bind(this));
  },

  onSearchInput(e) {
    this.setData({ keywordInput: e.detail.value });
  },

  onSearch() {
    this.setData({ keyword: (this.data.keywordInput || '').trim() }, this.reload.bind(this));
  },

  onClearKeyword() {
    this.setData({ keyword: '', keywordInput: '' }, this.reload.bind(this));
  },

  onCategory(e) {
    const id = Number(e.currentTarget.dataset.cat) || 0;
    // 再点一次已选门类 = 取消筛选，省一个「全部」以外的返回动作
    const next = this.data.categoryId === id ? 0 : id;
    this.setData({ categoryId: next }, this.reload.bind(this));
  },

  onSort(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.sort) return;
    this.setData({ sort: sort }, this.reload.bind(this));
  },

  onOpenItem(e) {
    wx.navigateTo({ url: '/pages/item/item?id=' + e.detail.id });
  },

  onRetry() {
    if (api.getMode() === 'local') {
      // 错误页的「重试」顺便重探一次：用户可能刚把后端起好
      api.resetAndProbe().then(this.reload.bind(this));
      return;
    }
    this.reload();
  }
});
