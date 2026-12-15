<script setup>
const TECH = [
  { name: 'Vue 3', desc: '组合式 API，页面按路由懒加载' },
  { name: 'Vite 5', desc: '开发代理 /api 与 /uploads，构建产物直接静态托管' },
  { name: 'Element Plus', desc: '表单、分页、图片预览、弹窗；主色对齐品牌色' },
  { name: 'Vue Router 4', desc: 'hash 模式，筛选条件全部落在地址栏' },
  { name: 'Express + SQLite', desc: '与 PC 管理端、移动端共用同一套接口与数据库' },
  { name: 'JWT', desc: '8 小时有效期，同一账号两端通用' }
];

const PAGES = [
  { path: '/', name: '首页', desc: '主视觉、门类入口、浏览最多、最近更新' },
  { path: '/items', name: '项目库', desc: '关键词 + 门类筛选，两种排序，后端分页' },
  { path: '/items/:id', name: '项目详情', desc: '图集灯箱、历史沿革时间轴、讲解短片、收藏' },
  { path: '/favorites', name: '我的收藏', desc: '登录后可见，取消收藏即时同步' },
  { path: '/about', name: '关于展馆', desc: '数据来源、技术栈与支持范围' }
];

const BROWSERS = [
  { name: 'Chrome / Edge', version: '120 及以上', note: '主测环境' },
  { name: 'Firefox', version: '121 及以上', note: '布局与交互一致' },
  { name: 'Safari', version: '17 及以上', note: 'backdrop-filter 降级为纯色' }
];

const RES = [
  { w: '1920 × 1080', note: '四列卡片，主视觉双图拼版' },
  { w: '1600 × 900', note: '四列卡片，留白略收' },
  { w: '1440 × 900', note: '四列 / 三列自适应' },
  { w: '1366 × 768', note: '三列，筛选栏转为顶部横排' },
  { w: '1280 × 720', note: '三列，详情页单列堆叠（最小支持宽度）' }
];
</script>

<template>
  <div class="about">
    <div class="shell">
      <div class="page-head">
        <span class="eyebrow">About</span>
        <h1 class="page-title">关于这座展馆</h1>
        <p class="page-desc">
          「非遗·迹」是网页前端技术综合大作业的作品：一个 PC 管理端负责内容生产，一个移动端负责随身浏览，
          再加这一版 PC 门户负责公开陈列。三端共用一套 Express 接口与同一份 SQLite 数据。
        </p>
      </div>

      <section class="block">
        <h2>为什么再做一个 PC 门户</h2>
        <div class="prose">
          <p>
            管理端解决的是「谁来录、怎么改、发布给谁看」，它的界面服务于效率：表格、表单、批量操作。
            但面向观众的陈列需要另一种语言——大幅图像、留白、可检索的入口，以及不需要登录就能读完的内容。
          </p>
          <p>
            因此本轮交付在现有前端基础上补的是一块「消费端」：不做新的数据模型，也不新增业务接口，
            只把已有的项目、门类、收藏数据换一种叙事方式重新组织，并补齐管理端没有覆盖的公开访问路径。
          </p>
        </div>
      </section>

      <section class="block">
        <h2>页面结构</h2>
        <ul class="pages">
          <li v-for="p in PAGES" :key="p.path">
            <code>{{ p.path }}</code>
            <strong>{{ p.name }}</strong>
            <span>{{ p.desc }}</span>
          </li>
        </ul>
      </section>

      <section class="block">
        <h2>数据与技术</h2>
        <div class="tech">
          <div v-for="t in TECH" :key="t.name">
            <strong>{{ t.name }}</strong>
            <span>{{ t.desc }}</span>
          </div>
        </div>
        <p class="note">
          接口层与请求封装抽到仓库根目录的 <code>shared/</code>：<code>http.js</code> 负责 token、统一响应体解包与
          401 处理，<code>endpoints.js</code> 定义接口清单。管理端与门户引用同一份文件，
          避免两端各自维护导致的参数与错误码口径不一致。
        </p>
      </section>

      <section class="block">
        <h2>支持范围</h2>
        <div class="duo">
          <div>
            <h3>浏览器</h3>
            <ul class="plain">
              <li v-for="b in BROWSERS" :key="b.name">
                <strong>{{ b.name }}</strong>
                <span>{{ b.version }}</span>
                <em>{{ b.note }}</em>
              </li>
            </ul>
          </div>
          <div>
            <h3>桌面分辨率</h3>
            <ul class="plain">
              <li v-for="r in RES" :key="r.w">
                <strong>{{ r.w }}</strong>
                <em>{{ r.note }}</em>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section class="block">
        <h2>素材与声明</h2>
        <div class="prose">
          <p>
            封面、图集与讲解短片为课程作业期间的 AIGC 生成内容，经统一转码（图片 WebP、视频 H.264 MP4）后入库；
            项目名称、门类与历史沿革的描述参考公开的非遗名录资料整理，用于教学演示。
            如需引用其中事实性信息，请以文化和旅游部公布的名录为准。
          </p>
          <p>
            演示账号：<code>visitor / 123456</code>（浏览与收藏）、<code>admin / 123456</code>（进入管理端）。
          </p>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.block {
  padding: clamp(24px, 2.8vw, 38px) 0;
  border-top: 1px solid var(--line);
}

h2 {
  margin: 0 0 16px;
  font-family: var(--font-serif);
  font-size: clamp(20px, 1.7vw, 26px);
  color: var(--brand-deep);
  letter-spacing: 0.04em;
}

h3 {
  margin: 0 0 12px;
  font-size: 12px;
  letter-spacing: 0.22em;
  color: var(--gold);
  font-weight: 600;
}

.prose { max-width: 82ch; }

.prose p {
  margin: 0 0 14px;
  font-size: 14.5px;
  line-height: 2.05;
  color: var(--ink-2);
  text-align: justify;
  text-wrap: pretty;
}

code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--brand-soft);
  color: var(--brand);
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12.5px;
}

.pages { margin: 0; padding: 0; list-style: none; display: grid; gap: 2px; }

.pages li {
  display: grid;
  grid-template-columns: 132px 108px minmax(0, 1fr);
  align-items: baseline;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px dashed var(--line);
}

.pages strong { font-size: 14px; color: var(--brand-deep); }

.pages span { font-size: 13px; color: var(--ink-3); }

.tech {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.tech > div {
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper-3);
}

.tech strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 16px;
  color: var(--brand-deep);
  margin-bottom: 6px;
}

.tech span { font-size: 12.5px; line-height: 1.8; color: var(--ink-3); }

.note {
  margin: 0;
  font-size: 13px;
  line-height: 1.95;
  color: var(--ink-3);
}

.duo {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: clamp(20px, 3vw, 48px);
}

.plain { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }

.plain li {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 13px;
  color: var(--ink-3);
}

.plain strong { color: var(--ink); font-weight: 600; min-width: 108px; }

.plain span { color: var(--ink-2); }

.plain em {
  font-style: normal;
  font-size: 12px;
  color: var(--ink-3);
  margin-left: auto;
  text-align: right;
}

@media (max-width: 1366px) {
  .pages li { grid-template-columns: 120px minmax(0, 1fr); }
  .pages span { grid-column: 1 / -1; }
}
</style>
