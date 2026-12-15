<template>
  <el-container class="layout">
    <el-aside width="216px" class="aside">
      <div class="brand">
        <span class="brand-mark">遗</span>
        <div>
          <p class="brand-name">非遗·迹</p>
          <p class="brand-sub">数字展馆管理后台</p>
        </div>
      </div>

      <el-menu :default-active="activeMenu" router class="menu">
        <el-menu-item index="/dashboard">
          <el-icon><DataLine /></el-icon><span>数据看板</span>
        </el-menu-item>
        <el-menu-item index="/items">
          <el-icon><Collection /></el-icon><span>非遗项目</span>
        </el-menu-item>
        <el-menu-item index="/categories">
          <el-icon><Files /></el-icon><span>分类管理</span>
        </el-menu-item>
      </el-menu>

      <div class="aside-foot">AIGC 辅助开发 · 2026</div>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <h2 class="header-title">{{ $route.meta.title || '工作台' }}</h2>
        </div>
        <div class="header-right">
          <el-tag size="small" type="warning" effect="plain">开发态</el-tag>
          <el-dropdown @command="onCommand">
            <span class="user">
              <el-avatar :size="28" class="avatar">{{ (store.user?.nickname || 'A').slice(0, 1) }}</el-avatar>
              <span class="user-name">{{ store.user?.nickname || '管理员' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const store = useUserStore();

const activeMenu = computed(() => {
  if (route.path.startsWith('/items')) return '/items';
  return route.path;
});

function onCommand(cmd) {
  if (cmd === 'logout') {
    store.logout();
    router.replace('/login');
  }
}
</script>

<style scoped>
.layout { height: 100vh; }

.aside {
  background: #fff;
  border-right: 1px solid #ece7e1;
  display: flex;
  flex-direction: column;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 18px 14px;
  border-bottom: 1px solid #f1ece6;
}

.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #6b4f3a;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 600;
}

.brand-name { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: 1px; }
.brand-sub { margin: 2px 0 0; font-size: 11px; color: #9a918a; }

.menu { border-right: none; flex: 1; padding-top: 6px; }

.aside-foot {
  padding: 12px 18px;
  font-size: 11px;
  color: #b3aaa2;
}

.header {
  background: #fff;
  border-bottom: 1px solid #ece7e1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-title { font-size: 15px; font-weight: 600; margin: 0; }

.header-right { display: flex; align-items: center; gap: 14px; }

.user { display: flex; align-items: center; gap: 8px; cursor: pointer; outline: none; }

.avatar { background: #6b4f3a; font-size: 13px; }

.user-name { font-size: 13px; color: #4b443e; }

.main { padding: 0; background: #f7f5f2; }
</style>
