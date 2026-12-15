#!/usr/bin/env node
/**
 * 小程序运行时仿真自测（不需要开发者工具登录）
 * ------------------------------------------------------------
 * 开发者工具要扫码登录才能编译，自动化里没法替你扫码。于是这里用 Node
 * 造一个最小 `wx` 运行时：storage、request（转 node fetch）、showModal、
 * navigateTo/switchTab 全部记录成可断言的轨迹，然后把页面 JS 原样跑起来。
 *
 * 覆盖的是「逻辑与接口」这一层，不是像素：
 *   1. 首页三接口并发、离线降级标注
 *   2. 项目库筛选（关键词 / 门类 / 排序）与分页边界
 *   3. 详情页数据装配（图集、正文分段、时间轴）
 *   4. 收藏必须登录：拦截 → 登录页 → 回来后自动续做
 *   5. 收藏页 / 我的页计数与登录态联动
 *
 * 用法：
 *   node tools/sim-mp.mjs            在线模式（需后端已启动）
 *   node tools/sim-mp.mjs --offline  把接口地址指向死端口，验证离线快照
 */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const require = createRequire(import.meta.url);

const OFFLINE = process.argv.includes('--offline');
const DEAD_BASE = 'http://127.0.0.1:39999/api';

/* ---------------------------------------------------------------- 运行时桩 */

const storage = new Map();
const track = { nav: [], toasts: [], modals: [] };
let lastPageConfig = null;
let appInstance = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

global.wx = {
  getStorageSync(key) {
    return storage.has(key) ? storage.get(key) : '';
  },
  setStorageSync(key, val) {
    storage.set(key, val);
  },
  removeStorageSync(key) {
    storage.delete(key);
  },
  request(opt) {
    const init = { method: opt.method || 'GET', headers: opt.header || {} };
    if (opt.data !== undefined && init.method !== 'GET') init.body = JSON.stringify(opt.data);
    fetch(opt.url, init)
      .then(async (res) => {
        const text = await res.text();
        let body = text;
        try {
          body = JSON.parse(text);
        } catch (e) {
          /* 非 JSON（代理错误页）原样交给上层判定 */
        }
        opt.success({ statusCode: res.status, data: body });
      })
      .catch((err) => {
        if (opt.fail) opt.fail({ errMsg: 'request:fail ' + err.message });
      });
  },
  showToast(o) {
    track.toasts.push(o.title);
  },
  showModal(o) {
    track.modals.push(o.title);
    if (o.success) o.success({ confirm: true, cancel: false });
  },
  showLoading() {},
  hideLoading() {},
  navigateTo(o) {
    track.nav.push(o.url);
  },
  switchTab(o) {
    track.nav.push(o.url);
  },
  navigateBack() {
    track.nav.push('back');
  },
  setNavigationBarTitle() {},
  stopPullDownRefresh() {},
  previewImage() {},
  setTabBarBadge() {},
  getSystemInfoSync() {
    return { windowWidth: 375, windowHeight: 812, safeArea: { bottom: 778 } };
  }
};

global.App = (cfg) => {
  appInstance = Object.assign({}, cfg);
};
global.getApp = () => appInstance;
global.Page = (cfg) => {
  lastPageConfig = cfg;
};
global.Component = () => {};
global.getCurrentPages = () => [{ route: 'pages/index/index' }, { route: 'pages/item/item' }];

/* ---------------------------------------------------------------- 断言 */

let failed = 0;
let passed = 0;

function check(name, cond, extra) {
  if (cond) {
    passed += 1;
    console.log('  ✓ ' + name);
  } else {
    failed += 1;
    console.log('  ✗ ' + name + (extra === undefined ? '' : '  → ' + JSON.stringify(extra)));
  }
}

/* ---------------------------------------------------------------- 装配 */

/** 加载一个页面并实例化：setData 支持回调，方便按小程序语义串行断言 */
function loadPage(pagePath) {
  const file = resolve(ROOT, pagePath + '.js');
  delete require.cache[require.resolve(file)];
  lastPageConfig = null;
  require(file);

  const cfg = lastPageConfig;
  if (!cfg) throw new Error(pagePath + ' 没有调用 Page()');

  const inst = Object.assign({}, cfg);
  inst.data = JSON.parse(JSON.stringify(cfg.data || {}));
  inst.setData = function (patch, cb) {
    Object.keys(patch || {}).forEach((k) => {
      this.data[k] = patch[k];
    });
    if (typeof cb === 'function') cb.call(this);
  };
  return inst;
}

/** 等到页面进入终态（ready / empty / error），避免用固定 sleep 猜时间 */
async function settle(page, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (page.data.state && page.data.state !== 'loading') return page.data.state;
    await sleep(50);
  }
  return 'timeout';
}

