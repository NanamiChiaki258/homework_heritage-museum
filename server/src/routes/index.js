/**
 * 路由注册：统一 /api 前缀
 * 权限矩阵：
 *   GET  公开（可选登录，用于收藏态）
 *   写操作  必须 admin
 */
const express = require('express');
const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');
const c = require('../controllers');

const router = express.Router();

// 认证
router.post('/auth/login', c.authCtrl.login);
router.get('/auth/profile', requireAuth, c.authCtrl.profile);

// 分类
router.get('/categories', optionalAuth, c.categoryCtrl.list);
router.post('/categories', requireAuth, requireAdmin, c.categoryCtrl.create);
router.put('/categories/:id', requireAuth, requireAdmin, c.categoryCtrl.update);
router.delete('/categories/:id', requireAuth, requireAdmin, c.categoryCtrl.remove);

// 非遗项目
router.get('/items', optionalAuth, c.itemCtrl.list);
router.get('/items/:id', optionalAuth, c.itemCtrl.detail);
router.post('/items', requireAuth, requireAdmin, c.itemCtrl.create);
router.put('/items/:id', requireAuth, requireAdmin, c.itemCtrl.update);
router.patch('/items/:id/status', requireAuth, requireAdmin, c.itemCtrl.changeStatus);
router.delete('/items/:id', requireAuth, requireAdmin, c.itemCtrl.remove);

// 收藏
router.post('/favorites/toggle', requireAuth, c.favoriteCtrl.toggle);
router.get('/favorites/mine', requireAuth, c.favoriteCtrl.mine);

// 统计
router.get('/stats/overview', requireAuth, requireAdmin, c.statsCtrl.overview);

// 上传
router.post('/upload/image', requireAuth, requireAdmin, c.uploadCtrl.image);

module.exports = router;
