/**
 * 项目详情
 * ------------------------------------------------------------
 * 一屏要交代清楚：图集、身份信息（级别/门类/地区/传承人/年份）、正文、
 * 历史沿革、讲解短片、同门类推荐，底部常驻收藏操作。
 *
 * 两个跨页协作点：
 *   1. 收藏需要登录 —— 未登录先跳登录页，并把「想收藏哪个项目」记在
 *      globalData.favAfterLogin，登录回来 onShow 自动续做，不用用户再点一次；
 *   2. 收藏成功置 globalData.favDirty —— 列表页 onShow 会补刷收藏计数。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');
const format = require('../../utils/format');
const session = require('../../utils/session');
const config = require('../../utils/config');

const app = getApp();

Page({
  data: {
    state: 'loading',
    errMsg: '',
    modeText: '检测中',
    modeCls: 'badge',

    id: 0,
    item: {},
    gallery: [],
    galleryIndex: 0,
    paragraphs: [],
    timeline: [],

    favorited: false,
    favs: '0',
    views: '0',
    favBusy: false,

    showVideo: false,
    videoSrc: '',

    related: []
  },

  onLoad(options) {
    const id = Number(options && options.id) || 0;
    this.setData({ id: id });
    if (!id) {
      this.setData({ state: 'error', errMsg: '缺少项目编号' });
      return;
    }
    this.load();
  },

  onShow() {
    // 从登录页返回：若刚才是因为收藏被拦下来的，这里把收藏续做掉
    const pending = app.globalData.favAfterLogin;
    if (pending && Number(pending) === this.data.id && session.isLoggedIn()) {
      app.globalData.favAfterLogin = null;
      if (!this.data.favorited) this.toggle();
    }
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
        return api.getItem(that.data.id);
      })
      .then(function (raw) {
        that.fill(raw);
        that.loadRelated(raw);
      })
      .catch(function (err) {
        that.setData({
          state: 'error',
          errMsg: (err && err.message) || '加载失败'
        });
      });
  },

  /** 原始接口数据 → 页面数据，派生字段一次算好，WXML 只做取值 */
  fill(raw) {
    const gallery = (raw.gallery || []).filter(function (g) {
      return g && g.src;
    });

    const videoUrl = raw.video_url || '';
    // 离线快照不带视频文件，只有在线模式且后端给了地址才渲染播放器
    const showVideo = !!videoUrl && api.isRemote();

    this.setData({
      state: 'ready',
      item: {
        id: raw.id,
        title: raw.title || '',
        summary: raw.summary || '',
        region: raw.region || '',
        level: raw.heritage_level || '',
        levelClass: format.levelTone(raw.heritage_level),
        cat: raw.category_name || '',
        inheritor: raw.inheritor || '',
        year: raw.year || '',
        date: format.dateOnly(raw.updated_at)
      },
      gallery: gallery.length
        ? gallery
        : [{ src: raw.cover || '', fallback: raw.coverFallback || '', caption: raw.title || '' }],
      galleryIndex: 0,
      paragraphs: format.paragraphs(raw.content),
      timeline: raw.timeline || [],
      favorited: !!raw.favorited,
      favs: format.compact(raw.favorite_count),
      views: format.compact(raw.view_count),
      showVideo: showVideo,
      videoSrc: showVideo ? config.assetBase + videoUrl : ''
    });

    wx.setNavigationBarTitle({ title: raw.title || '项目详情' });
  },

  /** 同门类推荐：取 4 条再去掉自己，接口失败就不显示，不影响主体内容 */
  loadRelated(raw) {
    const that = this;
    if (!raw.category_id) return;

    api
      .listItems({ categoryId: raw.category_id, page: 1, pageSize: 4, sort: 'hot' })
      .then(function (page) {
        const rows = (page.list || []).filter(function (it) {
          return Number(it.id) !== Number(that.data.id);
        });
        that.setData({ related: view.toCards(rows.slice(0, 3)) });
      })
      .catch(function () {
        that.setData({ related: [] });
      });
  },

  onGalleryChange(e) {
    this.setData({ galleryIndex: e.detail.current });
  },

  /** 在线原图裂了换随包图；随包图再裂就保持底色，避免反复触发 */
  onGalleryError(e) {
    const idx = Number(e.currentTarget.dataset.index);
    const row = this.data.gallery[idx];
    if (!row || !row.fallback || row.fallback === row.src) return;
    const next = this.data.gallery.slice();
    next[idx] = Object.assign({}, row, { src: row.fallback, fallback: '' });
    this.setData({ gallery: next });
  },

  onPreview() {
    const urls = this.data.gallery
      .map(function (g) {
        return g.src;
      })
      .filter(Boolean);
    if (!urls.length) return;
    wx.previewImage({ current: urls[this.data.galleryIndex], urls: urls });
  },

  onToggleFav() {
    if (this.data.favBusy) return;

    // 在线模式必须登录才写收藏；离线模式收藏只落本机，不需要账号
    if (api.isRemote() && !session.isLoggedIn()) {
      app.globalData.favAfterLogin = this.data.id;
      wx.navigateTo({ url: '/pages/login/login?from=item' });
      return;
    }

    this.toggle();
  },

  toggle() {
    const that = this;
    this.setData({ favBusy: true });

    api
      .toggleFavorite(this.data.id)
      .then(function (res) {
        that.setData({
          favorited: !!res.favorited,
          favs: format.compact(res.favoriteCount)
        });
        // 通知列表页与首页：下次 onShow 刷新收藏态
        app.globalData.favDirty = true;
        wx.showToast({
          title: res.favorited ? (api.isRemote() ? '已加入收藏' : '已存本机') : '已取消收藏',
          icon: 'none'
        });
      })
      .catch(function (err) {
        if (err && err.code === 1002) {
          app.globalData.favAfterLogin = that.data.id;
          wx.navigateTo({ url: '/pages/login/login?from=item' });
          return;
        }
        wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
      })
      .then(function () {
        that.setData({ favBusy: false });
      });
  },

  onOpenRelated(e) {
    wx.navigateTo({ url: '/pages/item/item?id=' + e.detail.id });
  },

  onBackToList() {
    wx.switchTab({ url: '/pages/items/items' });
  },

  onRetry() {
    this.load();
  },

  onShareAppMessage() {
    return {
      title: this.data.item.title || '非遗·迹',
      path: '/pages/item/item?id=' + this.data.id
    };
  }
});
