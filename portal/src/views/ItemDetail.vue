<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { itemApi } from '@/api';
import ItemCard from '@/components/ItemCard.vue';
import { isFavorited, loadFavorites, openLogin, session, toggleFavorite } from '@/stores/session';

const route = useRoute();
const router = useRouter();

const item = ref(null);
const related = ref([]);
const loading = ref(true);
const notFound = ref(false);
const activeImage = ref(0);
const favBusy = ref(false);
// 未登录时点了收藏：登录成功后自动续做这一步，避免用户再点一次
const pendingFav = ref(false);

const gallery = computed(() => {
  if (!item.value) return [];
  const urls = [item.value.cover_url, ...(item.value.images || []).map((i) => i.url)];
  return [...new Set(urls.filter(Boolean))];
});

const paragraphs = computed(() =>
  String((item.value && item.value.content) || '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
);

const favorited = computed(() => (item.value ? isFavorited(item.value.id) : false));

const metaRows = computed(() => {
  const it = item.value;
  if (!it) return [];
  return [
    { label: '门类', value: it.category_name || '—' },
    { label: '级别', value: it.heritage_level || '—' },
    { label: '流布地区', value: it.region || '—' },
    { label: '代表性传承人', value: it.inheritor || '—' },
    { label: '入选名录', value: it.year ? `${it.year} 年` : '—' }
  ];
});

async function load(id) {
  loading.value = true;
  notFound.value = false;
  activeImage.value = 0;
  try {
    const data = await itemApi.detail(id);
    item.value = data;
    // 详情页顺带拉同门类的热门项目做推荐，失败不影响主内容
    related.value = [];
    if (data && data.category_id) {
      const page = await itemApi
        .list({ status: 1, categoryId: data.category_id, sort: 'hot', pageSize: 5 })
        .catch(() => null);
      related.value = ((page && page.list) || []).filter((r) => r.id !== data.id).slice(0, 4);
    }
  } catch (e) {
    notFound.value = true;
    item.value = null;
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (id) load(id);
  },
  { immediate: true }
);

async function onFav() {
  if (!session.token) {
    pendingFav.value = true;
    openLogin('登录后可收藏，收藏会在 PC 与移动端同步');
    return;
  }
  favBusy.value = true;
  try {
    const res = await toggleFavorite(item.value.id);
    if (res) {
      item.value.favorite_count = res.favoriteCount;
      ElMessage.success(res.favorited ? '已加入收藏' : '已取消收藏');
    }
  } finally {
    favBusy.value = false;
  }
}

// 登录完成 → 自动完成刚才被拦截的收藏；关闭弹窗未登录则放弃这次意图
watch(
  () => session.token,
  (t) => {
    if (t && pendingFav.value) {
      pendingFav.value = false;
      onFav();
    }
  }
);

watch(
  () => session.loginOpen,
  (open) => {
    if (!open && !session.token) pendingFav.value = false;
  }
);

function backToList() {
  router.push({ name: 'items' });
}

loadFavorites();
</script>

<template>
  <div class="detail">
    <div class="shell">
      <!-- 面包屑 -->
      <nav class="crumb">
        <RouterLink to="/">首页</RouterLink>
        <span>/</span>
        <RouterLink to="/items">项目库</RouterLink>
        <span>/</span>
        <em>{{ item ? item.title : '详情' }}</em>
      </nav>

      <div v-if="loading" class="sk">
        <div class="sk__media" />
        <div class="sk__info">
          <div class="sk__line w40" />
          <div class="sk__line w70" />
          <div class="sk__line" />
          <div class="sk__line w50" />
        </div>
      </div>

      <el-empty v-else-if="notFound" description="项目不存在或已下架">
        <el-button type="primary" round @click="backToList">返回项目库</el-button>
      </el-empty>

      <template v-else-if="item">
        <!-- ---------- 主区 ---------- -->
        <div class="hero">
          <div class="hero__media">
            <el-image
              :src="gallery[activeImage]"
              :alt="item.title"
              fit="cover"
              :preview-src-list="gallery"
              :initial-index="activeImage"
              preview-teleported
              hide-on-click-modal
              class="hero__img"
            >
              <template #placeholder>
                <div class="hero__ph" />
              </template>
            </el-image>

            <div v-if="gallery.length > 1" class="thumbs">
              <button
                v-for="(g, i) in gallery"
                :key="g"
                class="thumb"
                :class="{ 'is-active': i === activeImage }"
                @click="activeImage = i"
              >
                <img :src="g" :alt="`图 ${i + 1}`" loading="lazy" />
              </button>
            </div>
          </div>

          <aside class="hero__side">
            <div class="tags">
              <span class="tag tag--cat">{{ item.category_name }}</span>
              <span class="tag tag--level">{{ item.heritage_level }}</span>
            </div>

            <h1 class="display hero__title">{{ item.title }}</h1>
            <p class="hero__summary">{{ item.summary }}</p>

            <dl class="meta">
              <div v-for="m in metaRows" :key="m.label">
                <dt>{{ m.label }}</dt>
                <dd>{{ m.value }}</dd>
              </div>
            </dl>

            <div class="actions">
              <el-button
                :type="favorited ? 'default' : 'primary'"
                size="large"
                round
                :loading="favBusy"
                @click="onFav"
              >
                <el-icon class="el-icon--left"><StarFilled v-if="favorited" /><Star v-else /></el-icon>
                {{ favorited ? '已收藏' : '收藏项目' }}
              </el-button>
              <span class="actions__count">
                <strong>{{ item.favorite_count }}</strong> 人收藏 ·
                <strong>{{ item.view_count }}</strong> 次浏览
              </span>
            </div>

            <p class="hero__hint">
              收藏后可在「我的收藏」查看，也会同步到移动端同一账号。
            </p>
          </aside>
        </div>

        <!-- ---------- 简介 ---------- -->
        <section class="block">
          <h2 class="block__title">项目简介</h2>
          <div class="prose">
            <p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p>
          </div>
        </section>

        <!-- ---------- 图集 + 时间轴 ---------- -->
        <div class="split">
          <section v-if="item.images && item.images.length" class="block">
            <h2 class="block__title">
              图集
              <small>{{ item.images.length }} 张</small>
            </h2>
            <div class="gal">
              <figure v-for="img in item.images" :key="img.id" class="gal__item">
                <el-image
                  :src="img.url"
                  :preview-src-list="item.images.map((x) => x.url)"
                  :initial-index="item.images.indexOf(img)"
                  fit="cover"
                  preview-teleported
                  hide-on-click-modal
                />
                <figcaption v-if="img.caption">{{ img.caption }}</figcaption>
              </figure>
            </div>
          </section>

          <section v-if="item.timeline && item.timeline.length" class="block">
            <h2 class="block__title">
              历史沿革
              <small>{{ item.timeline.length }} 个节点</small>
            </h2>
            <ol class="tl">
              <li v-for="t in item.timeline" :key="t.id">
                <span class="tl__year">{{ t.yearLabel }}</span>
                <div class="tl__body">
                  <strong>{{ t.title }}</strong>
                  <p>{{ t.description }}</p>
                </div>
              </li>
            </ol>
          </section>
        </div>

        <!-- ---------- 讲解短片 ---------- -->
        <section v-if="item.video_url" class="block">
          <h2 class="block__title">讲解短片</h2>
          <video
            class="video"
            :src="item.video_url"
            :poster="item.cover_url"
            controls
            preload="metadata"
            playsinline
          />
        </section>

        <!-- ---------- 相关推荐 ---------- -->
        <section v-if="related.length" class="block">
          <h2 class="block__title">
            同门类推荐
            <small>{{ item.category_name }}</small>
          </h2>
          <div class="rel">
            <ItemCard v-for="r in related" :key="r.id" :item="r" compact />
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.crumb {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 18px 0 6px;
  font-size: 12.5px;
  color: var(--ink-3);
}

.crumb a:hover { color: var(--brand); }
.crumb em { font-style: normal; color: var(--ink-2); }

/* ---------- 骨架 ---------- */

.sk {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 40px;
  padding: 24px 0;
}

.sk__media {
  aspect-ratio: 4 / 3;
  border-radius: var(--radius);
  background: linear-gradient(100deg, #f2ece2 30%, #f8f4ec 50%, #f2ece2 70%);
  background-size: 220% 100%;
  animation: shimmer 1.4s linear infinite;
}

.sk__line {
  height: 18px;
  margin-bottom: 16px;
  border-radius: 6px;
  background: #f2ece2;
}

.sk__line.w40 { width: 40%; }
.sk__line.w70 { width: 70%; height: 34px; }
.sk__line.w50 { width: 50%; }

@keyframes shimmer {
  from { background-position: 120% 0; }
  to { background-position: -120% 0; }
}

/* ---------- 主区 ---------- */

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr);
  gap: clamp(24px, 3vw, 52px);
  padding: 18px 0 clamp(26px, 3vw, 44px);
  align-items: start;
}

