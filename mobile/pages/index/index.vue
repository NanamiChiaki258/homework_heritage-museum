<template>
  <view class="page">
    <!-- 顶部题头 -->
    <view class="hero">
      <text class="hero-kicker">HERITAGE · DIGITAL ARCHIVE</text>
      <text class="hero-title">非遗·迹</text>
      <text class="hero-desc">把散落在街巷里的手艺，收进一方屏幕</text>
    </view>

    <!-- 搜索 -->
    <view class="search">
      <input
        v-model="keyword"
        class="search-input"
        type="text"
        placeholder="搜索项目名称，如「苏绣」"
        confirm-type="search"
        @confirm="reload"
      />
      <text class="search-btn" @tap="reload">搜索</text>
    </view>

    <!-- 门类筛选 -->
    <scroll-view class="chips" scroll-x :show-scrollbar="false">
      <view class="chips-inner">
        <view :class="['chip', categoryId === null ? 'chip-on' : '']" @tap="pickCategory(null)">全部</view>
        <view
          v-for="c in categories"
          :key="c.id"
          :class="['chip', categoryId === c.id ? 'chip-on' : '']"
          @tap="pickCategory(c.id)"
        >
          {{ c.name }}
        </view>
      </view>
    </scroll-view>

    <!-- 项目卡片流 -->
    <view class="list">
      <view v-for="item in list" :key="item.id" class="card" @tap="goDetail(item.id)">
        <image class="card-cover" :src="img(item.cover_url)" mode="aspectFill" />
        <view class="card-body">
          <view class="card-row">
            <text class="card-title">{{ item.title }}</text>
            <text class="card-level">{{ item.heritage_level }}</text>
          </view>
          <text class="card-summary">{{ item.summary }}</text>
          <view class="card-meta">
            <text class="meta-text">{{ item.category_name }} · {{ item.region }}</text>
            <text class="meta-text">{{ item.view_count }} 次浏览</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="loading" class="tip">正在加载…</view>
    <view v-else-if="!list.length" class="empty">
      <text class="empty-title">没有匹配的项目</text>
      <text class="empty-desc">试试换个关键词，或切换门类</text>
    </view>
    <view v-else-if="!hasMore" class="tip">已经到底了，共 {{ total }} 个项目</view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app';
import { api } from '../../common/request';
import { imageUrl } from '../../common/config';

const list = ref([]);
const categories = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;
const hasMore = ref(true);
const loading = ref(false);
const keyword = ref('');
const categoryId = ref(null);

const img = imageUrl;

async function fetchList(reset = false) {
  if (loading.value) return;
  loading.value = true;
  if (reset) {
    page.value = 1;
    hasMore.value = true;
  }
  try {
    const data = await api.list({
      page: page.value,
      pageSize,
      status: 1,
      keyword: keyword.value || undefined,
      categoryId: categoryId.value || undefined
    });
    list.value = reset ? data.list : list.value.concat(data.list);
    total.value = data.total;
    hasMore.value = list.value.length < data.total;
  } catch (_e) {
    /* 首页静默失败，避免刚进页面就弹错 */
  } finally {
    loading.value = false;
  }
}

function reload() {
  fetchList(true);
}

function pickCategory(id) {
  if (categoryId.value === id) return;
  categoryId.value = id;
  reload();
}

function goDetail(id) {
  uni.navigateTo({ url: `/pages/detail/detail?id=${id}` });
}

onLoad(async () => {
  fetchList(true);
  try {
    categories.value = await api.categories();
  } catch (_e) {
    /* 分类失败不影响主列表 */
  }
});

onPullDownRefresh(async () => {
  await fetchList(true);
  uni.stopPullDownRefresh();
});

onReachBottom(() => {
  if (!hasMore.value || loading.value) return;
  page.value += 1;
  fetchList(false);
});
</script>

<style scoped>
.page {
  padding: 0 32rpx 48rpx;
}

.hero {
  padding: 40rpx 0 28rpx;
}

.hero-kicker {
  display: block;
  font-size: 20rpx;
  letter-spacing: 4rpx;
  color: #a89b90;
  margin-bottom: 12rpx;
}

.hero-title {
  display: block;
  font-size: 56rpx;
  font-weight: 700;
  letter-spacing: 8rpx;
  color: #3f2f24;
}

.hero-desc {
  display: block;
  font-size: 24rpx;
  color: #8a7c71;
  margin-top: 12rpx;
}

.search {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 44rpx;
  padding: 0 8rpx 0 28rpx;
  height: 84rpx;
  box-shadow: 0 4rpx 20rpx rgba(107, 79, 58, 0.06);
}

.search-input {
  flex: 1;
  font-size: 26rpx;
  color: #2f2a26;
}

.search-btn {
  font-size: 26rpx;
  color: #fff;
  background: #6b4f3a;
  padding: 0 32rpx;
  height: 64rpx;
  line-height: 64rpx;
  border-radius: 36rpx;
}

.chips {
  white-space: nowrap;
  margin: 28rpx 0 8rpx;
}

.chips-inner {
  display: inline-flex;
  gap: 16rpx;
}

.chip {
  padding: 12rpx 30rpx;
  border-radius: 30rpx;
  font-size: 24rpx;
  color: #7a6d62;
  background: #efe7dd;
}

.chip-on {
  background: #6b4f3a;
  color: #fff;
}

.list {
  margin-top: 16rpx;
}

.card {
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
  margin-bottom: 28rpx;
  box-shadow: 0 6rpx 24rpx rgba(107, 79, 58, 0.07);
}

.card-cover {
  width: 100%;
  height: 340rpx;
  background: #ece3d8;
}

.card-body {
  padding: 24rpx 28rpx 28rpx;
}

.card-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #3f2f24;
}

.card-level {
  font-size: 20rpx;
  color: #9a6b45;
  background: #f7ece1;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
}

.card-summary {
  display: block;
  font-size: 25rpx;
  color: #6f6459;
  line-height: 1.7;
  margin: 14rpx 0 16rpx;
}

.card-meta {
  display: flex;
  justify-content: space-between;
}

.meta-text {
  font-size: 22rpx;
  color: #a89b90;
}

.tip {
  text-align: center;
  font-size: 23rpx;
  color: #a89b90;
  padding: 24rpx 0;
}

.empty {
  padding: 80rpx 0;
  text-align: center;
}

.empty-title {
  display: block;
  font-size: 28rpx;
  color: #6f6459;
}

.empty-desc {
  display: block;
  font-size: 23rpx;
  color: #a89b90;
  margin-top: 12rpx;
}
</style>
