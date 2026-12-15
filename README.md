# 《非遗·迹》本地非遗数字展馆

网页前端技术综合大作业 · AIGC 驱动的跨平台交互应用
学号 2420505247 · 万轩岩

- Git 仓库地址：https://github.com/NanamiChiaki258/homework_heritage-museum
- 主要分支：`main`（完整提交记录随仓库公开，可直接 `git clone` 后按第三节启动）

---

## 一、项目简介

把一座城市的非遗记忆搬进屏幕，四端分工：

- **PC 管理端 `admin/`**：内容生产（建档、图集、历史沿革、发布审核、数据看板）
- **移动端 `mobile/`**：随身浏览（检索、详情、时间轴、讲解短片、收藏），uni-app 项目，HBuilderX 直接打开即可运行
- **PC 门户 `portal/`**：公开陈列（首页、项目库、详情、收藏、关于），面向观众的消费端
- **微信小程序 `miniprogram/`**：微信内即用（首页、项目库、详情、收藏、我的、登录），原生小程序，负责扫码直达与转发

四端共用同一套 RESTful 接口、同一份 SQLite 数据与同一个账号体系。

- 后端：Express + SQLite（开发态）/ MySQL 8（生产态，DDL 已备）
- PC 端：Vue 3 + Element Plus + Vite + Vue Router（管理端另用 Pinia）
- 移动端：uni-app（Vue 3）
- 小程序：原生微信小程序（WXML / WXSS / JS）
- 共用层：`shared/http.js`（请求封装）与 `shared/endpoints.js`（接口契约），管理端与门户直接引用，
  小程序由 `miniprogram/tools/sync-contract.mjs` 镜像为 `utils/contract.js` 并做一致性校验
- 素材：全部由 AIGC 生成，统一转 WebP，台账见 `server/docs/prompts.md`

## 二、目录结构

```
heritage-museum/
├─ server/     Express 后端（含 DDL、种子数据、素材脚本）
├─ admin/      PC 管理端（内容生产，5173）
├─ portal/     PC 门户（公开陈列，5175）
├─ mobile/     移动端（HBuilderX 项目结构）
├─ miniprogram/ 微信小程序（微信开发者工具导入本目录）
├─ shared/     多端共用的请求封装与接口契约
└─ docs/       7 份交付文档（docx）、门户截图与生成脚本
```

## 三、启动步骤

### 1. 后端（必须先启动）

```bash
cd server
npm install
node sql/seed.js      # 首次：建表 + 写入 4 个门类 / 8 个项目 / 2 个账号
npm start             # http://localhost:3000
```

健康检查：`curl http://localhost:3000/api/health`

### 2. PC 管理端

```bash
cd admin
npm install
npm run dev           # http://localhost:5173
npm run build         # 打包产物在 admin/dist
```

### 3. PC 门户

```bash
cd portal
npm install
npm run dev           # http://localhost:5175
npm run preview       # 生产包预览 http://localhost:4174（先 npm run build）
```

门户的页面结构、复用方式、响应式断点与验收清单见 `portal/README.md`。

### 4. 移动端

用 HBuilderX 打开 `mobile/` 目录 → 运行到浏览器（H5）或运行到微信开发者工具。

> 也可直接用命令行（需 HBuilderX 已安装并配置 cli）：`cli open --project mobile`

### 5. 微信小程序

微信开发者工具 → 导入项目 → 选 `miniprogram/` 目录 → AppID 填自己的测试号
（`project.config.json` 里预置的是本地测试号，可直接替换）→ 详情 → 本地设置 → 勾选
**不校验合法域名**（`localhost` 必须）→ 编译。

提交前跑自检（不需要登录开发者工具）：

```bash
cd miniprogram
node tools/sync-contract.mjs --check   # 接口契约与 shared/endpoints.js 一致
node tools/check-mp.mjs                # 静态自检：四件套 / 语法 / 标签闭合 / 事件绑定 / 体积
node tools/sim-mp.mjs                  # 运行时仿真：在线 36 项断言
node tools/sim-mp.mjs --offline        # 运行时仿真：离线降级 10 项断言
```

页面结构、复用方式、登录与同步策略、验收清单见 `miniprogram/README.md`。

## 四、演示账号

| 账号 | 密码 | 角色 | 能做什么 |
|---|---|---|---|
| admin | 123456 | 管理员 | 全部写操作、统计看板、上传（管理端） |
| visitor | 123456 | 普通用户 | 浏览、收藏（门户 / 移动端） |

## 五、接口一览（16 个业务接口 + 1 个健康检查）