.hero__img {
  width: 100%;
  aspect-ratio: 4 / 3;
  /* 限定高度：1280 等窄屏单列时，主图不占满整屏，标题信息仍在首屏附近 */
  max-height: 62vh;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--paper-2);
  box-shadow: var(--shadow-md);
  cursor: zoom-in;
}

.hero__ph { width: 100%; height: 100%; background: var(--paper-2); }

.thumbs {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.thumb {
  flex: none;
  width: 88px;
  height: 66px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 8px;
  overflow: hidden;
  background: var(--paper-2);
  cursor: pointer;
  opacity: 0.72;
  transition: opacity 0.2s ease, border-color 0.2s ease;
}

.thumb img { width: 100%; height: 100%; object-fit: cover; }
.thumb:hover { opacity: 1; }
.thumb.is-active { border-color: var(--brand); opacity: 1; }

.hero__side { padding-top: 4px; }

.tags { display: flex; gap: 8px; }

.tag {
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.06em;
}

.tag--cat { background: var(--brand); color: #fdfaf5; }

.tag--level {
  background: var(--brand-soft);
  color: var(--brand-deep);
  border: 1px solid var(--gold-soft);
}

.hero__title {
  margin: 18px 0 12px;
  font-size: clamp(30px, 3vw, 46px);
  letter-spacing: 0.03em;
}

.hero__summary {
  margin: 0;
  font-size: 15px;
  line-height: 1.9;
  color: var(--ink-2);
}

.meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin: 26px 0 0;
  padding: 4px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.meta > div { padding: 12px 0; }

.meta dt {
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: var(--ink-3);
}

.meta dd {
  margin: 5px 0 0;
  font-size: 14px;
  color: var(--ink);
}

.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 24px;
}

.actions__count { font-size: 13px; color: var(--ink-3); }
.actions__count strong { color: var(--brand); font-weight: 600; }

.hero__hint { margin: 12px 0 0; font-size: 12px; color: var(--ink-3); }

/* ---------- 内容块 ---------- */

.block { padding: clamp(20px, 2.4vw, 34px) 0; border-top: 1px solid var(--line); }

.block__title {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 0 0 18px;
  font-family: var(--font-serif);
  font-size: clamp(20px, 1.7vw, 26px);
  color: var(--brand-deep);
  letter-spacing: 0.04em;
}

.block__title small {
  font-family: var(--font-sans);
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--ink-3);
}

