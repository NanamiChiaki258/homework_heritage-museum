<script setup>
const year = new Date().getFullYear();
</script>

<template>
  <footer class="ft">
    <div class="shell ft__inner">
      <div class="ft__brand">
        <span class="ft__seal">遗</span>
        <div>
          <strong>非遗·迹</strong>
          <p>把非遗记忆搬进屏幕的本地数字展馆。项目图文、图集与讲解短片均来自课程作业期间的 AIGC 生成与人工校订。</p>
        </div>
      </div>

      <div class="ft__col">
        <h4>浏览</h4>
        <RouterLink to="/items">全部项目</RouterLink>
        <RouterLink to="/items?sort=hot">浏览最多</RouterLink>
        <RouterLink to="/favorites">我的收藏</RouterLink>
        <RouterLink to="/about">关于展馆</RouterLink>
      </div>

      <div class="ft__col">
        <h4>数据与规范</h4>
        <span>数据接口：16 业务接口 + 1 健康检查</span>
        <span>图片格式：WebP　视频：H.264 MP4</span>
        <span>鉴权：JWT（8 小时）同一账号两端通用</span>
      </div>
    </div>

    <div class="shell ft__bottom">
      <span>© {{ year }} 非遗·迹 数字展馆 · 网页前端技术综合大作业</span>
      <span>Vue 3 · Vite · Element Plus · Express · SQLite</span>
    </div>
  </footer>
</template>

<style scoped>
.ft {
  margin-top: clamp(48px, 6vw, 88px);
  padding-top: clamp(36px, 4vw, 56px);
  background: linear-gradient(180deg, rgba(242, 236, 226, 0.5), rgba(242, 236, 226, 0.95));
  border-top: 1px solid var(--line);
}

.ft__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.7fr) minmax(0, 1fr);
  gap: clamp(24px, 4vw, 64px);
  padding-bottom: 36px;
}

.ft__brand { display: flex; gap: 14px; }

.ft__seal {
  flex: none;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: var(--brand);
  color: #f7efe3;
  font-family: var(--font-serif);
  font-size: 18px;
}

.ft__brand strong {
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 0.12em;
  color: var(--brand-deep);
}

.ft__brand p {
  margin: 8px 0 0;
  max-width: 46ch;
  font-size: 13px;
  line-height: 1.9;
  color: var(--ink-3);
}

.ft__col { display: grid; align-content: start; gap: 10px; }

.ft__col h4 {
  margin: 0 0 2px;
  font-size: 12px;
  letter-spacing: 0.24em;
  color: var(--gold);
  font-weight: 600;
}

.ft__col a,
.ft__col span {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.7;
}

.ft__col a:hover { color: var(--brand); }

.ft__bottom {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 0 26px;
  border-top: 1px solid var(--line);
  font-size: 12px;
  color: var(--ink-3);
}

@media (max-width: 1280px) {
  .ft__inner { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
  .ft__col:last-child { grid-column: 1 / -1; }
}
</style>