```
GET    /api/health                 健康检查
POST   /api/auth/login             登录
GET    /api/auth/profile           当前用户
GET    /api/categories             门类列表
POST   /api/categories             新增门类（管理员）
PUT    /api/categories/:id         编辑门类（管理员）
DELETE /api/categories/:id         删除门类（管理员）
GET    /api/items                  项目分页列表（page/pageSize/keyword/categoryId/status）
GET    /api/items/:id              项目详情（含图集、时间轴、收藏态）
POST   /api/items                  新建项目（管理员，事务）
PUT    /api/items/:id              更新项目（管理员，图集时间轴全量替换）
PATCH  /api/items/:id/status       发布 / 下架（管理员）
DELETE /api/items/:id              删除项目（管理员，级联）
POST   /api/favorites/toggle       收藏切换（登录）
GET    /api/favorites/mine         我的收藏（登录）
GET    /api/stats/overview         看板统计（管理员）
POST   /api/upload/image           图片上传（管理员，白名单 5MB）
```

统一响应体：`{ code, message, data }`，`code=0` 表示成功。

**限流**：登录 10 次 / 5 分钟 / IP，其余业务接口 120 次 / 分钟 / IP，超限返回 HTTP 429 + `code=1007`
（`server/src/middleware/rateLimit.js`，固定窗口计数，`/api/health` 不限流）。

## 五之二、编码规范（.lingma/rules）

通义灵码规则文件放在 `.lingma/rules/`，四个文件分别约束项目总则、后端、前端、素材与文档：

| 文件 | 约束范围 |
|---|---|
| `00-project.mdc` | 技术栈、目录职责、命名、Git 约定、禁止项 |
| `10-backend.mdc` | 分层铁律、参数化查询、错误码表、鉴权与限流基线 |
| `20-frontend.mdc` | 多端共用接口、响应约定、PC / 门户 / uni-app / 小程序编码规范 |
| `30-assets-docs.mdc` | AIGC 台账六要素、风格统一、压缩格式、文档生成流程 |

## 六、常见问题

1. **移动端出现「网络异常，请检查后端地址」**
   后端未启动，或真机调试时 `mobile/common/config.js` 里的 `BASE_URL` 仍是 localhost。
   真机请改为电脑局域网 IP，如 `http://192.168.1.10:3000`，并保证同一 Wi-Fi。

2. **微信开发者工具里请求失败**
   开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」。

3. **小程序提示「不存在此 AppID」/「需要重新登录」**
   新版开发者工具已不支持无 AppID（`touristappid`）模式：先在工具里扫码登录，
   再把 `project.config.json` 的 `appid` 换成自己的 AppID 或「测试号」。
   真机预览另需已备案的 HTTPS 域名，并加入公众平台「服务器域名」白名单。

4. **想切换到 MySQL**
   执行 `server/sql/schema.mysql.sql`，然后把 `server/src/db.js` 换成 `mysql2` 连接池实现，
   其余 service 层 SQL 已按标准方言书写，只需把 `@named` 参数改成 `?` 占位。

5. **图片 404**
   素材在 `server/uploads/`，需执行过 `node scripts/build-assets.js`；原始生成图在 `uploads/_raw`。

## 七、素材与合规

- 全部图片/视频为 AIGC 生成。64 张 AI 图片已在右下角统一叠加「AI 生成」深色胶囊角标（金色四角星 + 暖白字，位置与尺寸按短边等比，`server/scripts/watermark-ai.js`），移动端另附文字说明。
- 角标脚本可重跑：`cd server && node scripts/watermark-ai.js`；`--verify` 校验 64 张哈希与 `server/docs/watermark-manifest.json` 一致；`--force` 强制重打。原始备份留在 `.tmp-wm/backup/`（不进提交）。
- 小程序 tabBar 图标（8 个）为项目内自绘，不属于 AIGC 图片，不加角标。
- 提示词、工具、时间、文件 SHA-256 记录：`server/docs/prompts.md`（引擎未开放 seed，用文件哈希保证可追溯）
- 授权与依赖声明：见交付文档《素材来源与授权清单》
- 非遗事实字段请在提交前按本地官方名录复核。

## 八、提交物清单

| 文件 | 说明 |
|---|---|
| `2420505247_万轩岩_需求与设计说明书.docx` | 含功能清单、表结构、接口清单、原型说明、分工与进度 |
| `2420505247_万轩岩_接口自测报告.docx` | 27 条接口用例 + 五项安全检查 + 限流实测 + 真实请求响应 |
| `2420505247_万轩岩_测试报告.docx` | 134 条用例统计（全部通过）、兼容性、7 条缺陷与修复 |
| `2420505247_万轩岩_素材来源与授权清单.docx` | 26 类媒体文件的来源、处理与授权（含 64 张图统一 AI 角标说明） |
| `2420505247_万轩岩_AI使用声明.docx` | 各环节 AI 使用记录（含图片标识与仓库初始化）、人工修改与诚信声明 |
