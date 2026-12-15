<template>
  <view class="page" v-if="item">
    <!-- 图集轮播 -->
    <swiper class="gallery" :indicator-dots="gallery.length > 1" indicator-active-color="#6b4f3a" circular>
      <swiper-item v-for="(g, i) in gallery" :key="i">
        <image class="gallery-img" :src="img(g.url)" mode="aspectFill" @tap="preview(i)" />
      </swiper-item>
    </swiper>
    <view class="gallery-cap" v-if="gallery.length">{{ gallery[current]?.caption }}</view>

    <!-- 基础信息 -->
    <view class="head">
      <view class="head-row">
        <text class="title">{{ item.title }}</text>
        <text class="level">{{ item.heritage_level }}</text>
      </view>
      <text class="summary">{{ item.summary }}</text>

      <view class="facts">
        <view class="fact">
          <text class="fact-label">门类</text>
          <text class="fact-value">{{ item.category_name }}</text>
        </view>
        <view class="fact">
          <text class="fact-label">流布地区</text>
          <text class="fact-value">{{ item.region }}</text>
        </view>
        <view class="fact">
          <text class="fact-label">入选年份</text>
          <text class="fact-value">{{ item.year }}</text>
        </view>
        <view class="fact">
          <text class="fact-label">传承人</text>
          <text class="fact-value">{{ item.inheritor || '—' }}</text>
        </view>
      </view>
    </view>

    <!-- 数字人讲解（AIGC 生成视频） -->
    <view class="block" v-if="item.video_url">
      <text class="block-title">数字人讲解</text>
      <video
        class="video"
        :src="img(item.video_url)"
        :poster="img(item.cover_url)"
        controls
        object-fit="cover"
        show-center-play-btn
      />
      <text class="video-note">本视频由 AIGC 工具生成，用于展陈演示</text>
    </view>

    <!-- 正文 -->
    <view class="block">
      <text class="block-title">项目档案</text>
      <text class="content">{{ item.content }}</text>
    </view>

    <!-- 时间轴 -->
    <view class="block" v-if="item.timeline && item.timeline.length">
      <text class="block-title">历史沿革</text>
      <view class="timeline">
        <view v-for="(t, i) in item.timeline" :key="i" class="tl-row">
          <view class="tl-axis">
            <view class="tl-dot"></view>
            <view class="tl-line" v-if="i !== item.timeline.length - 1"></view>
          </view>
          <view class="tl-body">
            <text class="tl-year">{{ t.yearLabel }}</text>
            <text class="tl-title">{{ t.title }}</text>
            <text class="tl-desc">{{ t.description }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作条 -->
    <view class="bar">
      <view class="bar-info">
        <text class="bar-count">{{ item.view_count }} 次浏览</text>
        <text class="bar-count">{{ favoriteCount }} 人收藏</text>
      </view>
      <view :class="['fav-btn', favorited ? 'fav-on' : '']" @tap="onFavorite">
        {{ favorited ? '已收藏' : '收藏' }}
      </view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="tip">正在加载项目档案…</text>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { api, getToken } from '../../common/request';
import { imageUrl } from '../../common/config';

const item = ref(null);
const favorited = ref(false);
const favoriteCount = ref(0);
const current = ref(0);

const img = imageUrl;

const gallery = computed(() => {
  if (!item.value) return [];
  if (item.value.images && item.value.images.length) return item.value.images;
  return item.value.cover_url ? [{ url: item.value.cover_url, caption: '' }] : [];
});

function preview(index) {
  uni.previewImage({
    current: index,
    urls: gallery.value.map((g) => img(g.url))
  });
}

async function onFavorite() {
  if (!getToken()) {
    uni.showModal({
      title: '需要登录',
      content: '收藏功能需要登录后才能使用，是否前往「我的」登录？',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) uni.switchTab({ url: '/pages/mine/mine' });
      }
    });
    return;
  }
  try {
    const data = await api.toggleFavorite(item.value.id);
    favorited.value = data.favorited;
    favoriteCount.value = data.favoriteCount;
    uni.showToast({ title: data.favorited ? '已收藏' : '已取消', icon: 'none' });
  } catch (_e) {
    /* 已由请求层提示 */
  }
}