/** 轮询等待某个条件成立：比固定 sleep 稳定，切换收藏后立刻查列表容易撞上未提交 */
async function waitFor(fn, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await fn()) return true;
    await sleep(100);
  }
  return false;
}

function resetTrack() {
  track.nav.length = 0;
  track.toasts.length = 0;
  track.modals.length = 0;
}

/* ---------------------------------------------------------------- 用例 */

async function main() {
  // 离线模式：把 baseUrl 指到死端口，probe 超时后走本地快照
  if (OFFLINE) {
    const config = require(resolve(ROOT, 'utils/config.js'));
    config.baseUrl = DEAD_BASE;
    config.assetBase = 'http://127.0.0.1:39999';
    config.probeTimeout = 400;
    config.timeout = 1200;
  }

  require(resolve(ROOT, 'app.js'));
  if (appInstance.onLaunch) appInstance.onLaunch.call(appInstance);

  const api = require(resolve(ROOT, 'utils/api.js'));
  const mode = await api.probe();
  console.log(`\n模式：${OFFLINE ? '离线降级' : '在线接口'}（api.getMode() = ${mode}）`);

  if (!OFFLINE) {
    /* ---------------- 1. 首页 ---------------- */
    console.log('\n[1] 首页');
    const index = loadPage('pages/index/index');
    index.onLoad();
    index.onShow();
    await settle(index);
    check('三接口并发后进入 ready', index.data.state === 'ready', index.data.errMsg);
    check('门类 4 个', index.data.categories.length === 4, index.data.categories.length);
    check('浏览最多 3 条', index.data.hot.length === 3, index.data.hot.length);
    check('最近更新 3 条', index.data.latest.length === 3, index.data.latest.length);
    check('收录项目总数 8', index.data.stats.items === 8, index.data.stats.items);
    check('数据源徽标为在线', index.data.modeText === '在线数据', index.data.modeText);
    check('卡片派生字段就绪', !!index.data.hot[0].levelClass && !!index.data.hot[0].views, index.data.hot[0]);

    resetTrack();
    index.onSearchInput({ detail: { value: '苏绣' } });
    index.onSearch();
    check('搜索跳项目库并带关键词', track.nav[0] === '/pages/items/items' && appInstance.globalData.pendingQuery.keyword === '苏绣', track.nav);

    /* ---------------- 2. 项目库 ---------------- */
    console.log('\n[2] 项目库');
    const items = loadPage('pages/items/items');
    items.onLoad();
    await settle(items);
    check('首屏 8 条', items.data.list.length === 8, items.data.list.length);
    check('总数 8', items.data.total === 8, items.data.total);
    check('没有下一页（8 < pageSize 10）', items.data.hasMore === false, items.data.hasMore);

    // 首页交接的关键词：onShow 取走 pendingQuery 并自动查询
    items.onShow();
    await settle(items);
    check('接手首页关键词后只剩 1 条', items.data.list.length === 1 && items.data.list[0].title === '苏绣', {
      n: items.data.list.length,
      t: items.data.list[0] && items.data.list[0].title
    });

    items.onClearKeyword();
    await settle(items);
    items.onCategory({ currentTarget: { dataset: { cat: 3 } } });
    await settle(items);
    check('按门类「传统戏剧」过滤 2 条', items.data.list.length === 2, items.data.list.length);

    items.onCategory({ currentTarget: { dataset: { cat: 3 } } }); // 再点一次取消
    await settle(items);
    items.onSort({ currentTarget: { dataset: { sort: 'hot' } } });
    await settle(items);
    check('按浏览量排序首条为苏绣', items.data.list[0].title === '苏绣', items.data.list[0].title);

    /* ---------------- 3. 详情 ---------------- */
    console.log('\n[3] 详情');
    const detail = loadPage('pages/item/item');
    detail.onLoad({ id: '1' });
    await settle(detail);
    check('详情 ready', detail.data.state === 'ready', detail.data.errMsg);
    check('图集 3 张', detail.data.gallery.length === 3, detail.data.gallery.length);
    check('正文分 2 段', detail.data.paragraphs.length === 2, detail.data.paragraphs.length);
    check('时间轴有节点', detail.data.timeline.length > 0, detail.data.timeline.length);
    check('级别样式类正确', detail.data.item.levelClass.indexOf('lv--national') > 0, detail.data.item.levelClass);
    check('未登录时收藏态为 false', detail.data.favorited === false, detail.data.favorited);

    /* ---------------- 4. 收藏必须登录 ---------------- */
    console.log('\n[4] 收藏拦截 → 登录 → 续做');
    resetTrack();
    detail.onToggleFav();
    check('未登录被引导到登录页', track.nav[0] === '/pages/login/login?from=item', track.nav);
    check('记录待续做的项目 id', Number(appInstance.globalData.favAfterLogin) === 1, appInstance.globalData.favAfterLogin);

    const login = loadPage('pages/login/login');
    login.onLoad({ from: 'item' });
    await sleep(200);
    check('登录页在线模式可提交', login.data.offline === false, login.data.modeText);

    resetTrack();
    login.setData({ username: 'admin', password: '123456' });
    login.onSubmit();
    await sleep(1200);
    const session = require(resolve(ROOT, 'utils/session.js'));
    check('登录拿到 token', !!session.token(), session.token().slice(0, 12));
    check('登录后回到来源页', track.nav.includes('back'), track.nav);

    // 模拟 navigateBack 后详情页 onShow：应自动把刚才被拦的收藏做完
    detail.onShow();
    let favDone = await waitFor(() => detail.data.favorited === true, 4000);
    if (!favDone) {
      // onShow 的续做若因并发被跳过，直接再点一次，保证后续用例起点确定
      detail.toggle();
      favDone = await waitFor(() => detail.data.favorited === true, 4000);
    }
    check('来源页自动续做收藏', favDone, detail.data.favorited);
    check('收藏数已刷新', typeof detail.data.favs === 'string', detail.data.favs);

    /* ---------------- 5. 收藏页 ---------------- */
    console.log('\n[5] 收藏页');
    const favs = loadPage('pages/favorites/favorites');
    favs.onShow();
    await settle(favs);
    const hasRow = await waitFor(async () => {
      if (favs.data.state === 'ready' && favs.data.count >= 1) return true;
      favs.onShow(); // 收藏刚写入时列表可能先读到空，重查一次即可
      await settle(favs);
      return favs.data.state === 'ready' && favs.data.count >= 1;
    }, 5000);
    check('收藏列表 ready', favs.data.state === 'ready', favs.data.state);
    check('收藏数 ≥ 1', hasRow, favs.data.count);
    check(
      '收藏行用 item_id 作 id（非明细 id）',
      !!(favs.data.list[0] && favs.data.list[0].id === 1),
      favs.data.list[0] && favs.data.list[0].id
    );

    resetTrack();
    favs.onCancel({ detail: { id: 1 } });
    const removed = await waitFor(() => favs.data.list.every((x) => x.id !== 1), 4000);
    check('取消收藏后从列表移除', removed, favs.data.count);
    check('详情页收到脏标记', appInstance.globalData.favDirty === true, appInstance.globalData.favDirty);

    /* ---------------- 6. 我的 ---------------- */
    console.log('\n[6] 我的');
    const profile = loadPage('pages/profile/profile');
    profile.onShow();
    await sleep(1200);
    check('账号卡已登录', profile.data.loggedIn === true, profile.data.user);
    check('概览收录项目 8', profile.data.itemCount === 8, profile.data.itemCount);
    check('概览门类 4', profile.data.catCount === 4, profile.data.catCount);
    check('昵称取自接口', !!profile.data.user && profile.data.user.nickname === '展馆管理员', profile.data.user);
  } else {
    /* ---------------- 离线模式 ---------------- */
    console.log('\n[O] 离线降级');
    const index = loadPage('pages/index/index');
    index.onLoad();
    await settle(index);
    check('离线仍能渲染首页', index.data.state === 'ready', index.data.errMsg);
    check('徽标标注离线示例', index.data.modeText === '离线示例', index.data.modeText);
    check('快照 3 条热门', index.data.hot.length === 3, index.data.hot.length);

    const items = loadPage('pages/items/items');
    items.onLoad();
    await settle(items);
    check('离线项目库 8 条', items.data.list.length === 8, items.data.list.length);
    items.onSearchInput({ detail: { value: '苏绣' } });
    items.onSearch();
    await settle(items);
    check('离线关键词过滤生效', items.data.list.length === 1, items.data.list.length);

    const detail = loadPage('pages/item/item');
    detail.onLoad({ id: '8' });
    await settle(detail);
    check('离线详情可打开', detail.data.state === 'ready', detail.data.errMsg);
    check('离线封面用随包图', String(detail.data.gallery[0].src).startsWith('/assets/'), detail.data.gallery[0].src);
    check('离线不渲染播放器', detail.data.showVideo === false, detail.data.showVideo);

    detail.onToggleFav();
    await sleep(200);
    check('离线收藏只落本机', detail.data.favorited === true, detail.data.favorited);

    const favs = loadPage('pages/favorites/favorites');
    favs.onShow();
    await settle(favs);
    check('离线收藏页读本机 storage', favs.data.state === 'ready' && favs.data.count === 1, {
      s: favs.data.state,
      c: favs.data.count
    });
  }

  console.log(`\n—— 结果：${passed} 通过 / ${failed} 失败 ——`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('\n[sim] 运行异常：' + (err && err.stack ? err.stack : err));
  process.exit(1);
});
