<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const props = defineProps({
  item: { type: Object, required: true },
  /** compact 用于侧栏「相关推荐」，柔和版不显示摘要 */
  compact: { type: Boolean, default: false }
});

const router = useRouter();

const levelType = computed(() => {
  const l = props.item.heritage_level || '';
  if (l.includes('国家')) return 'national';
  if (l.includes('省')) return 'province';
  return 'city';
});

function open() {
  router.push(`/items/${props.item.id}`);
}
</script>

<template>
  <article class="ic" :class="{ 'is-compact': compact }" @click="open">
    <div class="ic__media">
      <img :src="item.cover_url" :alt="item.title" loading="lazy" />
      <span class="ic__cat">{{ item.category_name }}</span>
      <span class="ic__level" :class="'lv-' + levelType">{{ item.heritage_level }}</span>
    </div>

    <div class="ic__body">
      <h3 class="ic__title">{{ item.title }}</h3>
      <p v-if="!compact" class="ic__summary">{{ item.summary }}</p>

      <div class="ic__meta">
        <span class="ic__region">
          <el-icon><LocationInformation /></el-icon>
          {{ item.region || '地区待补' }}
        </span>
        <span class="ic__nums">
          <span><el-icon><View /></el-icon>{{ item.view_count }}</span>
          <span><el-icon><Star /></el-icon>{{ item.favorite_count }}</span>
        </span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.ic {
  display: flex;
  flex-direction: column;
  background: var(--paper-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.28s cubic-bezier(0.22, 0.61, 0.36, 1), box-shadow 0.28s ease,
    border-color 0.28s ease;
}

.ic:hover {
  transform: translateY(-4px);
  border-color: var(--line-strong);
  box-shadow: var(--shadow-md);
}

.ic__media {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--paper-2);
}

.ic__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.ic:hover .ic__media img { transform: scale(1.045); }

.ic__cat,
.ic__level {
  position: absolute;
  top: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  backdrop-filter: blur(6px);
}

.ic__cat {
  left: 12px;
  background: rgba(36, 31, 27, 0.62);
  color: #f7efe3;
}

.ic__level {
  right: 12px;
  background: rgba(250, 247, 242, 0.9);
  color: var(--brand-deep);
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.lv-national { color: #8a2f2f; }
.lv-province { color: #8a5a1f; }
.lv-city { color: #4a5b52; }

.ic__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 18px 18px;
  flex: 1;
}

.ic__title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--brand-deep);
  line-height: 1.4;
}

.ic__summary {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--ink-3);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.8em;
}

.ic__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
  font-size: 12.5px;
  color: var(--ink-3);
}

.ic__region { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }

.ic__region :deep(svg) { font-size: 13px; color: var(--gold); }

.ic__nums { display: inline-flex; gap: 12px; flex: none; }

.ic__nums span { display: inline-flex; align-items: center; gap: 4px; }

.ic__nums :deep(svg) { font-size: 13px; }

/* 紧凑版：横排图文，用于相关推荐 */
.ic.is-compact { flex-direction: row; align-items: stretch; }
.ic.is-compact .ic__media { width: 92px; flex: none; aspect-ratio: 1 / 1; }
.ic.is-compact .ic__body { padding: 12px 14px; gap: 6px; }
.ic.is-compact .ic__title { font-size: 15px; }
.ic.is-compact .ic__meta { border-top: 0; padding-top: 4px; font-size: 12px; }
</style>
