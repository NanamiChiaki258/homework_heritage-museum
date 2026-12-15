<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { categoryApi, itemApi } from '@/api';
import ItemCard from '@/components/ItemCard.vue';
import SectionHead from '@/components/SectionHead.vue';

const router = useRouter();

const loading = ref(true);
const categories = ref([]);
const items = ref([]);
const total = ref(0);

/** 首页只取一次「已发布 + 按浏览量」列表，其余指标在本地聚合，避免为门户新增统计接口 */
onMounted(async () => {
  try {
    const [cats, page] = await Promise.all([
      categoryApi.list(true),
      itemApi.list({ status: 1, pageSize: 100, sort: 'hot' })
    ]);
    categories.value = cats || [];
    items.value = (page && page.list) || [];
    total.value = (page && page.total) || 0;
  } finally {
    loading.value = false;
  }
});

const sum = (arr, key) => arr.reduce((n, it) => n + (Number(it[key]) || 0), 0);

const stats = computed(() => [
  { label: '收录项目', value: total.value, unit: '项' },
  { label: '非遗门类', value: categories.value.length, unit: '类' },
  { label: '累计浏览', value: sum(items.value, 'view_count'), unit: '次' },
  { label: '累计收藏', value: sum(items.value, 'favorite_count'), unit: '次' }
]);

const featured = computed(() => items.value.slice(0, 4));

const newest = computed(() =>
  [...items.value]
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)) || b.id - a.id)
    .slice(0, 3)
);

const catCount = computed(() => {
  const map = new Map();
  items.value.forEach((it) => {
    map.set(it.category_name, (map.get(it.category_name) || 0) + 1);
  });
  return map;
});

const heroCovers = computed(() => items.value.slice(0, 3));

function toCategory(cat) {
  router.push({ name: 'items', query: { categoryId: cat.id } });
}
</script>

<template>
  <div class="home">
    <!-- ---------- 主视觉 ---------- -->
    <section class="hero paper-grain">
      <div class="shell hero__inner">
        <div class="hero__copy rise">
          <span class="eyebrow">本地非遗数字展馆</span>
          <h1 class="display hero__title">
            让非遗，<br />
            被<span class="hero__em">看见</span>一次
          </h1>
          <p class="hero__desc">
            把散落在地方志、口述与老手艺里的记忆，整理成可检索、可观看、可收藏的数字档案。
            这里收录传统美术、传统技艺、传统戏剧与民俗四类项目，配图集、历史沿革与讲解短片。
          </p>

          <div class="hero__cta">
            <el-button type="primary" size="large" round @click="router.push('/items')">
              进入项目库
              <el-icon class="el-icon--right"><Right /></el-icon>
            </el-button>
            <el-button size="large" round plain @click="router.push('/about')">了解展馆</el-button>
          </div>

          <dl class="hero__stats">
            <div v-for="s in stats" :key="s.label">
              <dt>{{ s.value }}<em>{{ s.unit }}</em></dt>
              <dd>{{ s.label }}</dd>
            </div>
          </dl>
        </div>

        <div class="hero__media rise" :class="{ 'is-loading': loading }">
          <figure class="mosaic mosaic--main" v-if="heroCovers[0]">
            <img :src="heroCovers[0].cover_url" :alt="heroCovers[0].title" />
            <figcaption>
              <strong>{{ heroCovers[0].title }}</strong>
              <span>{{ heroCovers[0].region }}</span>
            </figcaption>
          </figure>
          <div class="mosaic-col">
            <figure class="mosaic" v-if="heroCovers[1]">
              <img :src="heroCovers[1].cover_url" :alt="heroCovers[1].title" />
              <figcaption><strong>{{ heroCovers[1].title }}</strong></figcaption>
            </figure>
            <figure class="mosaic" v-if="heroCovers[2]">
              <img :src="heroCovers[2].cover_url" :alt="heroCovers[2].title" />
              <figcaption><strong>{{ heroCovers[2].title }}</strong></figcaption>
            </figure>
          </div>
          <span class="hero__seal">非遗<br />档案</span>
        </div>
      </div>
    </section>

    <!-- ---------- 门类 ---------- -->
    <section class="section">
      <div class="shell">
        <SectionHead
          eyebrow="Categories"
          title="按门类进入"
          desc="四类非遗项目，每类下按入选年份与流布地区归档"
        >
          <RouterLink class="more-link" to="/items">
            全部项目 <el-icon><ArrowRight /></el-icon>
          </RouterLink>
        </SectionHead>

        <div class="cats">
          <button
            v-for="(c, i) in categories"
            :key="c.id"
            class="cat"
            :class="{ 'rise': !loading }"
            :style="{ animationDelay: i * 60 + 'ms' }"
            @click="toCategory(c)"
          >
            <span class="cat__index">0{{ i + 1 }}</span>
            <span class="cat__name">{{ c.name }}</span>
            <span class="cat__count">{{ catCount.get(c.name) || 0 }} 个项目</span>
            <el-icon class="cat__arrow"><ArrowRight /></el-icon>
          </button>
        </div>
      </div>
    </section>

    <!-- ---------- 精选 ---------- -->
    <section class="section section--tint">
      <div class="shell">
        <SectionHead eyebrow="Featured" title="浏览最多的四项" desc="按累计浏览量排序，数据来自项目主表实时聚合">
          <RouterLink class="more-link" :to="{ name: 'items', query: { sort: 'hot' } }">
            更多热门 <el-icon><ArrowRight /></el-icon>
          </RouterLink>
        </SectionHead>

        <div v-if="loading" class="grid">
          <div v-for="n in 4" :key="n" class="ph card" />
        </div>
        <div v-else class="grid">
          <ItemCard v-for="it in featured" :key="it.id" :item="it" />
        </div>
      </div>
    </section>

    <!-- ---------- 最新收录 ---------- -->
    <section class="section">
      <div class="shell newest">
        <div class="newest__intro">
          <span class="eyebrow">Latest</span>
          <h2 class="display">最近更新的档案</h2>
          <p>
            每个项目都包含一句话简介、流布地区、代表性传承人、入选年份，以及图集与历史沿革时间轴；
            部分项目配有数字人讲解短片。
          </p>
          <RouterLink class="more-link" to="/items">
            查看全部 {{ total }} 项 <el-icon><ArrowRight /></el-icon>
          </RouterLink>
        </div>

        <ol class="newest__list">
          <li v-for="it in newest" :key="it.id" @click="router.push(`/items/${it.id}`)">
            <span class="newest__year">{{ it.year || '—' }}</span>
            <div>
              <strong>{{ it.title }}</strong>
              <p>{{ it.summary }}</p>
            </div>
            <span class="newest__cat">{{ it.category_name }}</span>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ---------- 主视觉 ---------- */

