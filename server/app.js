/**
 * 《非遗·迹》后端入口
 * 启动：npm start（默认 http://localhost:3000）
 */
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { initSchema, DB_FILE } = require('./src/db');
const routes = require('./src/routes');
const { notFound, errorHandler } = require('./src/middleware/auth');
const { apiLimiter, loginLimiter } = require('./src/middleware/rateLimit');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// 开发态允许跨域（PC 端 5173 / 移动端 H5 5174 都要访问）
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态资源：上传的图片与 AIGC 生成素材
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// 健康检查（不参与限流，供探活与监控使用）
app.get('/api/health', (_req, res) =>
  res.json({ code: 0, message: 'ok', data: { service: 'heritage-museum', time: new Date().toISOString() } })
);

// 限流：登录接口单独收紧（10 次 / 5 分钟 / IP），其余业务接口 120 次 / 分钟 / IP
app.use('/api/auth/login', loginLimiter);
app.use('/api', apiLimiter);

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

initSchema();
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[server] http://localhost:${PORT}`);
    console.log(`[db]     ${DB_FILE}`);
  });
}

module.exports = app;
