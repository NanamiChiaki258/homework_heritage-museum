<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { closeLogin, displayName, login, openLogin, session } from '@/stores/session';

const visible = computed({
  get: () => session.loginOpen,
  set: (v) => (v ? openLogin(session.loginReason) : closeLogin())
});

const form = reactive({ username: 'visitor', password: '123456' });
const loading = ref(false);
const tip = computed(() => session.loginReason);

// 每次打开时聚焦账号框
const userRef = ref();
watch(visible, (v) => {
  if (v) setTimeout(() => userRef.value && userRef.value.focus(), 60);
});

const ACCOUNTS = [
  { label: '浏览用户', username: 'visitor', desc: '浏览 + 收藏' },
  { label: '管理员', username: 'admin', desc: '可进管理端' }
];

function fill(acc) {
  form.username = acc.username;
  form.password = '123456';
}

async function submit() {
  if (!form.username.trim() || !form.password) {
    ElMessage.warning('请填写账号与密码');
    return;
  }
  loading.value = true;
  try {
    await login({ username: form.username.trim(), password: form.password });
    ElMessage.success(`欢迎回来，${displayName.value}`);
  } catch (e) {
    // 错误提示已由请求层统一弹出，这里只兜住 loading
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    width="440px"
    align-center
    :show-close="true"
    class="login-dlg"
    append-to-body
  >
    <template #header>
      <div class="lg-head">
        <span class="lg-seal">遗</span>
        <div>
          <h3>登录非遗·迹</h3>
          <p>与 PC 管理端、移动端共用同一套账号，收藏实时同步</p>
        </div>
      </div>
    </template>

    <p v-if="tip" class="lg-tip">{{ tip }}</p>

    <el-form label-position="top" @submit.prevent>
      <el-form-item label="账号">
        <el-input ref="userRef" v-model="form.username" placeholder="请输入账号" @keyup.enter="submit">
          <template #prefix><el-icon><User /></el-icon></template>
        </el-input>
      </el-form-item>
      <el-form-item label="密码">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          placeholder="请输入密码"
          @keyup.enter="submit"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </el-form-item>
    </el-form>

    <div class="lg-quick">
      <span>演示账号</span>
      <button v-for="a in ACCOUNTS" :key="a.username" class="lg-acc" @click="fill(a)">
        {{ a.label }} <code>{{ a.username }}</code> / 123456
      </button>
    </div>

    <template #footer>
      <div class="lg-foot">
        <span>登录接口独立限流：10 次 / 5 分钟</span>
        <el-button type="primary" :loading="loading" @click="submit">登录</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.lg-head { display: flex; align-items: center; gap: 12px; }

.lg-seal {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: linear-gradient(160deg, #7a5a40, #4a3423);
  color: #f7efe3;
  font-family: var(--font-serif);
  font-size: 20px;
}

.lg-head h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 19px;
  color: var(--brand-deep);
  letter-spacing: 0.04em;
}

.lg-head p { margin: 4px 0 0; font-size: 12.5px; color: var(--ink-3); }

.lg-tip {
  margin: 0 0 14px;
  padding: 9px 12px;
  border-radius: 8px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 12.5px;
}

.lg-quick {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--ink-3);
}

.lg-acc {
  padding: 5px 10px;
  border: 1px dashed var(--line-strong);
  border-radius: 999px;
  background: transparent;
  color: var(--ink-2);
  font-size: 12px;
  cursor: pointer;
}

.lg-acc:hover { border-color: var(--brand); color: var(--brand); }

.lg-acc code { font-family: ui-monospace, Menlo, Consolas, monospace; }

.lg-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lg-foot span { font-size: 12px; color: var(--ink-3); }
</style>
