import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';

import App from './App.vue';
import router from './router';
import './styles/theme.css';

const app = createApp(App);

// 与管理端一致：全量注册图标，模板里直接用 <el-icon><Search /></el-icon>
Object.entries(ElementPlusIconsVue).forEach(([key, component]) => {
  app.component(key, component);
});

app.use(router);
app.use(ElementPlus, { locale: zhCn });
app.mount('#app');
