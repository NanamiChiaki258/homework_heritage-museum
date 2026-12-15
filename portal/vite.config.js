import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const proxy = {
  '/api': { target: 'http://localhost:3000', changeOrigin: true },
  '/uploads': { target: 'http://localhost:3000', changeOrigin: true }
};

/**
 * PC 门户（消费端）
 * - 5175 开发端口，避免与管理端 5173 冲突
 * - /api 与 /uploads 代理到同一后端：门户与后台读写同一套数据
 * - @shared 指向仓库根目录的共用请求层与接口契约
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url))
    }
  },
  server: {
    port: 5175,
    fs: { allow: ['..'] },
    proxy
  },
  preview: {
    port: 4174,
    proxy
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // 把不常变的框架与组件库单独拆包，业务代码变更时命中缓存
        manualChunks: {
          vue: ['vue', 'vue-router'],
          element: ['element-plus', '@element-plus/icons-vue']
        }
      }
    }
  }
});
