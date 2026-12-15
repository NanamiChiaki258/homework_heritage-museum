<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h3 class="page-title">{{ isEdit ? '编辑非遗项目' : '新增非遗项目' }}</h3>
        <p class="page-desc">基础信息 + 图集 + 历史沿革时间轴，一次提交整体保存</p>
      </div>
      <div>
        <el-button @click="$router.back()">返回</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </div>
    </div>

    <div v-loading="loading" class="form-wrap">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" class="card">
        <h4 class="block-title">基础信息</h4>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="项目名称" prop="title">
              <el-input v-model="form.title" placeholder="如：苏绣" maxlength="100" show-word-limit />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="所属门类" prop="categoryId">
              <el-select v-model="form.categoryId" placeholder="请选择" style="width: 100%">
                <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="保护级别">
              <el-select v-model="form.heritageLevel" placeholder="请选择" style="width: 100%">
                <el-option label="国家级" value="国家级" />
                <el-option label="省级" value="省级" />
                <el-option label="市级" value="市级" />
                <el-option label="区县级" value="区县级" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="流布地区">
              <el-input v-model="form.region" placeholder="如：江苏苏州" maxlength="100" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="传承人">
              <el-input v-model="form.inheritor" placeholder="传承群体或代表人" maxlength="100" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="入选年份">
              <el-input v-model="form.year" placeholder="如：2006" maxlength="20" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="一句话简介">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="255" show-word-limit
            placeholder="列表页展示，建议 30 字以内" />
        </el-form-item>

        <el-form-item label="详情正文">
          <el-input v-model="form.content" type="textarea" :rows="6" maxlength="5000" show-word-limit
            placeholder="项目源流、工艺特征、当代传承情况，段落之间空一行" />
        </el-form-item>

        <el-form-item label="封面图">
          <div class="cover-row">
            <img v-if="form.coverUrl" :src="form.coverUrl" class="cover-preview" alt="封面预览" />
            <div v-else class="cover-empty">暂无封面</div>
            <div>
              <el-upload :show-file-list="false" :http-request="uploadCover" accept="image/*">
                <el-button size="small" :icon="Upload">上传封面</el-button>
              </el-upload>
              <p class="tip">建议 3:2 横图，WebP 格式，单张不超过 5MB</p>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="讲解视频">
          <el-input v-model="form.videoUrl" placeholder="AIGC 生成的数字人讲解视频地址，如 /uploads/videos/01-suxiu.mp4" maxlength="255">
            <template #append>
              <el-upload :show-file-list="false" :http-request="noopHint" :disabled="true">
                <span class="upload-hint">由素材脚本生成</span>
              </el-upload>
            </template>
          </el-input>
          <p class="tip">视频由 AIGC 工具离线生成后放入 server/uploads/videos，此处填写相对路径即可</p>
        </el-form-item>

        <el-form-item label="发布状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="0">待审核</el-radio>
            <el-radio :value="1">直接发布</el-radio>
            <el-radio :value="2">暂存下架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <div class="card">
        <div class="block-head">
          <h4 class="block-title">项目图集</h4>
          <el-upload :show-file-list="false" :http-request="uploadGallery" accept="image/*" multiple>
            <el-button size="small" :icon="Picture">添加图片</el-button>
          </el-upload>
        </div>

        <el-table :data="form.images" size="small" border>
          <el-table-column label="预览" width="90">
            <template #default="{ row }">
              <img :src="row.url" class="cover-thumb" alt="图集预览" />
            </template>
          </el-table-column>
          <el-table-column label="图片说明" min-width="220">
            <template #default="{ row }">
              <el-input v-model="row.caption" size="small" maxlength="100" placeholder="如：双面绣团扇" />
            </template>
          </el-table-column>
          <el-table-column label="排序" width="110">
            <template #default="{ $index }">
              <el-button link size="small" :disabled="$index === 0" @click="moveImage($index, -1)">上移</el-button>
              <el-button link size="small" :disabled="$index === form.images.length - 1" @click="moveImage($index, 1)">下移</el-button>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="90">
            <template #default="{ $index }">
              <el-button link type="danger" size="small" @click="form.images.splice($index, 1)">移除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <p v-if="!form.images.length" class="empty-hint">尚未添加图集，移动端详情页轮播将显示占位图</p>
      </div>

      <div class="card">
        <div class="block-head">
          <h4 class="block-title">历史沿革时间轴</h4>
          <el-button size="small" :icon="Plus" @click="addEvent">添加节点</el-button>
        </div>

        <el-table :data="form.timeline" size="small" border>
          <el-table-column label="时间" width="130">
            <template #default="{ row }">
              <el-input v-model="row.yearLabel" size="small" placeholder="如：明清" />
            </template>
          </el-table-column>
          <el-table-column label="节点标题" min-width="160">
            <template #default="{ row }">
              <el-input v-model="row.title" size="small" placeholder="如：水磨调改良" />
            </template>
          </el-table-column>
          <el-table-column label="节点描述" min-width="280">
            <template #default="{ row }">
              <el-input v-model="row.description" size="small" placeholder="一到两句话说明发生了什么" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="90">
            <template #default="{ $index }">
              <el-button link type="danger" size="small" @click="form.timeline.splice($index, 1)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <p v-if="!form.timeline.length" class="empty-hint">尚未添加时间轴节点</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Plus, Upload, Picture } from '@element-plus/icons-vue';
