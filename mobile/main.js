import App from './App';

// uni-app Vue3 固定入口写法
import { createSSRApp } from 'vue';

export function createApp() {
  const app = createSSRApp(App);
  return { app };
}
