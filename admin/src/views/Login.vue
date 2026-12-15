<template>
  <div class="login-page">
    <div class="visual">
      <div class="visual-inner">
        <p class="visual-kicker">HERITAGE · DIGITAL ARCHIVE</p>
        <h1 class="visual-title">非遗·迹</h1>
        <p class="visual-desc">
          把一座城市的非遗记忆搬进屏幕。<br />
          管理端负责内容生产，移动端负责沉浸浏览。
        </p>
        <ul class="visual-list">
          <li>项目档案 · 图集 · 历史沿革时间轴</li>
          <li>发布 / 下架两级审核</li>
          <li>PC 与移动端共用同一套接口</li>
        </ul>
      </div>
    </div>

    <div class="form-side">
      <div class="form-box">
        <h2 class="form-title">登录管理后台</h2>
        <p class="form-sub">请使用管理员账号登录</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="admin" size="large" autocomplete="username" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="初始密码 123456"
              size="large"
              show-password
              autocomplete="current-password"
              @keyup.enter="onSubmit"
            />
          </el-form-item>
          <el-button type="primary" size="large" class="submit" :loading="loading" @click="onSubmit">
            登录
          </el-button>
        </el-form>

        <p class="hint">演示账号：admin / 123456</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../stores/user';

const router = useRouter();
const store = useUserStore();

const formRef = ref(null);
const loading = ref(false);
const form = reactive({ username: 'admin', password: '123456' });
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' }
  ]
};

async function onSubmit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  loading.value = true;
  try {
    await store.login({ username: form.username, password: form.password });
    ElMessage.success('登录成功');
    router.replace('/dashboard');
  } catch (_e) {
    /* 错误提示已由 axios 拦截器统一处理 */
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  height: 100vh;
}

.visual {
  background: #3f2f24;
  color: #f5ece0;
  display: flex;
  align-items: center;
  padding: 0 8vw;
  position: relative;
  overflow: hidden;
}

.visual::after {
  content: '';
  position: absolute;
  right: -120px;
  bottom: -120px;
  width: 380px;
  height: 380px;
  border: 1px solid rgba(245, 236, 224, 0.18);
  border-radius: 50%;
}

.visual-kicker {
  font-size: 11px;
  letter-spacing: 3px;
  color: rgba(245, 236, 224, 0.55);
  margin: 0 0 24px;
}

.visual-title {
  font-size: 46px;
  letter-spacing: 6px;
  margin: 0 0 18px;
  font-weight: 600;
}

.visual-desc {
  font-size: 14px;
  line-height: 1.9;
  color: rgba(245, 236, 224, 0.82);
  margin: 0 0 28px;
}

.visual-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 2.1;
  color: rgba(245, 236, 224, 0.68);
}

.form-side {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fbf9f6;
}

.form-box { width: 340px; }

.form-title { font-size: 22px; margin: 0 0 6px; font-weight: 600; }
.form-sub { font-size: 13px; color: #8a807a; margin: 0 0 26px; }

.submit { width: 100%; margin-top: 8px; background: #6b4f3a; border-color: #6b4f3a; }

.hint { font-size: 12px; color: #a49a93; margin-top: 18px; text-align: center; }
</style>
