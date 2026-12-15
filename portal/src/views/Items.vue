<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { categoryApi, itemApi } from '@/api';
import ItemCard from '@/components/ItemCard.vue';

const route = useRoute();
const router = useRouter();

const categories = ref([]);
const list = ref([]);
const total = ref(0);
const loading = ref(true);
const keywordInput = ref('');

const SORTS = [
  { value: 'latest', label: '最近更新' },
  { value: 'hot', label: '浏览最多' }
];

const page = computed(() => Number(route.query.page) || 1);
const pageSize = computed(() => Number(route.query.pageSize) || 8);
const sort = computed(() => (route.query.sort === 'hot' ? 'hot' : 'latest'));
const categoryId = computed(() => (route.query.categoryId ? Number(route.query.categoryId) : 0));
const keyword = computed(() => String(route.query.keyword || ''));

const activeCategory = computed(() => categories.value.find((c) => c.id === categoryId.value) || null);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

async function fetchList() {
  loading.value = true;
  try {
    const data = await itemApi.list({
      status: 1,
      page: page.value,
      pageSize: pageSize.value,
      sort: sort.value,
      keyword: keyword.value || undefined,
      categoryId: categoryId.value || undefined
    });
    list.value = data.list || [];
    total.value = data.total || 0;
  } finally {
    loading.value = false;
  }
}

/** 所有筛选都写进 URL：可刷新、可前进后退、可分享 */
function patchQuery(patch, resetPage = true) {
  const next = { ...route.query, ...patch };
  if (resetPage) delete next.page;
  Object.keys(next).forEach((k) => {
    if (next[k] === undefined || next[k] === '' || next[k] === 0 || next[k] === null) delete next[k];
  });
  router.push({ name: 'items', query: next });
}

watch(
  () => route.query,
  () => {
    keywordInput.value = keyword.value;
    fetchList();
  },
  { immediate: true, deep: true }
);

categoryApi.list(true).then((rows) => {
  categories.value = rows || [];
});

function submitKeyword() {
  patchQuery({ keyword: keywordInput.value.trim() || undefined });
}
</script>

<template>
  <div class="items">
    <div class="shell">
      <div class="page-head">
        <span class="eyebrow">Collection</span>
        <h1 class="page-title">非遗项目库</h1>
        <p class="page-desc">
          全部 {{ total }} 项已发布档案。支持关键词、门类两种筛选与两种排序，均由后端完成查询与分页，
          每页条数可切换。
        </p>
      </div>

      <div class="layout">
        <!-- ---------- 左侧筛选 ---------- -->
        <aside class="side">
          <div class="side__block">
            <h3>门类</h3>
            <ul class="side__list">
              <li>
                <button
                  class="side__item"
                  :class="{ 'is-active': !categoryId }"
                  @click="patchQuery({ categoryId: undefined })"
                >
                  全部门类
                  <span>{{ total }}</span>
                </button>
              </li>
              <li v-for="c in categories" :key="c.id">
                <button
                  class="side__item"
                  :class="{ 'is-active': categoryId === c.id }"
                  @click="patchQuery({ categoryId: c.id })"
                >
                  {{ c.name }}
                  <el-icon><ArrowRight /></el-icon>
                </button>
              </li>
            </ul>
          </div>

          <div class="side__block side__block--tip">
            <h3>说明</h3>
            <p>
              列表仅返回「已发布」状态的项目；待审核与已下架内容只在管理端可见。
              筛选条件写在地址栏里，可直接复制分享。
            </p>
          </div>
        </aside>

        <!-- ---------- 右侧内容 ---------- -->
        <section class="main">
          <div class="bar">
            <div class="bar__search">
              <el-input
                v-model="keywordInput"
                placeholder="按项目名称搜索，如「苏绣」"
                clearable
                size="large"
                @keyup.enter="submitKeyword"
                @clear="submitKeyword"
              >
                <template #prefix><el-icon><Search /></el-icon></template>
                <template #append>
                  <el-button @click="submitKeyword">搜索</el-button>
                </template>
              </el-input>
            </div>

            <div class="bar__sorts">
              <button
                v-for="s in SORTS"
                :key="s.value"
                class="chip"
                :class="{ 'is-active': sort === s.value }"
                @click="patchQuery({ sort: s.value === 'latest' ? undefined : s.value })"
              >
                {{ s.label }}
              </button>
            </div>
          </div>

          <div class="summary">
            <span>
              <template v-if="activeCategory">门类：{{ activeCategory.name }} · </template>
              <template v-if="keyword">关键词：{{ keyword }} · </template>
              共 {{ total }} 项
            </span>
            <button
              v-if="keyword || categoryId || sort === 'hot'"
              class="summary__clear"
              @click="router.push({ name: 'items' })"
            >
              清空筛选
            </button>
          </div>

          <div v-if="loading" class="grid">
            <div v-for="n in pageSize" :key="n" class="ph" />
          </div>

          <template v-else-if="list.length">
            <div class="grid">
              <ItemCard v-for="it in list" :key="it.id" :item="it" />
            </div>

            <div class="pager">
              <span class="pager__info">第 {{ page }} / {{ pageCount }} 页</span>
              <el-pagination
                background
                :current-page="page"
                :page-size="pageSize"
                :page-sizes="[4, 8, 12]"
                :total="total"
                layout="sizes, prev, pager, next"
                @current-change="(p) => patchQuery({ page: p }, false)"
                @size-change="(s) => patchQuery({ pageSize: s === 8 ? undefined : s })"
              />
            </div>
          </template>

          <el-empty v-else description="没有符合条件的项目">
            <el-button type="primary" round @click="router.push({ name: 'items' })">
              重置筛选
            </el-button>
          </el-empty>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  gap: clamp(24px, 2.6vw, 44px);
  align-items: start;
  padding-bottom: 20px;
}

