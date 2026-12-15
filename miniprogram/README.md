# 《非遗·迹》微信小程序 · 随身端

原生微信小程序（WXML / WXSS / JS），与 PC 管理端、PC 门户、uni-app 移动端共用同一套
Express + SQLite 接口与同一个账号体系。本文件是该端的**实现说明与验收标准**。

---

## 一、定位与功能范围

四端的职责边界是刻意切开的，避免「哪个端都能改数据」这种答辩时说不清的状态：

| 端 | 目录 | 定位 | 写操作 |
|---|---|---|---|
| PC 管理端 | `admin/` | 内容生产：建档、图集、沿革、发布审核、看板 | 全部写 |
| PC 门户 | `portal/` | 公开陈列：首页、项目库、详情、收藏、关于 | 只写收藏 |
| 移动端（uni-app） | `mobile/` | 随身浏览 + 讲解短片 | 只写收藏 |
| **小程序（本目录）** | `miniprogram/` | **微信内即用**：不装 App、扫码/搜索直达，负责「拉新与转发」 | 只写收藏 |

小程序承担 6 项能力，全部与既有端一一对应：

| 能力 | 对应实现 | 与既有端的关系 |
|---|---|---|
| 首页聚合 | `pages/index` | 同门户首页的信息架构，改为单列纵向节奏 |
| 检索与筛选 | `pages/items` | 与门户共用 `GET /api/items`，参数名一致 |
| 项目详情 | `pages/item` | 与移动端详情同源，补图集手势、同门类推荐 |
| 收藏 | `pages/favorites` | 与门户、移动端**共用 `favorites` 表**，跨端可见 |
| 我的 | `pages/profile` | 账号卡 + 概览 + 数据源重探 |
| 登录 | `pages/login` | 与 PC 端同一套 `users` 表 + JWT |

**不做的事**（有意留白，答辩时说明理由）：不做建档/审核/上传——写操作集中在管理端，小程序保持只读 + 收藏，
既符合「最小权限」，也不用在小程序里复刻富文本编辑与图片裁剪。

## 二、目标平台与运行环境

| 项 | 值 |
|---|---|
| 运行时 | 微信客户端（iOS / Android）+ 微信开发者工具 |
| 基础库 | ≥ 2.20.0（`lazyCodeLoading`、`scroll-view enable-flex`） |
| 开发工具 | 微信开发者工具 Stable 2.02+（本机路径 `E:\微信web开发者工具`） |
| 项目类型 | 原生小程序（非 uni-app 编译产物，`compileType: miniprogram`） |
| 主包体积 | 约 0.78 MB（上限 2 MB，`node tools/check-mp.mjs` 会断言） |
| 后端依赖 | `http://localhost:3000/api`（可在 `utils/config.js` 单点修改） |

### 打开方式

1. 微信开发者工具 → 导入项目 → 选择本目录 `miniprogram/`；
2. AppID 用「测试号」（`project.config.json` 里已填一个本地测试号，换成自己的即可）；
3. 详情 → 本地设置 → 勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**（`localhost` 必须）；
4. 先启动后端：`cd ../server && node app.js`，再点编译。

## 三、复用的核心模块

小程序 `require` 只能解析 `miniprogramRoot` 以内文件，所以不能直接 `import '../shared/endpoints.js'`。
处理方式是**镜像 + 校验**，而不是手抄一份（手抄必然漂移）：

```
shared/endpoints.js  ──node tools/sync-contract.mjs──▶  miniprogram/utils/contract.js
                     ◀──node tools/sync-contract.mjs --check──  只允许「ESM→CJS」两行差异
```

