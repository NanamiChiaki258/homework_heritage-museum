<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h3 class="page-title">非遗项目管理</h3>
        <p class="page-desc">共 {{ total }} 个项目 · 支持按名称搜索、按门类与状态筛选</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="$router.push('/items/new')">新增项目</el-button>
    </div>

    <div class="card">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="搜索项目名称"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
          @keyup.enter="onSearch"
          @clear="onSearch"
        />
        <el-select v-model="query.categoryId" placeholder="全部门类" clearable style="width: 160px" @change="onSearch">
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 130px" @change="onSearch">
          <el-option label="待审核" :value="0" />
          <el-option label="已发布" :value="1" />
          <el-option label="已下架" :value="2" />
        </el-select>
        <el-button :icon="Search" @click="onSearch">查询</el-button>
        <el-button :icon="RefreshLeft" @click="onReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column label="封面" width="86">
          <template #default="{ row }">
            <img :src="row.cover_url" class="cover-thumb" :alt="row.title" />
          </template>
        </el-table-column>
        <el-table-column prop="title" label="项目名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="row-title">{{ row.title }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="category_name" label="门类" width="110" />
        <el-table-column prop="heritage_level" label="级别" width="90" />
        <el-table-column prop="region" label="流布地区" min-width="130" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small" effect="light">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="浏览 / 收藏" width="120" align="center">
          <template #default="{ row }">
            <span class="muted">{{ row.view_count }} / {{ row.favorite_count }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="160" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="$router.push(`/items/${row.id}/edit`)">编辑</el-button>
            <el-button link type="success" size="small" v-if="row.status !== 1" @click="onStatus(row, 1)">发布</el-button>
            <el-button link type="warning" size="small" v-if="row.status === 1" @click="onStatus(row, 2)">下架</el-button>
            <el-button link type="danger" size="small" @click="onRemove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @size-change="load"
          @current-change="load"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search, RefreshLeft } from '@element-plus/icons-vue';
import { itemApi, categoryApi } from '../api';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const categories = ref([]);

const query = reactive({
  keyword: '',
  categoryId: null,
  status: null,
  page: 1,
  pageSize: 10
});

const statusText = (s) => ({ 0: '待审核', 1: '已发布', 2: '已下架' }[s] || '未知');
const statusType = (s) => ({ 0: 'info', 1: 'success', 2: 'warning' }[s] || 'info');

async function load() {
  loading.value = true;
  try {
    const data = await itemApi.list({
      keyword: query.keyword || undefined,
      categoryId: query.categoryId || undefined,
      status: query.status === null || query.status === '' ? undefined : query.status,
      page: query.page,
      pageSize: query.pageSize
    });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  query.page = 1;
  load();
}

function onReset() {
  query.keyword = '';
  query.categoryId = null;
  query.status = null;
  query.page = 1;
  load();
}

async function onStatus(row, status) {
  await itemApi.changeStatus(row.id, status);
  ElMessage.success(status === 1 ? '已发布' : '已下架');
  load();
}

async function onRemove(row) {
  try {
    await ElMessageBox.confirm(`删除「${row.title}」后其图集与时间轴将一并清除，且不可恢复。确认删除？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    });
  } catch (_e) {
    return;
  }
  await itemApi.remove(row.id);
  ElMessage.success('已删除');
  if (list.value.length === 1 && query.page > 1) query.page -= 1;
  load();
}

onMounted(async () => {
  categories.value = await categoryApi.list();
  load();
});
</script>

<style scoped>
.row-title { font-weight: 500; }
.muted { color: #8a807a; font-size: 12px; }
.pager { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