onLoad(async (options) => {
  const id = Number(options && options.id);
  if (!id) {
    uni.showToast({ title: '缺少项目参数', icon: 'none' });
    return;
  }
  try {
    const data = await api.detail(id);
    item.value = data;
    favorited.value = !!data.favorited;
    favoriteCount.value = data.favorite_count;
    uni.setNavigationBarTitle({ title: data.title });
  } catch (_e) {
    uni.showToast({ title: '项目不存在或已下架', icon: 'none' });
  }
});
</script>

<style scoped>
.page {
  padding-bottom: 140rpx;
  background: #f7f3ec;
}

.gallery {
  width: 100%;
  height: 520rpx;
  background: #ece3d8;
}

.gallery-img {
  width: 100%;
  height: 100%;
}

.gallery-cap {
  font-size: 22rpx;
  color: #a89b90;
  padding: 16rpx 32rpx 0;
}

.head {
  padding: 28rpx 32rpx 8rpx;
}

.head-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.title {
  font-size: 44rpx;
  font-weight: 700;
  color: #3f2f24;
  letter-spacing: 2rpx;
}

.level {
  font-size: 20rpx;
  color: #9a6b45;
  background: #f7ece1;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
}

.summary {
  display: block;
  font-size: 26rpx;
  color: #6f6459;
  line-height: 1.75;
  margin-top: 16rpx;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  margin-top: 24rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 24rpx;
}

.fact {
  width: 50%;
  padding: 16rpx 0;
}

.fact-label {
  display: block;
  font-size: 21rpx;
  color: #a89b90;
}

.fact-value {
  display: block;
  font-size: 25rpx;
  color: #3f2f24;
  margin-top: 6rpx;
}

.block {
  margin: 28rpx 32rpx 0;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}

.block-title {
  display: block;
  font-size: 27rpx;
  font-weight: 600;
  color: #3f2f24;
  margin-bottom: 18rpx;
  padding-left: 14rpx;
  border-left: 6rpx solid #6b4f3a;
}

.video {
  width: 100%;
  height: 380rpx;
  border-radius: 16rpx;
  background: #000;
}

.video-note {
  display: block;
  font-size: 21rpx;
  color: #a89b90;
  margin-top: 12rpx;
}

.content {
  font-size: 26rpx;
  color: #4b443e;
  line-height: 1.95;
  white-space: pre-wrap;
}

.timeline {
  padding-top: 4rpx;
}

.tl-row {
  display: flex;
  gap: 20rpx;
}

.tl-axis {
  width: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 10rpx;
}

.tl-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #6b4f3a;
}

.tl-line {
  flex: 1;
  width: 2rpx;
  background: #e3d8cb;
  margin: 6rpx 0;
}

.tl-body {
  flex: 1;
  padding-bottom: 30rpx;
}

.tl-year {
  font-size: 22rpx;
  color: #9a6b45;
  background: #f7ece1;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
}

.tl-title {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #3f2f24;
  margin: 10rpx 0 8rpx;
}

.tl-desc {
  display: block;
  font-size: 24rpx;
  color: #6f6459;
  line-height: 1.75;
}

.bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 112rpx;
  background: rgba(255, 255, 255, 0.96);
  border-top: 1rpx solid #eee3d7;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32rpx;
}

.bar-info {
  display: flex;
  gap: 24rpx;
}

.bar-count {
  font-size: 22rpx;
  color: #a89b90;
}

.fav-btn {
  padding: 0 48rpx;
  height: 72rpx;
  line-height: 72rpx;
  border-radius: 36rpx;
  font-size: 26rpx;
  color: #6b4f3a;
  border: 1rpx solid #6b4f3a;
}

.fav-on {
  background: #6b4f3a;
  color: #fff;
}

.loading-page {
  padding: 200rpx 0;
  text-align: center;
}

.tip {
  font-size: 25rpx;
  color: #a89b90;
}
</style>
