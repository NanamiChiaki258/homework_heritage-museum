<template>
  <view class="page">
    <!-- 已登录：用户信息 + 我的收藏 -->
    <block v-if="user">
      <view class="profile">
        <view class="avatar">{{ (user.nickname || 'A').slice(0, 1) }}</view>
        <view class="profile-info">
          <text class="profile-name">{{ user.nickname || user.username }}</text>
          <text class="profile-role">{{ user.role === 'admin' ? '管理员账号' : '访客账号' }}</text>
        </view>
        <text class="logout" @tap="onLogout">退出</text>
      </view>

      <view class="section-head">
        <text class="section-title">我的收藏</text>
        <text class="section-count">{{ favorites.length }} 项</text>
      </view>

      <view v-if="favorites.length" class="fav-list">
        <view v-for="f in favorites" :key="f.id" class="fav-item" @tap="goDetail(f.item_id)">
          <image class="fav-cover" :src="img(f.cover_url)" mode="aspectFill" />
          <view class="fav-body">
            <text class="fav-title">{{ f.title }}</text>
            <text class="fav-summary">{{ f.summary }}</text>
            <text class="fav-meta">{{ f.category_name }} · {{ f.region }}</text>
          </view>
        </view>
      </view>

      <view v-else class="empty">
        <text class="empty-title">还没有收藏</text>
        <text class="empty-desc">在展馆里遇到喜欢的项目，点一下「收藏」就会出现在这里</text>
        <view class="empty-btn" @tap="goHome">去逛逛</view>
      </view>
    </block>

    <!-- 未登录：登录卡片 -->
    <block v-else>
      <view class="intro">
        <text class="intro-title">登录后可同步收藏</text>
        <text class="intro-desc">移动端与 PC 管理端共用一套账号体系（JWT 鉴权）</text>
      </view>

      <view class="login-card">
        <view class="field">
          <text class="field-label">用户名</text>
          <input v-model="form.username" class="field-input" placeholder="visitor" />
        </view>
        <view class="field">
          <text class="field-label">密码</text>
          <input v-model="form.password" class="field-input" password placeholder="123456" />
        </view>
        <view class="login-btn" @tap="onLogin">{{ submitting ? '登录中…' : '登录' }}</view>
        <text class="login-hint">演示账号：visitor / 123456</text>
      </view>
    </block>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { api, getToken, getUser, setAuth, clearAuth } from '../../common/request';
import { imageUrl } from '../../common/config';

const user = ref(getUser());
const favorites = ref([]);
const submitting = ref(false);
const form = reactive({ username: 'visitor', password: '123456' });

const img = imageUrl;

async function loadFavorites() {
  if (!getToken()) {
    favorites.value = [];
    return;
  }
  try {
    favorites.value = await api.myFavorites();
  } catch (_e) {
    favorites.value = [];
  }
}

async function onLogin() {
  if (submitting.value) return;
  submitting.value = true;
  try {
    const data = await api.login({ username: form.username, password: form.password });
    setAuth(data.token, data.user);
    user.value = data.user;
    uni.showToast({ title: '登录成功', icon: 'none' });
    loadFavorites();
  } catch (_e) {
    /* 请求层已提示 */
  } finally {
    submitting.value = false;
  }
}

function onLogout() {
  clearAuth();
  user.value = null;
  favorites.value = [];
  uni.showToast({ title: '已退出', icon: 'none' });
}

function goDetail(id) {
  uni.navigateTo({ url: `/pages/detail/detail?id=${id}` });
}

function goHome() {
  uni.switchTab({ url: '/pages/index/index' });
}

// tabBar 页面每次显示都刷新收藏，保证收藏后返回即是最新态
onShow(() => {
  user.value = getUser();
  loadFavorites();
});
</script>

<style scoped>
.page {
  padding: 32rpx 32rpx 60rpx;
}

.profile {
  display: flex;
  align-items: center;
  gap: 24rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}

.avatar {
  width: 92rpx;
  height: 92rpx;
  border-radius: 50%;
  background: #6b4f3a;
  color: #fff;
  font-size: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-info {
  flex: 1;
}

.profile-name {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #3f2f24;
}

.profile-role {
  display: block;
  font-size: 22rpx;
  color: #a89b90;
  margin-top: 6rpx;
}

.logout {
  font-size: 24rpx;
  color: #9a6b45;
  border: 1rpx solid #e3d2c1;
  padding: 10rpx 26rpx;
  border-radius: 30rpx;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 40rpx 4rpx 20rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #3f2f24;
}

.section-count {
  font-size: 22rpx;
  color: #a89b90;
}

.fav-item {
  display: flex;
  gap: 20rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}

.fav-cover {
  width: 180rpx;
  height: 140rpx;
  border-radius: 14rpx;
  background: #ece3d8;
  flex-shrink: 0;
}

.fav-body {
  flex: 1;
  min-width: 0;
}

.fav-title {
  font-size: 27rpx;
  font-weight: 600;
  color: #3f2f24;
}

.fav-summary {
  display: block;
  font-size: 23rpx;
  color: #6f6459;
  margin: 8rpx 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fav-meta {
  font-size: 21rpx;
  color: #a89b90;
}

.intro {
  padding: 60rpx 0 40rpx;
  text-align: center;
}

.intro-title {
  display: block;
  font-size: 34rpx;
  font-weight: 600;
  color: #3f2f24;
}

.intro-desc {
  display: block;
  font-size: 23rpx;
  color: #a89b90;
  margin-top: 12rpx;
}

.login-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 36rpx 32rpx 28rpx;
}

.field {
  margin-bottom: 26rpx;
}

.field-label {
  display: block;
  font-size: 23rpx;
  color: #8a7c71;
  margin-bottom: 12rpx;
}

.field-input {
  height: 84rpx;
  background: #f7f3ec;
  border-radius: 14rpx;
  padding: 0 24rpx;
  font-size: 27rpx;
}

.login-btn {
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: #6b4f3a;
  color: #fff;
  border-radius: 44rpx;
  font-size: 28rpx;
  margin-top: 12rpx;
}

.login-hint {
  display: block;
  text-align: center;
  font-size: 21rpx;
  color: #a89b90;
  margin-top: 20rpx;
}

.empty {
  padding: 80rpx 40rpx;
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
  line-height: 1.7;
}

.empty-btn {
  display: inline-block;
  margin-top: 30rpx;
  padding: 14rpx 44rpx;
  border: 1rpx solid #6b4f3a;
  color: #6b4f3a;
  border-radius: 34rpx;
  font-size: 25rpx;
}
</style>
