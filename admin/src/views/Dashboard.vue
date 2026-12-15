<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h3 class="page-title">数据看板</h3>
        <p class="page-desc">展馆内容概况与浏览热度，数据实时取自后端 /api/stats/overview</p>
      </div>
      <el-button :icon="Refresh" size="small" @click="load">刷新</el-button>
    </div>

    <div v-loading="loading">
      <div class="stat-grid">
        <div class="stat-card">
          <p class="stat-label">项目总数</p>
          <p class="stat-value">{{ data.totalItems }}</p>
        </div>
        <div class="stat-card">
          <p class="stat-label">已发布</p>
          <p class="stat-value">{{ data.published }}</p>
        </div>
        <div class="stat-card">
          <p class="stat-label">待审核</p>
          <p class="stat-value">{{ data.pending }}</p>
        </div>
        <div class="stat-card">
          <p class="stat-label">累计浏览量</p>
          <p class="stat-value">{{ data.views }}</p>
        </div>
        <div class="stat-card">
          <p class="stat-label">累计收藏</p>
          <p class="stat-value">{{ data.favorites }}</p>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <h4 class="block-title">各门类项目分布</h4>
          <div v-for="c in data.byCategory" :key="c.name" class="bar-row">
            <span class="bar-label">{{ c.name }}</span>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: percent(c.value) }"></div>
            </div>
            <span class="bar-value">{{ c.value }}</span>
          </div>
          <p v-if="!data.byCategory.length" class="empty-hint">暂无分类数据</p>
        </div>

        <div class="card">
          <h4 class="block-title">浏览量 Top 5</h4>
          <el-table :data="data.topItems" size="small" :show-header="true">
            <el-table-column type="index" label="#" width="48" />
            <el-table-column prop="title" label="项目" min-width="140" show-overflow-tooltip />
            <el-table-column prop="view_count" label="浏览" width="80" align="right" />
            <el-table-column prop="favorite_count" label="收藏" width="80" align="right" />
          </el-table>
          <p v-if="!data.topItems.length" class="empty-hint">暂无浏览数据</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { statsApi } from '../api';

const loading = ref(false);
const data = ref({
  totalItems: 0,
  published: 0,
  pending: 0,
  categories: 0,
  views: 0,
  favorites: 0,
  byCategory: [],
  topItems: []
});

const maxOf = (list) => Math.max(1, ...list.map((x) => x.value));
const percent = (v) => `${Math.round((v / maxOf(data.value.byCategory)) * 100)}%`;

async function load() {
  loading.value = true;
  try {
    data.value = await statsApi.overview();
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.two-col {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 16px;
  margin-top: 16px;
}

@media (max-width: 1080px) {
  .two-col { grid-template-columns: 1fr; }
}

.block-title {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 16px;
}

.bar-row {
  display: grid;
  grid-template-columns: 76px 1fr 32px;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 13px;
}

.bar-label { color: #6e655e; }

.bar-track {
  height: 8px;
  border-radius: 4px;
  background: #f2ede6;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  background: #6b4f3a;
  min-width: 4px;
  transition: width 0.4s ease;
}

.bar-value { text-align: right; color: #4b443e; }
</style>
