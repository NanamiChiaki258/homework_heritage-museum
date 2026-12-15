/**
 * 登录
 * ------------------------------------------------------------
 * 账号体系与 PC 管理端、门户完全同一套（users 表 + JWT，8 小时有效）：
 *   POST /api/auth/login { username, password } → { token, user }
 * 小程序只保存 token 与 user 到 storage，不保存密码。
 *
 * 从详情页收藏被拦过来时带 from=item，登录成功直接返回上一页，
 * 由详情页 onShow 依据 globalData.favAfterLogin 续做收藏。
 */

const api = require('../../utils/api');
const view = require('../../utils/view');

Page({
  data: {
    username: '',
    password: '',
    showPwd: false,
    busy: false,
    err: '',
    from: '',
    modeText: '检测中',
    modeCls: 'badge',
    offline: false
  },

  onLoad(options) {
    const that = this;
    this.setData({ from: (options && options.from) || '' });

    api.probe().then(function () {
      that.syncMode();
    });
  },

  syncMode() {
    const badge = view.modeBadge(api.getMode());
    this.setData({
      modeText: badge.text,
      modeCls: badge.cls,
      offline: api.getMode() === 'local'
    });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    const patch = {};
    patch[field] = e.detail.value;
    patch.err = '';
    this.setData(patch);
  },

  onTogglePwd() {
    this.setData({ showPwd: !this.data.showPwd });
  },

  /** 演示账号一键填入，省得答辩现场打字出错 */
  onFill(e) {
    this.setData({
      username: e.currentTarget.dataset.user,
      password: '123456',
      err: ''
    });
  },

  onReprobe() {
    const that = this;
    api.resetAndProbe().then(function () {
      that.syncMode();
      wx.showToast({ title: api.getMode() === 'remote' ? '已连接后端' : '仍不可达', icon: 'none' });
    });
  },

  onSubmit() {
    const that = this;
    if (this.data.busy) return;

    const username = (this.data.username || '').trim();
    const password = this.data.password || '';

    if (!username) {
      this.setData({ err: '请输入账号' });
      return;
    }
    if (!password) {
      this.setData({ err: '请输入密码' });
      return;
    }

    this.setData({ busy: true, err: '' });

    api
      .login(username, password)
      .then(function (data) {
        that.setData({ busy: false });
        wx.showToast({
          title: '欢迎，' + ((data.user && (data.user.nickname || data.user.username)) || username),
          icon: 'none'
        });
        // 留一点时间让 toast 可见，再回到来源页
        setTimeout(function () {
          that.back();
        }, 600);
      })
      .catch(function (err) {
        that.setData({
          busy: false,
          err: (err && err.message) || '登录失败，请重试'
        });
        that.syncMode();
      });
  },

  /** 有来源页就回退（详情页会续做收藏），没有就落到「我的」 */
  back() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.switchTab({ url: '/pages/profile/profile' });
  },

  onCancel() {
    this.back();
  }
});