| 模块 | 文件 | 复用什么 |
|---|---|---|
| 接口契约 | `utils/contract.js` | 由 `shared/endpoints.js` 生成，路径/参数名/错误码与三端完全一致 |
| 请求适配 | `utils/request.js` | 把 `wx.request` 包成与 `axios` 同形的实例，契约原样驱动 |
| 业务层 | `utils/api.js` | 在线优先 + 失败降级离线快照，页面只处理一种失败形态 |
| 会话 | `utils/session.js` | 与 PC 端相同的存储键 `hm_token` / `hm_user` |
| 展示派生 | `utils/view.js` / `utils/format.js` | 卡片字段、万级紧凑、级别色阶，四处列表共用一份 |
| 离线快照 | `data/snapshot.js` | 由真实接口导出（`tools/export-snapshot.mjs`），非手写假数据 |
| 视觉基线 | `app.wxss` | 与门户同一套色板：纸色 `#f7f3ec` / 木棕 `#6b4f3a` / 鎏金 `#b08954` |

## 四、页面结构与导航流程

```
tabBar（4 项，switchTab 不能带 query，用 globalData.pendingQuery 交接）
├─ 首页      pages/index/index
├─ 项目库    pages/items/items   ← 搜索 / 门类 / 排序 / 上拉分页
├─ 收藏      pages/favorites/favorites
└─ 我的      pages/profile/profile

二级页（navigateTo 带 query）
├─ 详情      pages/item/item?id=1
└─ 登录      pages/login/login?from=item|favorites|profile
```

```
首页 ──搜索/门类──▶ 项目库 ──点卡片──▶ 详情 ──☆收藏──┬─已登录─▶ 写接口 → favDirty
                                                      └─未登录─▶ 登录 ──成功──▶ navigateBack
                                                                              └▶ 详情 onShow 自动续做收藏
收藏 ◀── tabBar ── 我的 ──未登录──▶ 登录
```

两个跨页协作点（最容易出 bug 的地方，代码注释里也标了）：

- **tabBar 传参**：`wx.switchTab` 不支持 query，首页搜索把条件写进 `app.globalData.pendingQuery`，
  项目库 `onShow` 取走后立即清空，避免二次进入重复套用。
- **登录后续做**：详情页拦截时把 `item id` 写进 `globalData.favAfterLogin`，登录页成功后仅 `navigateBack`，
  由详情页 `onShow` 自己判断要不要执行收藏——不让登录页去改业务数据。

## 五、登录、数据同步与接口对接

### 登录

- 接口：`POST /api/auth/login { username, password }` → `{ token, user }`，JWT 8 小时有效；
- 存储：`hm_token` / `hm_user`（与 PC 端同名，但存储区不通，账号不会自动漫游）；
- 失效：`code === 1002` 由 `utils/request.js` 统一清态 + 提示，页面下次 `onShow` 即为未登录；
- 演示账号：`admin / 123456`（管理员）、`visitor / 123456`（访客），登录页可一键填入。

### 数据同步

| 场景 | 行为 |
|---|---|
| 启动 | `api.probe()` 打 `GET /api/health`，2 秒超时决定 `remote` / `local` |
| 在线 | 全部读写走后端；收藏写 `favorites` 表，与门户、移动端实时互通 |
| 离线 | 读随包 `data/snapshot.js`（8 个项目 / 4 门类）；界面徽标标注「离线示例」 |
| 离线收藏 | 只写本机 `wx.storage`（`mp_local_fav`），明确提示「仅本机」，恢复在线后以服务器为准 |
| 图片 | 在线取 `/uploads/*.webp`，`binderror` 回落随包 JPG；离线直接用随包 JPG |
| 切网 | 「我的 → 数据源 → 重新检测」调用 `resetAndProbe()` 强制重探，无需重启小程序 |

