/**
 * 请求适配层（wx.request → 与 axios 同形的实例）
 * ------------------------------------------------------------
 * shared/endpoints.js 里的接口定义是按 axios 形状写的：
 *     request.get(path, { params })
 *     request.post(path, data)
 * 这里把 wx.request 包成同一形状，于是那份契约可以原样驱动小程序，
 * 三个端调用的路径、参数名、错误码判断完全一致。
 *
 * 只做四件事，与 shared/http.js 的分工对齐：
 *   1. 自动携带 Bearer token
 *   2. 解包统一响应体 { code, message, data }
 *   3. 业务码非 0 抛错（Error 上带 code），页面只写成功分支
 *   4. code 1002 清本地登录态并回调（由 app.js 注册，统一跳登录页）
 */

const config = require('./config');
const KEYS = require('./keys');

let unauthorizedHandler = null;

/** app.js 启动时注册：收到 1002 时做什么（清态 + 提示） */
function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

/** 拼 query，跳过空值；encodeURIComponent 防止关键词里的 & 打断参数 */
function buildUrl(path, params) {
  const pairs = [];
  if (params) {
    Object.keys(params).forEach(function (k) {
      const v = params[k];
      if (v === undefined || v === null || v === '') return;
      pairs.push(k + '=' + encodeURIComponent(v));
    });
  }
  return config.baseUrl + path + (pairs.length ? '?' + pairs.join('&') : '');
}

function send(method, path, options) {
  const opt = options || {};
  return new Promise(function (resolve, reject) {
    const header = { 'Content-Type': 'application/json' };
    if (opt.auth !== false) {
      const token = wx.getStorageSync(KEYS.TOKEN);
      if (token) header.Authorization = 'Bearer ' + token;
    }

    wx.request({
      url: buildUrl(path, opt.params),
      method: method,
      data: opt.data === undefined ? undefined : opt.data,
      header: header,
      timeout: config.timeout,
      success: function (res) {
        const body = res.data;

        // 统一响应体：正常分支
        if (body && typeof body === 'object' && body.code === 0) {
          resolve(body.data);
          return;
        }

        // 业务错误：带上后端给的 code 与 message
        if (body && typeof body === 'object' && typeof body.code === 'number') {
          if (body.code === 1002) {
            wx.removeStorageSync(KEYS.TOKEN);
            wx.removeStorageSync(KEYS.USER);
            if (unauthorizedHandler) unauthorizedHandler();
          }
          const err = new Error(body.message || '请求失败');
          err.code = body.code;
          reject(err);
          return;
        }

        // 非预期响应：静态资源 404、代理返回 HTML 等
        const err = new Error('服务返回异常（HTTP ' + res.statusCode + '）');
        err.code = res.statusCode >= 500 ? -2 : -3;
        err.network = res.statusCode >= 500;
        reject(err);
      },
      fail: function (e) {
        // 连不上：域名未备案、后端未启动、超时，都落到这里。
        // code 固定 -1，上层据此决定是否降级到离线快照。
        const err = new Error('无法连接后端：' + ((e && e.errMsg) || '网络异常'));
        err.code = -1;
        err.network = true;
        reject(err);
      }
    });
  });
}

module.exports = {
  get: function (path, options) {
    return send('GET', path, options);
  },
  post: function (path, data, options) {
    const opt = options || {};
    opt.data = data;
    return send('POST', path, opt);
  },
  put: function (path, data, options) {
    const opt = options || {};
    opt.data = data;
    return send('PUT', path, opt);
  },
  patch: function (path, data, options) {
    const opt = options || {};
    opt.data = data;
    return send('PATCH', path, opt);
  },
  remove: function (path, options) {
    return send('DELETE', path, options);
  },
  delete: function (path, options) {
    return send('DELETE', path, options);
  },
  setUnauthorizedHandler: setUnauthorizedHandler
};
