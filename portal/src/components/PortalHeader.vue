<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { displayName, isLoggedIn, logout, openLogin, roleLabel, session } from '@/stores/session';

const router = useRouter();
const route = useRoute();

const NAV = [
  { name: 'home', label: '首页', to: '/' },
  { name: 'items', label: '项目库', to: '/items' },
  { name: 'favorites', label: '我的收藏', to: '/favorites' },
  { name: 'about', label: '关于展馆', to: '/about' }
];

const keyword = ref(String(route.query.keyword || ''));
const scrolled = ref(false);

const favCount = computed(() => session.favorites.size);

// 路由变化时同步搜索框（从首页搜索跳转到项目库后保持一致）
watch(
  () => route.query.keyword,
  (v) => {
    if (route.name === 'items') keyword.value = String(v || '');
  }
);

function onScroll() {
  scrolled.value = window.scrollY > 8;
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});
onUnmounted(() => window.removeEventListener('scroll', onScroll));

function submitSearch() {
  const kw = keyword.value.trim();
  router.push({ name: 'items', query: kw ? { keyword: kw } : {} });
}

function goFavorites() {
  if (!isLoggedIn.value) {
    openLogin('登录后可查看你的收藏');
    return;
  }
  router.push('/favorites');
}

function onCommand(cmd) {
  if (cmd === 'logout') {
    logout();
    ElMessage.success('已退出登录');
    if (route.name === 'favorites') router.push('/');
  }
  if (cmd === 'admin') window.open('http://localhost:5173/', '_blank');
}
</script>

<template>
  <header class="hd" :class="{ 'is-scrolled': scrolled }">
    <div class="shell hd__inner">
      <RouterLink to="/" class="brand" aria-label="非遗·迹 首页">
        <span class="brand__seal">遗</span>
        <span class="brand__text">
          <strong>非遗·迹</strong>
          <small>HERITAGE MUSEUM</small>
        </span>
      </RouterLink>

      <nav class="nav">
        <button
          v-for="n in NAV"
          :key="n.name"
          class="nav__item"
          :class="{ 'is-active': route.name === n.name || (n.name === 'items' && route.name === 'item-detail') }"
          @click="n.name === 'favorites' ? goFavorites() : router.push(n.to)"
        >
          {{ n.label }}
          <span v-if="n.name === 'favorites' && favCount" class="nav__badge">{{ favCount }}</span>
        </button>
      </nav>

      <div class="hd__right">
        <div class="search">
          <el-input
            v-model="keyword"
            placeholder="搜索项目、技艺、地区"
            clearable
            @keyup.enter="submitSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>

        <template v-if="isLoggedIn">
          <el-dropdown trigger="click" @command="onCommand">
            <button class="user">
              <span class="user__avatar">{{ displayName.slice(0, 1) }}</span>
              <span class="user__name">{{ displayName }}</span>
              <el-icon class="user__caret"><CaretBottom /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>当前角色：{{ roleLabel }}</el-dropdown-item>
                <el-dropdown-item command="admin" divided>进入管理端</el-dropdown-item>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <el-button v-else class="hd__login" text @click="openLogin('登录后可收藏项目、同步两端')">
          登录
        </el-button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.hd {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--header-h);
  background: rgba(250, 247, 242, 0.82);
  backdrop-filter: saturate(1.4) blur(14px);
  border-bottom: 1px solid transparent;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}

.hd.is-scrolled {
  border-bottom-color: var(--line);
  box-shadow: 0 8px 30px -24px rgba(60, 46, 36, 0.5);
  background: rgba(250, 247, 242, 0.94);
}

.hd__inner {
  height: var(--header-h);
  display: flex;
  align-items: center;
  gap: clamp(16px, 2.4vw, 48px);
}

/* ---------- 品牌 ---------- */

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  flex: none;
}

.brand__seal {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: linear-gradient(160deg, #7a5a40, #4a3423);
  color: #f7efe3;
  font-family: var(--font-serif);
  font-size: 20px;
  letter-spacing: 0;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18), 0 6px 16px -10px rgba(59, 42, 29, 0.9);
}

.brand__text { display: grid; line-height: 1.1; }

.brand__text strong {
  font-family: var(--font-serif);
  font-size: 19px;
  letter-spacing: 0.12em;
  color: var(--brand-deep);
}

.brand__text small {
  margin-top: 4px;
  font-size: 9px;
  letter-spacing: 0.26em;
  color: var(--ink-3);
}

/* ---------- 导航 ---------- */

.nav {
  display: flex;
  align-items: center;
  gap: clamp(6px, 1vw, 16px);
  flex: 1 1 auto;
  min-width: 0;
}

.nav__item {
  position: relative;
  height: 34px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--ink-2);
  font-size: 14.5px;
  letter-spacing: 0.04em;
  cursor: pointer;
  border-radius: 8px;
  transition: color 0.18s ease, background 0.18s ease;
  white-space: nowrap;
}

.nav__item:hover { color: var(--brand); background: rgba(107, 79, 58, 0.06); }

.nav__item.is-active { color: var(--brand-deep); font-weight: 600; }

.nav__item.is-active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 2px;
  height: 2px;
  border-radius: 2px;
  background: var(--gold);
}

.nav__badge {
  display: inline-grid;
  place-items: center;
  min-width: 17px;
  height: 17px;
  margin-left: 5px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--brand);
  color: #fdfaf5;
  font-size: 11px;
  line-height: 1;
  vertical-align: 1px;
}

/* ---------- 右侧 ---------- */

.hd__right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
}

.search { width: clamp(180px, 19vw, 300px); }

.search :deep(.el-input__wrapper) {
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  padding-left: 14px;
}

.search :deep(.el-input__inner) { font-size: 13.5px; }

.hd__login {
  height: 36px;
  padding: 0 18px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  color: var(--brand);
  font-size: 14px;
}

.hd__login:hover { background: var(--brand-soft); color: var(--brand-deep); }

.user {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 12px 0 4px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  color: var(--ink-2);
  font-size: 13.5px;
}

.user:hover { border-color: var(--line-strong); }

.user__avatar {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--brand);
  color: #fdfaf5;
  font-size: 13px;
}

.user__caret { color: var(--ink-3); font-size: 12px; }

/* ---------- 响应式 ---------- */

@media (max-width: 1366px) {
  .brand__text small { display: none; }
  .nav { gap: 2px; }
  .nav__item { padding: 0 9px; font-size: 14px; }
  .search { width: clamp(160px, 16vw, 220px); }
}

@media (max-width: 1120px) {
  .search { display: none; }
  .user__name { display: none; }
}
</style>