import { itemApi, categoryApi, uploadApi } from '../api';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);
const loading = ref(false);
const saving = ref(false);
const formRef = ref(null);
const categories = ref([]);

const form = reactive({
  title: '',
  categoryId: null,
  summary: '',
  coverUrl: '',
  videoUrl: '',
  content: '',
  region: '',
  heritageLevel: '国家级',
  inheritor: '',
  year: '',
  status: 1,
  images: [],
  timeline: []
});

const rules = {
  title: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择所属门类', trigger: 'change' }]
};

async function uploadCover(opt) {
  const data = await uploadApi.image(opt.file);
  form.coverUrl = data.url;
  ElMessage.success('封面上传成功');
}

// 视频上传入口占位：演示版把视频作为离线素材统一入库，管理端只维护路径
function noopHint() {
  ElMessage.info('视频素材由离线脚本统一生成，无需在此上传');
}

async function uploadGallery(opt) {
  const data = await uploadApi.image(opt.file);
  form.images.push({ url: data.url, caption: '' });
  ElMessage.success('图片已加入图集');
}

function addEvent() {
  form.timeline.push({ yearLabel: '', title: '', description: '' });
}

function moveImage(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= form.images.length) return;
  const tmp = form.images[index];
  form.images.splice(index, 1);
  form.images.splice(target, 0, tmp);
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  // 空行的时间轴节点会被后端过滤，这里先提示，避免用户以为保存失效
  form.timeline = form.timeline.filter((t) => t.yearLabel && t.title);

  saving.value = true;
  try {
    const payload = { ...form, images: form.images.map((x, i) => ({ ...x, sort: i })) };
    if (isEdit.value) {
      await itemApi.update(route.params.id, payload);
      ElMessage.success('已保存');
    } else {
      const created = await itemApi.create(payload);
      ElMessage.success('创建成功');
      router.replace(`/items/${created.id}/edit`);
      return;
    }
    router.push('/items');
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  categories.value = await categoryApi.list();
  if (!isEdit.value) return;

  loading.value = true;
  try {
    const d = await itemApi.detail(route.params.id);
    Object.assign(form, {
      title: d.title,
      categoryId: d.category_id,
      summary: d.summary,
      coverUrl: d.cover_url,
      videoUrl: d.video_url,
      content: d.content,
      region: d.region,
      heritageLevel: d.heritage_level || '国家级',
      inheritor: d.inheritor,
      year: d.year,
      status: d.status,
      images: d.images.map((x) => ({ url: x.url, caption: x.caption })),
      timeline: d.timeline.map((x) => ({ yearLabel: x.yearLabel, title: x.title, description: x.description }))
    });
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.form-wrap { display: flex; flex-direction: column; gap: 16px; }

.block-title { font-size: 14px; font-weight: 600; margin: 0 0 16px; }

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.block-head .block-title { margin: 0; }

.cover-row { display: flex; align-items: center; gap: 16px; }

.cover-preview {
  width: 132px;
  height: 88px;
  border-radius: 8px;
  object-fit: cover;
  border: 1px solid #ece7e1;
}

.cover-empty {
  width: 132px;
  height: 88px;
  border-radius: 8px;
  background: #f4efe8;
  color: #a49a93;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tip { font-size: 12px; color: #a49a93; margin: 6px 0 0; }
</style>
