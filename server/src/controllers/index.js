/**
 * 控制器层：只做「取参 → 调 service → 统一响应」，不写业务逻辑
 */
const authService = require('../services/auth.service');
const itemService = require('../services/item.service');
const { categoryService, favoriteService, statsService } = require('../services/common.service');
const { ok, BizError, CODES } = require('../utils/response');

const wrap = (fn) => (req, res, next) => {
  try {
    fn(req, res, next);
  } catch (e) {
    next(e);
  }
};

const authCtrl = {
  login: wrap((req, res) => ok(res, authService.login(req.body || {}), '登录成功')),
  profile: wrap((req, res) => ok(res, authService.getProfile(req.user.uid)))
};

const itemCtrl = {
  list: wrap((req, res) => ok(res, itemService.list(req.query))),
  detail: wrap((req, res) => {
    const data = itemService.detail(Number(req.params.id));
    // 详情页附带「当前用户是否已收藏」，便于移动端渲染按钮态
    data.favorited = favoriteService.isFavorited(req.user ? req.user.uid : null, data.id);
    ok(res, data);
  }),
  create: wrap((req, res) => ok(res, itemService.create(req.body || {}), '创建成功')),
  update: wrap((req, res) => ok(res, itemService.update(Number(req.params.id), req.body || {}), '更新成功')),
  changeStatus: wrap((req, res) =>
    ok(res, itemService.changeStatus(Number(req.params.id), req.body && req.body.status), '状态已更新')
  ),
  remove: wrap((req, res) => ok(res, itemService.remove(Number(req.params.id)), '删除成功'))
};

const categoryCtrl = {
  list: wrap((req, res) => ok(res, categoryService.list({ onlyEnabled: req.query.enabled === '1' }))),
  create: wrap((req, res) => ok(res, categoryService.create(req.body || {}), '创建成功')),
  update: wrap((req, res) => ok(res, categoryService.update(Number(req.params.id), req.body || {}), '更新成功')),
  remove: wrap((req, res) => ok(res, categoryService.remove(Number(req.params.id)), '删除成功'))
};

const favoriteCtrl = {
  toggle: wrap((req, res) => ok(res, favoriteService.toggle(req.user.uid, req.body && req.body.itemId))),
  mine: wrap((req, res) => ok(res, favoriteService.listMine(req.user.uid)))
};

const statsCtrl = {
  overview: wrap((req, res) => ok(res, statsService.overview()))
};

/**
 * 上传：multer 做类型与体积白名单，落盘文件名用随机串（不使用原始文件名，避免路径穿越）
 */
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.png').toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  }
});

const uploader = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new BizError(CODES.BAD_FILE, '仅支持 JPG / PNG / WebP / GIF 图片'));
    }
    cb(null, true);
  }
}).single('file');

const uploadCtrl = {
  image: (req, res, next) => {
    uploader(req, res, (err) => {
      if (err) return next(err);
      if (!req.file) return next(new BizError(CODES.PARAM, '请选择要上传的图片'));
      ok(res, { url: `/uploads/${req.file.filename}`, size: req.file.size }, '上传成功');
    });
  }
};

module.exports = { authCtrl, itemCtrl, categoryCtrl, favoriteCtrl, statsCtrl, uploadCtrl };
