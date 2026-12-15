/**
 * 业务接口层（在线优先，失败降级离线）
 * ------------------------------------------------------------
 * 在线：走 utils/contract.js 里的契约 + utils/request.js 的 wx.request 适配，
 *       与 PC 管理端、门户命中同一批接口与同一套错误码。
 * 离线：只在 config.allowFallback 且「连不上」时启用（code -1），
 *       读 data/snapshot.js，收藏落本机，界面必须标注「离线示例」。
 *
 * 一律返回 Promise，失败 reject 的 Error 上带 code，页面据此分支，不解析文案。
 */

const config = require('./config');
const request = require('./request');
const contract = require('./contract');
const local = require('./local-store');
const session = require('./session');
const KEYS = require('./keys');

const remote = contract.createApi(request);

const MODE = { REMOTE: 'remote', LOCAL: 'local' };

let mode = '';
let probing = null;
const watchers = [];

function getMode() {
  return mode;
}

function isRemote() {
  return mode === MODE.REMOTE;
}

/** 页面可订阅数据源变化，用于顶部状态条即时更新 */
function onModeChange(fn) {
  if (typeof fn === 'function') watchers.push(fn);
}

function setMode(next) {
  if (mode === next) return;
  mode = next;
  wx.setStorageSync(KEYS.MODE, next);
  watchers.forEach(function (fn) {
    try {
      fn(next);
    } catch (e) {
      // 订阅方异常不影响其它页面
    }
  });
}

/**
 * 探测后端是否可用：只请求健康检查，2 秒超时。
 * 结果缓存在内存，切网后由页面「重新检测」按钮调用 resetAndProbe 强制重探。
 */
function probe() {
  if (mode) return Promise.resolve(mode);
  if (probing) return probing;

  probing = request
    .get('/health', { auth: false })
    .then(function () {
      setMode(MODE.REMOTE);
      return mode;
    })
    .catch(function () {
      setMode(config.allowFallback ? MODE.LOCAL : MODE.REMOTE);
      return mode;
    });

  return probing;
}

function resetAndProbe() {
  mode = '';
  probing = null;
  return probe();
}

/** 包一层：同步抛错也变成 reject，页面只处理一种失败形态 */
function safeCall(fn) {
  try {
    return Promise.resolve(fn());
  } catch (e) {
    return Promise.reject(e);
  }
}

function run(remoteFn, localFn) {
  return probe().then(function (m) {
    if (m === MODE.LOCAL) return safeCall(localFn);
    return remoteFn().catch(function (err) {
      if (err && err.network && config.allowFallback) {
        setMode(MODE.LOCAL);
        return safeCall(localFn);
      }
      throw err;
    });
  });
}

// ---------------------------------------------------------------- 图片地址
// 在线用服务器原图，失败时由页面 binderror 换成随包图；离线直接用随包图。
const localIndex = (function () {
  const map = {};
  local.snapshot.items.forEach(function (it) {
    map[it.id] = { cover: it.cover, gallery: it.gallery || [] };
  });
  return map;
})();

function withImages(item) {
  const bundled = localIndex[item.id] || { cover: '', gallery: [] };
  const out = Object.assign({}, item);
  if (mode === MODE.REMOTE) {
    out.cover = item.cover_url ? config.assetBase + item.cover_url : bundled.cover;
    out.coverFallback = bundled.cover;
  } else {
    out.cover = bundled.cover;
    out.coverFallback = '';
  }
  const imgs = item.images || item.gallery || [];
  out.gallery = imgs.map(function (g, i) {
    const fb = bundled.gallery[i] ? bundled.gallery[i].local : bundled.cover;
    return {
      src: mode === MODE.REMOTE && g.url ? config.assetBase + g.url : (g.local || fb),
      fallback: mode === MODE.REMOTE ? fb : '',
      caption: g.caption || ''
    };
  });
  if (!out.gallery.length && out.cover) {
    out.gallery = [{ src: out.cover, fallback: out.coverFallback, caption: item.title }];
  }
  return out;
}

// ---------------------------------------------------------------- 业务方法

function getCategories() {
  return run(
    function () {
      return remote.categoryApi.list(true);
    },
    function () {
      return local.categories();
    }
  );
}

/**
 * 项目列表
 * 门户/小程序只取已发布内容，所以 status 固定 1，不允许页面传入改掉。
 */
function listItems(params) {
  const q = Object.assign({}, params || {}, { status: 1 });
  return run(
    function () {
      return remote.itemApi.list(q).then(function (page) {
        return {
          list: (page.list || []).map(function (it) {
            return withImages(it);
          }),
          total: page.total || 0,
          page: page.page || 1,
          pageSize: page.pageSize || q.pageSize || 10
        };
      });
    },
    function () {
      const page = local.listItems(q);
      page.list = page.list.map(function (it) {
        return withImages(it);
      });
      return page;
    }
  );
}

function getItem(id) {
  return run(
    function () {
      return remote.itemApi.detail(id).then(withImages);
    },
    function () {
      return withImages(local.getItem(id));
    }
  );
}

/** 收藏切换。未登录时直接以 1002 拒绝，交给页面弹登录 */
function toggleFavorite(id) {
  if (mode === MODE.LOCAL) {
    return safeCall(function () {
      return local.toggleFavorite(id);
    });
  }
  if (!session.isLoggedIn()) {
    const err = new Error('请先登录');
    err.code = 1002;
    return Promise.reject(err);
  }
  return probe().then(function (m) {
    if (m === MODE.LOCAL) return local.toggleFavorite(id);
    return remote.favoriteApi.toggle(id);
  });
}

/** 我的收藏：在线取服务器明细；离线取本机收藏 */
function listFavorites() {
  if (mode === MODE.LOCAL) {
    return safeCall(function () {
      return local.listFavorites().map(withImages);
    });
  }
  if (!session.isLoggedIn()) return Promise.resolve([]);
  return probe().then(function (m) {
    if (m === MODE.LOCAL) return local.listFavorites().map(withImages);
    return remote.favoriteApi.mine().then(function (rows) {
      // 服务端返回的是「收藏明细 + 项目字段」的扁平行：
      //   id 是收藏明细主键，item_id 才是项目主键，跳详情必须用 item_id。
      return (rows || []).map(function (r) {
        const merged = Object.assign({}, r, {
          id: r.item_id,
          favId: r.id,
          favorited: true,
          favored_at: r.created_at || ''
        });
        return withImages(merged);
      });
    });
  });
}

/** 登录：账号密码换 JWT，与 PC 端同一账号体系 */
function login(username, password) {
  return probe().then(function (m) {
    if (m === MODE.LOCAL) {
      const err = new Error('离线示例模式下无法登录，请先启动后端服务');
      err.code = 1003;
      return Promise.reject(err);
    }
    return request.post('/auth/login', { username: username, password: password }, { auth: false }).then(function (data) {
      session.save(data);
      return data;
    });
  });
}

function logout() {
  session.clear();
}

module.exports = {
  MODE: MODE,
  probe: probe,
  resetAndProbe: resetAndProbe,
  getMode: getMode,
  isRemote: isRemote,
  onModeChange: onModeChange,
  getCategories: getCategories,
  listItems: listItems,
  getItem: getItem,
  toggleFavorite: toggleFavorite,
  listFavorites: listFavorites,
  login: login,
  logout: logout,
  localStore: local
};
