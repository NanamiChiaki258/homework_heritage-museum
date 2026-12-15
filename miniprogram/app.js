/**
 * 小程序入口
 * ------------------------------------------------------------
 * 启动只做两件不阻塞首屏的事：
 *   1. 注册 1002 处理器：令牌失效时提示并清态，页面下次 onShow 即为未登录；
 *   2. 触发一次数据源探测：决定走在线接口还是离线快照，页面 await 它即可。
 */

const api = require('./utils/api');
const request = require('./utils/request');

App({
  globalData: {
    // tabBar 页面不能用 navigateTo 传参：首页/搜索先写这里，目标页 onShow 取走
    pendingQuery: null,
    // 详情页收藏成功后置位，列表页 onShow 时补刷一次
    favDirty: false
  },

  onLaunch() {
    request.setUnauthorizedHandler(() => {
      this.globalData.favDirty = true;
      wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' });
    });

    // 探测失败不弹错：离线降级是设计好的路径，页面会显示「离线示例」
    api.probe();
  }
});