/* ---------- 侧栏 ---------- */

.side {
  position: sticky;
  top: calc(var(--header-h) + 20px);
  display: grid;
  gap: 20px;
}

.side__block {
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper-3);
}

.side__block h3 {
  margin: 0 0 12px;
  font-size: 12px;
  letter-spacing: 0.24em;
  color: var(--gold);
  font-weight: 600;
}

.side__list { margin: 0; padding: 0; list-style: none; display: grid; gap: 2px; }

.side__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--ink-2);
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  transition: background 0.18s ease, color 0.18s ease;
}

.side__item:hover { background: var(--brand-soft); color: var(--brand-deep); }

.side__item.is-active {
  background: var(--brand);
  color: #fdfaf5;
  font-weight: 600;
}

.side__item span {
  margin-left: auto;
  padding-left: 8px;
  font-size: 12px;
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}
.side__item :deep(svg) { font-size: 12px; opacity: 0.6; }

.side__block--tip p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.85;
  color: var(--ink-3);
}

/* ---------- 主区 ---------- */

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.bar__search { flex: 1 1 auto; max-width: 420px; }
.bar__search :deep(.el-input__wrapper) { border-radius: 10px 0 0 10px; }
.bar__search :deep(.el-input-group__append) {
  border-radius: 0 10px 10px 0;
  background: var(--brand-soft);
  color: var(--brand);
}

.bar__sorts { display: flex; gap: 8px; flex: none; }

.summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
  color: var(--ink-3);
}

.summary__clear {
  border: 0;
  background: transparent;
  color: var(--brand);
  font-size: 13px;
  cursor: pointer;
}

.summary__clear:hover { text-decoration: underline; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: clamp(16px, 1.5vw, 22px);
}

.ph {
  aspect-ratio: 4 / 3.35;
  border-radius: var(--radius);
  background: linear-gradient(100deg, #f2ece2 30%, #f8f4ec 50%, #f2ece2 70%);
  background-size: 220% 100%;
  animation: shimmer 1.4s linear infinite;
}

@keyframes shimmer {
  from { background-position: 120% 0; }
  to { background-position: -120% 0; }
}

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

.pager__info { font-size: 13px; color: var(--ink-3); }

/* ---------- 响应式：窄屏侧栏转顶部横排 ---------- */

@media (max-width: 1366px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .side {
    position: static;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .side__block--tip { display: none; }
  .side__list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .side__item {
    width: auto;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    padding: 7px 14px;
    font-size: 13px;
  }
  .side__item span, .side__item :deep(svg) { display: none; }
  .bar { flex-wrap: wrap; }
  .bar__search { max-width: none; flex: 1 1 260px; }
}
</style>
