<script setup>
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { favoriteApi } from '@/api';
import { isLoggedIn, loadFavorites, openLogin, session, toggleFavorite } from '@/stores/session';

const router = useRouter();

const rows = ref([]);
const loading = ref(false);

const count = computed(() => rows.value.length);

async function fetchMine() {
  if (!isLoggedIn.value) {
    rows.value = [];
    return;
  }
  loading.value = true;
  try {
    const data = await favoriteApi.mine();
    rows.value = data || [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => session.token,
  () => fetchMine(),
  { immediate: true }
);

async function cancel(row) {
  const res = await toggleFavorite(row.item_id);
  if (res && !res.favorited) {
    rows.value = rows.value.filter((r) => r.item_id !== row.item_id);
    await loadFavorites(true);
    ElMessage.success('已取消收藏');
  }
}

function goDetail(row) {
  router.push(`/items/${row.item_id}`);
}

function formatDate(s) {
  return String(s || '').slice(0, 10);
}
</script>

<template>
  <div class="fav">
    <div class="shell">
      <div class="page-head">
        <span class="eyebrow">Favorites</span>
        <h1 class="page-title">我的收藏</h1>
        <p class="page-desc">
          收藏与移动端共用同一份明细：在手机上加的收藏，这里能看到；这里取消，手机端同步消失。
        </p>
      </div>

      <!-- 未登录 -->
      <section v-if="!isLoggedIn" class="gate card">
        <el-icon class="gate__icon"><Star /></el-icon>
        <h2>登录后查看收藏</h2>
        <p>
          浏览项目无需登录；收藏属于账号数据，需要登录才能写入。演示账号
          <code>visitor / 123456</code>。
        </p>
        <el-button type="primary" size="large" round @click="openLogin('登录后可查看你的收藏')">
          立即登录
        </el-button>
      </section>

      <!-- 已登录 -->
      <template v-else>
        <div class="toolbar">
          <span>共 <strong>{{ count }}</strong> 个项目</span>
          <div class="toolbar__right">
            <el-button text @click="fetchMine">刷新</el-button>
            <el-button text @click="router.push('/items')">继续浏览</el-button>
          </div>
        </div>

        <div v-if="loading" class="rows">
          <div v-for="n in 3" :key="n" class="row row--ph" />
        </div>

        <el-empty v-else-if="!rows.length" description="还没有收藏任何项目">
          <el-button type="primary" round @click="router.push('/items')">去项目库逛逛</el-button>
        </el-empty>

        <ul v-else class="rows">
          <li v-for="r in rows" :key="r.item_id" class="row" @click="goDetail(r)">
            <img class="row__cover" :src="r.cover_url" :alt="r.title" loading="lazy" />
            <div class="row__body">
              <div class="row__tags">
                <span class="tag">{{ r.category_name }}</span>
                <span class="tag tag--ghost">{{ r.heritage_level }}</span>
              </div>
              <h3>{{ r.title }}</h3>
              <p>{{ r.summary }}</p>
              <div class="row__meta">
                <span>{{ r.region }}</span>
                <span class="meta-dot">收藏于 {{ formatDate(r.created_at) }}</span>
              </div>
            </div>
            <div class="row__ops" @click.stop>
              <el-button round @click="goDetail(r)">查看</el-button>
              <el-button round plain @click="cancel(r)">取消收藏</el-button>
            </div>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<style scoped>
.gate {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: clamp(36px, 5vw, 64px) 24px;
  text-align: center;
  margin-bottom: 40px;
}

.gate__icon {
  font-size: 34px;
  color: var(--gold);
  margin-bottom: 6px;
}

.gate h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
  color: var(--brand-deep);
}

.gate p {
  margin: 6px 0 18px;
  max-width: 44ch;
  font-size: 13.5px;
  line-height: 1.9;
  color: var(--ink-3);
}

.gate code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--brand-soft);
  color: var(--brand);
  font-family: ui-monospace, Menlo, Consolas, monospace;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
  color: var(--ink-3);
}

.toolbar strong { color: var(--brand); font-size: 15px; }

.rows { margin: 0; padding: 0; list-style: none; }

.row {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr) auto;
  gap: 22px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  transition: background 0.2s ease;
}

.row:hover { background: rgba(246, 241, 234, 0.66); }

.row__cover {
  width: 168px;
  height: 112px;
  object-fit: cover;
  border-radius: 10px;
  background: var(--paper-2);
}

.row__tags { display: flex; gap: 8px; margin-bottom: 8px; }

.tag {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--brand);
  color: #fdfaf5;
  font-size: 11.5px;
}

.tag--ghost {
  background: transparent;
  border: 1px solid var(--line-strong);
  color: var(--ink-3);
}

.row__body h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 19px;
  color: var(--brand-deep);
  letter-spacing: 0.02em;
}

.row__body p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--ink-3);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.row__meta {
  margin-top: 8px;
  font-size: 12px;
  color: var(--ink-3);
  display: flex;
  align-items: center;
}

.row__ops { display: flex; gap: 8px; flex: none; }

.row--ph {
  height: 148px;
  border-radius: var(--radius);
  background: linear-gradient(100deg, #f2ece2 30%, #f8f4ec 50%, #f2ece2 70%);
  background-size: 220% 100%;
  animation: shimmer 1.4s linear infinite;
  border-bottom: 0;
}

@keyframes shimmer {
  from { background-position: 120% 0; }
  to { background-position: -120% 0; }
}

@media (max-width: 1280px) {
  .row { grid-template-columns: 128px minmax(0, 1fr); }
  .row__cover { width: 128px; height: 88px; }
  .row__ops { grid-column: 2 / 3; justify-self: start; }
}
</style>
