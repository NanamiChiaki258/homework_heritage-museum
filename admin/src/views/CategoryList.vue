<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h3 class="page-title">分类管理</h3>
        <p class="page-desc">门类用于非遗项目的归档与移动端筛选，删除前会校验是否仍被项目引用</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openDialog()">新增分类</el-button>
    </div>

    <div class="card">
      <el-table v-loading="loading" :data="list" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" label="分类名称" min-width="140" />
        <el-table-column prop="slug" label="标识" min-width="140" />
        <el-table-column prop="sort" label="排序" width="90" align="center" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="light">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDialog(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="onRemove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑分类' : '新增分类'" width="420px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如：传统美术" maxlength="20" />
        </el-form-item>
        <el-form-item label="标识" prop="slug">
          <el-input v-model="form.slug" placeholder="小写字母，如：fine-arts" maxlength="30" :disabled="editing" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { categoryApi } from '../api';

const loading = ref(false);
const saving = ref(false);
const list = ref([]);
const dialogVisible = ref(false);
const editing = ref(null);
const formRef = ref(null);

const form = reactive({ name: '', slug: '', sort: 0, status: 1 });
const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入分类标识', trigger: 'blur' },
    { pattern: /^[a-z0-9-]+$/, message: '只能包含小写字母、数字与短横线', trigger: 'blur' }
  ]
};

async function load() {
  loading.value = true;
  try {
    list.value = await categoryApi.list();
  } finally {
    loading.value = false;
  }
}

function openDialog(row) {
  editing.value = row || null;
  Object.assign(form, row ? { name: row.name, slug: row.slug, sort: row.sort, status: row.status } : { name: '', slug: '', sort: 0, status: 1 });
  dialogVisible.value = true;
}

async function onSubmit() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    if (editing.value) {
      await categoryApi.update(editing.value.id, form);
      ElMessage.success('已保存');
    } else {
      await categoryApi.create(form);
      ElMessage.success('已创建');
    }
    dialogVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function onRemove(row) {
  try {
    await ElMessageBox.confirm(`确认删除分类「${row.name}」？该分类下若仍有项目将无法删除。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    });
  } catch (_e) {
    return;
  }
  await categoryApi.remove(row.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>