.hero {
  position: relative;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
  background:
    radial-gradient(1200px 520px at 78% -8%, rgba(176, 137, 84, 0.16), transparent 62%),
    linear-gradient(180deg, #fbf8f3, #f6f1e8);
}

.hero__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  align-items: center;
  gap: clamp(32px, 4.5vw, 80px);
  padding: clamp(40px, 5vw, 84px) 0 clamp(36px, 4.6vw, 76px);
}

.hero__title {
  margin: 14px 0 0;
  font-size: clamp(38px, 4.4vw, 68px);
  line-height: 1.16;
  letter-spacing: 0.02em;
}

.hero__em {
  /* 半高底色直接画在文字层，避免 z-index:-1 被父背景盖住 */
  color: var(--brand);
  padding: 0 4px;
  background-image: linear-gradient(180deg, transparent 62%, rgba(176, 137, 84, 0.34) 62%);
}

.hero__desc {
  margin: 22px 0 0;
  max-width: 48ch;
  font-size: 15px;
  line-height: 1.95;
  color: var(--ink-2);
  text-wrap: pretty;
}

.hero__cta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 30px;
}

.hero__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin: clamp(30px, 3.4vw, 46px) 0 0;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.hero__stats dt {
  font-family: var(--font-serif);
  font-size: clamp(24px, 2.2vw, 32px);
  color: var(--brand-deep);
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;
}

.hero__stats dt em {
  margin-left: 3px;
  font-size: 12px;
  font-style: normal;
  color: var(--ink-3);
}

.hero__stats dd {
  margin: 4px 0 0;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--ink-3);
}

/* ---------- 拼图 ---------- */

.hero__media {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 16px;
  aspect-ratio: 1 / 0.86;
}

.mosaic {
  position: relative;
  margin: 0;
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  background: var(--paper-2);
}

.mosaic img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.mosaic:hover img { transform: scale(1.04); }