.prose { max-width: 78ch; }

.prose p {
  margin: 0 0 14px;
  font-size: 15px;
  line-height: 2.05;
  color: var(--ink-2);
  text-align: justify;
  text-wrap: pretty;
}

.split {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: clamp(24px, 3vw, 56px);
  align-items: start;
}

.split .block:first-child { border-top: 1px solid var(--line); }
.split .block + .block { border-top: 0; }

/* ---------- 图集 ---------- */

.gal {
  /* auto-fit：图少时均分整行，不留右侧空轨 */
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.gal__item { margin: 0; }

.gal__item :deep(.el-image) {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 10px;
  overflow: hidden;
  background: var(--paper-2);
  cursor: zoom-in;
}

.gal__item img { transition: transform 0.5s ease; }
.gal__item:hover img { transform: scale(1.05); }

.gal__item figcaption {
  margin-top: 6px;
  font-size: 12px;
  color: var(--ink-3);
}

/* ---------- 时间轴 ---------- */

.tl { margin: 0; padding: 0 0 0 6px; list-style: none; position: relative; }

.tl::before {
  content: '';
  position: absolute;
  left: 66px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: linear-gradient(180deg, var(--gold-soft), transparent);
}

.tl li {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 22px;
  padding: 0 0 20px;
  position: relative;
}

.tl li::before {
  content: '';
  position: absolute;
  left: 60px;
  top: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--paper);
  border: 1.5px solid var(--gold);
}

.tl__year {
  font-family: var(--font-serif);
  font-size: 14px;
  color: var(--gold);
  text-align: right;
  letter-spacing: 0.04em;
  padding-top: 1px;
}

.tl__body strong {
  font-size: 15px;
  color: var(--brand-deep);
  font-family: var(--font-serif);
  letter-spacing: 0.02em;
}

.tl__body p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.9;
  color: var(--ink-3);
}

/* ---------- 视频 ---------- */

.video {
  width: 100%;
  max-width: 980px;
  border-radius: var(--radius);
  background: #000;
  box-shadow: var(--shadow-md);
}

/* ---------- 相关推荐 ---------- */

.rel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

/* ---------- 响应式 ---------- */

@media (max-width: 1280px) {
  .hero { grid-template-columns: minmax(0, 1fr); }
  .hero__img { max-height: 46vh; }
  .split { grid-template-columns: minmax(0, 1fr); }
  .split .block + .block { border-top: 1px solid var(--line); }
  .sk { grid-template-columns: minmax(0, 1fr); }
}
</style>
