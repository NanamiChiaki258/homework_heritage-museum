<script setup>
import { onMounted } from 'vue';
import PortalHeader from '@/components/PortalHeader.vue';
import PortalFooter from '@/components/PortalFooter.vue';
import LoginDialog from '@/components/LoginDialog.vue';
import { loadFavorites } from '@/stores/session';

onMounted(() => {
  // 已有登录态时预取收藏，用于详情页按钮与收藏页
  loadFavorites(true);
});
</script>

<template>
  <div class="app">
    <PortalHeader />
    <main class="app__main">
      <RouterView />
    </main>
    <PortalFooter />
    <LoginDialog />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--paper);
}

.app__main { flex: 1; }
</style>
