/**
 * 运行期配置
 * ------------------------------------------------------------
 * 小程序没有开发服务器代理，只能直连后端，所以地址必须写死在这里。
 *
 * 三处会用到不同地址，改一处即可：
 *   1. 本机开发者工具：http://localhost:3000/api，同时把 project.config.json
 *      的 setting.urlCheck 置为 false（不校验合法域名），否则 localhost 会被拦。
 *   2. 真机预览 / 体验版：必须换成已备案的 HTTPS 域名，例如
 *      https://heritage.example.com/api，并在微信公众平台
 *      「开发管理 → 服务器域名」把域名加入 request 与 downloadFile 白名单。
 *   3. 都无法连通时：自动降级为离线快照（data/snapshot.js），界面标注「离线示例」。
 */

const config = {
  // 后端根地址，含 /api 前缀，与 shared/http.js 的 baseURL 保持一致
  baseUrl: 'http://localhost:3000/api',

  // 静态资源根地址（封面、图集、短片），不含 /api
  assetBase: 'http://localhost:3000',

  // 业务请求超时（毫秒）
  timeout: 8000,

  // 启动探测超时（毫秒）：探测只决定走在线还是离线，要短，不能拖慢首屏
  probeTimeout: 2000,

  // 是否允许降级到离线快照。关掉它适合排查「到底是不是网不通」
  allowFallback: true,

  // 离线快照每页条数上限（与后端 PAGE_MAX 对齐）
  pageMax: 50
};

module.exports = config;