### 接口对接（本端只用 4 组，共 5 个）

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/health` | 启动探测（不鉴权、不限流） |
| GET | `/api/categories?enabled=1` | 门类筛选条 |
| GET | `/api/items?status=1&…` | 列表（`page/pageSize/keyword/categoryId/sort`） |
| GET | `/api/items/:id` | 详情（含图集、时间轴、`favorited`，浏览量 +1） |
| POST | `/api/favorites/toggle` | 收藏切换（登录，幂等） |
| GET | `/api/favorites/mine` | 我的收藏（登录） |

`stats` 与 `upload` 刻意不接：前者是管理端看板，后者是写操作。

## 六、实现步骤（可复现）

已完成的顺序，也是从零重做时的顺序：

1. **工程骨架**：`app.json` 注册 6 页 + 4 tab、`app.wxss` 抄视觉基线、`project.config.json` 关 `urlCheck`；
2. **契约镜像**：写 `tools/sync-contract.mjs`，`--check` 断言与 `shared/endpoints.js` 一致；
3. **请求层**：`utils/request.js`（token 注入 / 解包 / 1002 清态）+ `utils/config.js` 单点地址；
4. **业务层**：`utils/api.js` 在线优先、`code -1` 时降级；`utils/local-store.js` 快照分页/筛选/排序与后端同语义；
5. **快照导出**：`tools/export-snapshot.mjs` 从真实接口导出，保留 `assets/` 本地图映射；
6. **组件**：`state-view`（loading/empty/error 三态）、`item-card`（grid/row 两版式，事件名 `open`/`action`）；
7. **页面**：首页 → 项目库 → 详情 → 收藏 → 我的 → 登录，统一用 `state` 驱动，不靠「有没有数据」猜状态；
8. **自检**：`tools/check-mp.mjs` 静态检查 + `tools/sim-mp.mjs` 运行时仿真（在线/离线两轮）。

```bash
cd miniprogram
node tools/sync-contract.mjs --check   # 契约不漂移
node tools/export-snapshot.mjs         # 后端已启动时刷新离线快照
node tools/check-mp.mjs                # 静态自检：四件套/语法/标签/事件/资源/体积
node tools/sim-mp.mjs                  # 在线模式 36 项断言
node tools/sim-mp.mjs --offline        # 离线降级 10 项断言
```

## 七、验收标准

### A. 机器可验（提交前必须全绿）

| # | 命令 | 期望 |
|---|---|---|
| A1 | `node tools/sync-contract.mjs --check` | `契约一致`，退出码 0 |
| A2 | `node tools/check-mp.mjs` | 6 个页面 / 4 项 tab / 主包 ≈0.78MB / `全部通过` |
| A3 | `node tools/sim-mp.mjs` | `36 通过 / 0 失败` |
| A4 | `node tools/sim-mp.mjs --offline` | `10 通过 / 0 失败` |
| A5 | 开发者工具自动化（`cli auto --auto-port 9420` + 官方 `miniprogram-automator`） | 17 项断言全过：首页/项目库/搜索/详情 ready、登录后续做收藏、收藏页有数据、我的已登录、控制台 0 error |

A2 覆盖：页面四件套齐全、JSON 可解析、JS 语法、WXSS 括号、WXML 标签闭合、
**WXML 绑定的事件在页面里真存在**、`usingComponents` 与 tabBar 图标与快照图片均存在、单包 ≤ 2MB。

### B. 开发者工具人工核对（照着点一遍）

> 仓库根的 `docs/mp-shots/` 已存 8 张模拟器截图，可作为「能编译、能点、样式不出框」的证据，
> 截图由 A5 的自动化脚本产出，非手工摆拍。

| # | 操作 | 通过标准 |
|---|---|---|
| B1 | 导入项目 → 编译 | 控制台 0 error；首页出现题头、8 个项目计数、4 个门类 chip |
| B2 | 首页搜索「苏绣」 | 跳项目库，结果 1 条，概览显示「共 1 个项目 · 「苏绣」」 |
| B3 | 项目库点「传统戏剧」 | 2 条；再点一次取消筛选 |
| B4 | 切「浏览最多」 | 首条为苏绣（143 次浏览） |
| B5 | 项目库上拉到底 | 显示「已经到底了」，不重复追加、不闪回第 1 页 |
| B6 | 点任一卡片 | 详情页图集可左右滑、图注与 `1/3` 计数正确、正文分两段、时间轴有节点 |
| B7 | 未登录点「☆ 收藏」 | 跳登录页；用 `admin/123456` 登录后自动返回，收藏变「★ 已收藏」且计数 +1 |
| B8 | 收藏 tab | 出现该项目；点「取消」→ 二次确认 → 从列表消失 |
| B9 | 我的 | 昵称「展馆管理员」、角色「管理员」、收藏数、收录项目 8、门类 4 |
| B10 | 关掉后端（Ctrl+C）→ 我的 → 重新检测 | 徽标变「离线示例」；首页/项目库仍可浏览，详情不渲染播放器；收藏提示「已存本机」 |
| B11 | 离线时进收藏 | 列表来源为本机 storage，页脚注明「恢复在线后以服务器数据为准」 |
| B12 | 重新启动后端 → 重新检测 | 徽标回到「在线数据」，收藏以服务器为准 |

### C. 答辩口径（可能被问到的三点）

1. **为什么不直接用 uni-app 编译成小程序？** 已有 `mobile/` 是 uni-app；小程序单独用原生写，是为了演示
   「同一份接口契约 + 同一套账号体系」可以被不同技术栈复用，而且原生体积更小（0.78MB vs uni-app 运行时）。
2. **离线快照是不是假数据？** 不是，`data/snapshot.js` 由 `tools/export-snapshot.mjs` 从真实接口导出，
   文件头记录了导出时间与源接口，字段与 `GET /api/items/:id` 一致。
3. **契约怎么保证不漂移？** `sync-contract.mjs --check` 做逐字比对，只允许 ESM→CJS 两行差异，可挂 CI。

## 八、已知限制

- 真机预览需要**已备案的 HTTPS 域名**，并把域名加入微信公众平台「服务器域名」白名单；
  本地开发用 `localhost` + 关闭域名校验即可，这是微信的硬限制，不是本项目能绕过的。
- 小程序不保存密码，也未接 `wx.login` / `openid` 静默登录——账号体系沿用课程的 `username/password`，
  若要做微信一键登录，需要在后端加 `code2session` 接口并绑定 `openid`。
- 离线快照不含视频文件（视频留在服务器），离线详情页不渲染播放器，这是为控制主包体积做的取舍。

## 九、目录速查

```
miniprogram/
├─ app.js / app.json / app.wxss        全局入口、路由与 tabBar、视觉基线
├─ project.config.json                 工具配置（appid、打包忽略 tools/）
├─ utils/
│  ├─ config.js    地址与超时（改地址只改这里）
│  ├─ contract.js  契约镜像（生成物，勿手改）
│  ├─ request.js   wx.request → axios 同形
│  ├─ api.js       在线优先 + 离线降级
│  ├─ local-store.js  快照分页/筛选/排序 + 本机收藏
│  ├─ session.js   登录态
│  └─ view.js / format.js  展示派生
├─ components/
│  ├─ state-view/  loading / empty / error
│  └─ item-card/   grid / row 两版式
├─ pages/          index / items / item / favorites / profile / login
├─ data/snapshot.js    离线快照（导出物）
├─ assets/         covers / gallery / tabbar（随包 JPG，679KB）
└─ tools/
   ├─ sync-contract.mjs    契约镜像 + 校验
   ├─ export-snapshot.mjs  快照导出
   ├─ check-mp.mjs         静态自检
   └─ sim-mp.mjs           运行时仿真测试
```

## 十、验收截图（`../docs/mp-shots/`）

| 文件 | 内容 | 断言要点 |
|---|---|---|
| `01-index.png` | 首页 | 题头、8 项目 / 4 门类、搜索、门类 chip、浏览最多 3 张、最近更新 |
| `02-items.png` | 项目库 | 双列卡片、门类筛选条、排序胶囊、共 8 个项目 |
| `03-items-search.png` | 关键词检索 | 搜索「苏绣」命中 1 条 |
| `04-item.png` | 详情（未登录） | 图集 + `1/3`、信息卡、正文、底部「☆ 收藏」 |
| `05-login.png` | 登录页 | 演示账号一键填入、品牌区 |
| `06-item-favorited.png` | 详情（登录后自动续做） | 底部变「★ 已收藏」 |
| `07-favorites.png` | 收藏页 | 账号收藏 1 条，带「取消」 |
| `08-profile.png` | 我的 | 展馆管理员 / @admin / 1 收藏 / 8 项目 / 4 门类 |