.mosaic figcaption {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 28px 16px 14px;
  background: linear-gradient(180deg, transparent, rgba(30, 24, 19, 0.72));
  color: #f8f2e8;
}

.mosaic figcaption strong {
  font-family: var(--font-serif);
  font-size: 16px;
  letter-spacing: 0.04em;
}

.mosaic figcaption span { font-size: 11.5px; opacity: 0.82; }

.mosaic-col { display: grid; grid-template-rows: 1fr 1fr; gap: 16px; }

.hero__seal {
  position: absolute;
  left: -16px;
  top: -18px;
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(160deg, #8a6446, #4a3423);
  color: #f7efe3;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 1.25;
  text-align: center;
  letter-spacing: 0.08em;
  box-shadow: var(--shadow-md);
  transform: rotate(-4deg);
}

.hero__media.is-loading { opacity: 0.5; }

/* ---------- 门类 ---------- */

.cats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px;
}

.cat {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 24px 22px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper-3);
  cursor: pointer;
  text-align: left;
  transition: all 0.26s ease;
}

.cat:hover {
  border-color: var(--brand);
  box-shadow: var(--shadow-md);
  transform: translateY(-3px);
}

.cat__index {
  font-family: var(--font-serif);
  font-size: 13px;
  color: var(--gold);
  letter-spacing: 0.08em;
}

.cat__name {
  grid-column: 2 / 3;
  font-family: var(--font-serif);
  font-size: 20px;
  color: var(--brand-deep);
  letter-spacing: 0.04em;
}

.cat__count {
  grid-column: 2 / 3;
  margin-top: -6px;
  font-size: 12.5px;
  color: var(--ink-3);
}

.cat__arrow {
  grid-row: 1 / 3;
  grid-column: 3 / 4;
  color: var(--line-strong);
  transition: transform 0.26s ease, color 0.26s ease;
}

.cat:hover .cat__arrow { color: var(--brand); transform: translateX(4px); }

/* ---------- 区块 ---------- */

.section--tint {
  background: linear-gradient(180deg, rgba(242, 236, 226, 0.55), rgba(250, 247, 242, 0.2));
  border-block: 1px solid var(--line);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: clamp(16px, 1.6vw, 24px);
}

.ph {
  aspect-ratio: 4 / 3.35;
  background: linear-gradient(100deg, #f2ece2 30%, #f8f4ec 50%, #f2ece2 70%);
  background-size: 220% 100%;
  animation: shimmer 1.4s linear infinite;
  border-radius: var(--radius);
}

@keyframes shimmer {
  from { background-position: 120% 0; }
  to { background-position: -120% 0; }
}

/* ---------- 最新 ---------- */

.newest {
  display: grid;
  grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.18fr);
  gap: clamp(28px, 4vw, 72px);
  align-items: start;
}

.newest__intro h2 {
  margin: 10px 0 14px;
  font-size: clamp(24px, 2.2vw, 32px);
}

.newest__intro p {
  margin: 0 0 18px;
  max-width: 40ch;
  font-size: 14px;
  line-height: 1.95;
  color: var(--ink-3);
}

.newest__list { margin: 0; padding: 0; list-style: none; display: grid; gap: 2px; }

.newest__list li {
  display: grid;
  grid-template-columns: 62px 1fr auto;
  align-items: center;
  gap: 18px;
  padding: 20px 4px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  transition: background 0.2s ease, padding-left 0.2s ease;
}

.newest__list li:hover { background: rgba(246, 241, 234, 0.8); padding-left: 12px; }

.newest__year {
  font-family: var(--font-serif);
  font-size: 15px;
  color: var(--gold);
  letter-spacing: 0.04em;
}

.newest__list strong {
  font-family: var(--font-serif);
  font-size: 18px;
  color: var(--brand-deep);
  letter-spacing: 0.02em;
}

.newest__list p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--ink-3);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.newest__cat {
  font-size: 12px;
  color: var(--ink-3);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 3px 10px;
  white-space: nowrap;
}

/* ---------- 响应式 ---------- */

@media (max-width: 1440px) {
  .newest { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); }
}

@media (max-width: 1180px) {
  .hero__inner { grid-template-columns: minmax(0, 1fr); }
  .hero__media { aspect-ratio: 16 / 9; max-width: 720px; }
  .hero__seal { display: none; }
  .newest { grid-template-columns: minmax(0, 1fr); }
}
</style>
