# -*- coding: utf-8 -*-
"""
生成《非遗·迹》核心代码截图（PNG）
做法：把源码片段渲染成带行号、语法高亮的 HTML，再用 Edge 无头模式截图。
输出：docs/screenshots/*.png + docs/_code_manifest.json（供文档脚本复用）
"""
import os
import re
import json
import html
import subprocess

ROOT = "C:/Users/ASUS/WorkBuddy/2026-12-12-22-31-36/heritage-museum"
DOCS = os.path.join(ROOT, "docs")
SHOT_DIR = os.path.join(DOCS, "screenshots")
HTML_DIR = os.path.join(DOCS, "_code_html")

EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

# ---------------------------------------------------------------- 片段定义
# file 相对项目根；start/end 为 1 起止行号（含）；group 用于文档分章
SNIPPETS = [
    dict(file="server/src/routes/index.js", start=7, end=41, group="后端分层与鉴权",
         title="路由注册与权限矩阵",
         what="每个接口的路径、方法与中间件都在这里一眼可见：读接口挂 optionalAuth（可选登录，用于详情页判断收藏态），写接口一律 requireAuth + requireAdmin。",
         ask="为什么权限不写在控制器里？——权限属于「入口」，放在路由层可以保证任何新增写接口都必须显式挂中间件，漏挂会被代码评审发现。"),
    dict(file="server/src/middleware/auth.js", start=10, end=47, group="后端分层与鉴权",
         title="JWT 签发、校验与管理员拦截",
         what="sign 把 uid 与 role 打进 token，8 小时过期；requireAuth 从 Authorization 取 Bearer 值并 verify，失败统一返回 1002；requireAdmin 再校验角色，非 admin 返回 1003。",
         ask="optionalAuth 和 requireAuth 的区别？——前者解析失败不拦（req.user = null），用于「已登录则显示收藏按钮」；后者失败即中断，用于必须登录的接口。"),
    dict(file="server/src/utils/response.js", start=13, end=41, group="后端分层与鉴权",
         title="统一响应体与业务错误码",
         what="所有接口返回 { code, message, data }；code 0 成功，1001 参数、1002 未登录、1003 权限、1004 不存在、1005 账密错、1006 文件、1007 限流、5000 服务器。BizError 由服务层抛出，交给全局错误中间件翻译。",
         ask="为什么 HTTP 也回 200？——业务失败不是协议失败，前端只需判断 code；只有 404/429/500 这类真正的协议错误才改 HTTP 状态码（限流即回 429）。"),
    dict(file="server/src/middleware/rateLimit.js", start=36, end=68, group="后端分层与鉴权",
         title="接口限流：固定窗口计数",
         what="以「作用域 + 客户端 IP」为键做固定窗口计数：窗口过期就重置，否则累加；无论是否超限都回写 X-RateLimit-* 三个响应头；超过上限时补 Retry-After 并返回 HTTP 429 + 业务码 1007。文件末尾另有 1 分钟定时清理并把 timer unref，防止进程被挂住。",
         ask="为什么自己写不用 express-rate-limit？——少一个生产依赖，且算法全在这 33 行里可逐行解释；阈值分两档：登录 10 次/5 分钟、通用 120 次/分钟，实测登录第 11 次即被拦。"),
    dict(file="server/src/utils/validate.js", start=7, end=23, group="数据校验与查询",
         title="分页参数归一化与上限",
         what="PAGE_MAX = 100，pageSize 默认 10，超过上限直接截断；page 最小 1；offset 由服务端自己算，不接收前端传值。实测 pageSize=9999 返回 100。",
         ask="为什么截断而不是报错？——分页参数属于展示参数，容错比报错对用户更友好；但必须有上限，否则一次拉全表会拖垮数据库。"),
    dict(file="server/src/services/item.service.js", start=19, end=56, group="数据校验与查询",
         title="列表查询：条件组装与参数化",
         what="where 是「固定 SQL 片段」数组，join 成条件串；所有用户输入只进 params 对象，再交给 prepare 的命名参数绑定。总数与分页数据用同一套条件，保证 total 与 list 口径一致。",
         ask="字符串拼 where 安全吗？——拼的是常量片段（如 i.title LIKE @kw），用户值从不进入 SQL 文本，注入面为零。"),
    dict(file="server/src/db.js", start=17, end=38, group="数据校验与查询",
         title="WAL、外键与幂等迁移",
         what="开启 WAL 提升读写并发；SQLite 外键默认关闭，必须显式 PRAGMA foreign_keys = ON，否则级联删除不生效；ensureColumn 先查 PRAGMA table_info 再 ALTER，实现可重复执行的轻量迁移。",
         ask="为什么不删库重建？——会丢种子数据，答辩现场重建风险高；幂等迁移更接近真实项目的做法。"),
    dict(file="server/src/services/item.service.js", start=134, end=161, group="事务与数据一致性",
         title="新建项目：三表写入事务",
         what="一个项目要写 items 主表、item_images 图集、timeline_events 时间轴；db.transaction 包住全部写入，任何一步抛错整体回滚，不会留下半截数据。子表写入抽成 insertChildren 复用。",
         ask="新项目的 id 怎么来？——info.lastInsertRowid；better-sqlite3 是同步驱动，事务函数内可以顺序写，不需要 await。"),
    dict(file="server/src/services/item.service.js", start=163, end=185, group="事务与数据一致性",
         title="更新项目：图集全量替换",
         what="先确认项目存在，再在一个事务里更新主表、DELETE 旧图集与旧时间轴、按提交顺序重建。全量替换比逐条 diff 逻辑短，也不会产生孤儿行与排序错乱。",
         ask="代价是什么？——子表主键会变，但图集与时间轴没有外部引用，可以接受；若将来有引用，再改成按 id diff。"),
    dict(file="server/src/services/common.service.js", start=54, end=75, group="事务与数据一致性",
         title="收藏切换：事务与计数一致性",
         what="先查是否已收藏，再在同一事务里删/插 favorites 并同步 items.favorite_count；取消时用 MAX(favorite_count - 1, 0) 防止负数；事务外回读最新计数返回给前端。",
         ask="并发重复收藏怎么办？——favorites 上有 UNIQUE(user_id, item_id)，重复插入会失败并回滚，计数不会多加。"),
    dict(file="server/src/services/auth.service.js", start=14, end=37, group="账号安全与上传",
         title="bcrypt 比对与敏感字段脱敏",
         what="密码只存 bcrypt 哈希，登录用 compareSync 比对；toPublicUser 是白名单输出，只给 id/username/nickname/role，绝不返回 password_hash；用户不存在与密码错误返回同一句提示。",
         ask="为什么不用 MD5？——无盐、可被彩虹表反查；bcrypt 自带盐且计算慢，能显著提高暴力破解成本。"),
    dict(file="server/src/controllers/index.js", start=57, end=91, group="账号安全与上传",
         title="上传白名单、5MB 上限与随机文件名",
         what="multer 落盘，mimetype 白名单只放 jpeg/png/webp/gif，fileSize 限制 5MB，文件名用时间戳 + 6 字节随机串，不采用原始文件名，避免路径穿越与同名覆盖。",
         ask="前端不是也校验了吗？——multipart 请求可以伪造，前端校验只是体验，真正的防线在服务端 fileFilter 与 limits。"),
    dict(file="admin/src/api/request.js", start=1, end=17, group="前端与移动端",
         title="管理端请求实例：只注入本端 UI 行为",
         what="管理端不自己写拦截器，把 axios 与两个回调交给 shared/http.js 的 createHttp：出错弹 ElMessage，令牌失效（1002）且当前不在登录页时跳 #/login；拦截逻辑与门户共用同一份。",
         ask="为什么不在页面里直接用 createHttp？——各页面统一 import 这个实例，UI 行为只在一处注入；换提示组件时只改这一个文件。"),
    dict(file="admin/src/router/index.js", start=21, end=30, group="前端与移动端",
         title="路由守卫：未登录只能进登录页",
         what="beforeEach 读取 Pinia 的 isLogin：非 public 页面且未登录跳 login；已登录再访问 login 直接进 dashboard；同时按 meta.title 设置文档标题。",
         ask="刷新后登录态为什么还在？——token 与用户信息持久化在 localStorage，store 初始化时读回，不依赖内存。"),
    dict(file="mobile/pages/index/index.vue", start=65, end=141, group="前端与移动端",
         title="uni-app 列表分页与触底加载",
         what="onLoad 拉第 1 页，onReachBottom 里 page+1 后 concat，hasMore = 已加载条数 < total，loading 标志防重复请求；下拉刷新重置到第 1 页并 stopPullDownRefresh；关键词与门类变化都走 reload。",
         ask="为什么首页请求失败静默？——刚进页面就弹错体验差，交给空状态提示；用户主动下拉刷新时才是明确的操作意图。"),
    dict(file="shared/http.js", start=19, end=61, group="门户复用与小程序",
         title="多端共用请求层：依赖注入的 createHttp",
         what="工厂函数接收调用方传入的 axios，内部只做四件事：自动带 Bearer token、解包 {code, message, data}、业务码非 0 抛出、1002 清登录态并回调；提示与跳转由 onError / onUnauthorized 注入，管理端弹窗加 hash 跳转，门户弹登录框。",
         ask="为什么不直接 import axios？——shared/ 不在任一工程的依赖解析链上，裸导入会让构建失败；注入之后同一份文件被管理端与门户原样复用，测试里也能换成桩。"),
    dict(file="portal/src/views/ItemDetail.vue", start=79, end=113, group="门户复用与小程序",
         title="门户收藏：登录后续做被拦截的意图",
         what="未登录点收藏不报错，只把 pendingFav 置真并打开登录弹窗；watch 监听 session.token，拿到令牌就自动补做刚才被拦的那次收藏；关闭弹窗仍未登录则清掉 pendingFav，避免下次登录误触发。",
         ask="为什么用 watch 而不是登录完成回调？——登录弹窗是全局组件，详情页拿不到它的回调；监听全局 token，任何入口登录都能续做，耦合最低。"),
    dict(file="miniprogram/utils/api.js", start=53, end=101, group="门户复用与小程序",
         title="小程序：后端探测与离线降级",
         what="probe 只用 /health 探活并缓存结果；run 先看当前模式，离线直接走本地实现，在线请求若报网络错误且允许降级，则切离线并重放同一操作；切换时通知订阅者刷新顶部数据源徽标。",
         ask="为什么只在网络错误时降级？——业务码错误（如 1002 未登录）说明后端正常工作，必须如实报错；只有连不上才降级，否则会把登录失效伪装成离线。"),
    dict(file="miniprogram/tools/sync-contract.mjs", start=15, end=62, group="门户复用与小程序",
         title="小程序：接口契约镜像与漂移校验",
         what="小程序的 require 只能解析 miniprogramRoot 以内的文件，不能运行时引用 shared/；脚本把 endpoints.js 的 export 换成 CommonJS 写入 utils/contract.js，--check 模式重新生成并逐字比对，不一致就退出码 1。",
         ask="为什么不手抄一份？——手抄必然随迭代漂移；生成加校验让契约只有一处真相，提交前跑 --check 就能保证小程序与 PC 端命中同一批路径和参数名。"),
]

# ---------------------------------------------------------------- 语法高亮
_TOKEN_PARTS = [
    r"//[^\n]*",            # 行注释
    r"/\*[\s\S]*?\*/",      # 块注释
    r"'(?:\\.|[^'\\])*'",   # 单引号串
    r'"(?:\\.|[^"\\])*"',   # 双引号串
    r"`(?:\\.|[^`\\])*`",   # 模板串
]
TOKEN_RE = re.compile("|".join(_TOKEN_PARTS), re.S)
IDENT_RE = re.compile(r"[A-Za-z_$][\w$]*|\d+(?:\.\d+)?")

KEYWORDS = {
    "const", "let", "var", "function", "return", "if", "else", "for", "while", "throw", "new",
    "class", "extends", "import", "export", "from", "default", "async", "await", "try", "catch",
    "finally", "typeof", "instanceof", "require", "module", "exports", "this", "null", "undefined",
    "true", "false", "do", "switch", "case", "break", "continue", "in", "of", "delete", "void",
    "static", "get", "set", "super", "yield",
}


def highlight(code):
    n = len(code)
    cls = [""] * n
    for m in TOKEN_RE.finditer(code):
        kind = "c" if m.group(0)[:1] == "/" else "s"
        for i in range(m.start(), m.end()):
            cls[i] = kind
    for m in IDENT_RE.finditer(code):
        if any(cls[m.start():m.end()]):
            continue
        tok = m.group(0)
        if tok in KEYWORDS:
            kind = "k"
        elif tok[0].isdigit():
            kind = "n"
        else:
            continue
        for i in range(m.start(), m.end()):
            cls[i] = kind

    out = []
    cur = None
    buf = []

    def flush():
        if not buf:
            return
        text = html.escape("".join(buf))
        out.append(f'<span class="{cur}">{text}</span>' if cur else text)
        buf.clear()

    for i, ch in enumerate(code):
        if ch == "\n":
            flush()
            out.append("\n")
            cur = None
            continue
        if cls[i] != cur:
            flush()
            cur = cls[i]
        buf.append(ch)
    flush()
    return "".join(out)


CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: #fdfcf8; }
.hd { display: flex; justify-content: space-between; align-items: center;
      padding: 11px 20px; background: #f1eae0; border-bottom: 1px solid #e2d7c8;
      font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif; font-size: 13px; color: #6b4f3a; }
.hd .p { font-weight: 600; letter-spacing: .3px; }
.hd .r { color: #9b8b7b; font-size: 12px; }
.code { padding: 12px 0 14px 6px; font-family: Consolas, 'Cascadia Mono', 'Courier New', monospace; }
.row { display: flex; line-height: 23px; }
.no { flex: none; width: 54px; padding-right: 14px; text-align: right;
      color: #c2b8ab; font-size: 12px; }
.tx { white-space: pre; font-size: 14px; color: #2f2b28; }
.k { color: #8a3fa8; }
.s { color: #2f7d4f; }
.c { color: #909c88; font-style: italic; }
.n { color: #b45f06; }
"""

# 单行像素宽度：14px Consolas 约 7.7px/字符，中文约 14px。
# 取 1240px 画布，扣除行号 60px，可容纳约 150 个半角字符，足够覆盖本项目最长行。
CANVAS_W = 1240
ROW_H = 23
HEAD_H = 46
PAD_H = 30


def esc(s):
    return html.escape(s)


def build_html(path, start, end, code):
    lines = code.split("\n")
    body = []
    for idx, line in enumerate(lines):
        no = start + idx
        body.append(
            f'<div class="row"><div class="no">{no}</div>'
            f'<div class="tx">{highlight(line) if line else " "}</div></div>'
        )
    return (
        '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>'
        + CSS
        + "</style></head><body>"
        + f'<div class="hd"><span class="p">{esc(path)}</span>'
        + f'<span class="r">第 {start}–{end} 行</span></div>'
        + '<div class="code">'
        + "\n".join(body)
        + "</div></body></html>"
    )


def find_edge():
    for p in EDGE_CANDIDATES:
        if os.path.isfile(p):
            return p
    raise SystemExit("未找到 Edge，无法截图")


def main():
    os.makedirs(SHOT_DIR, exist_ok=True)
    os.makedirs(HTML_DIR, exist_ok=True)
    edge = find_edge()
    manifest = []

    for i, s in enumerate(SNIPPETS, start=1):
        src = os.path.join(ROOT, s["file"])
        with open(src, "r", encoding="utf-8") as f:
            all_lines = f.read().split("\n")
        code = "\n".join(all_lines[s["start"] - 1: s["end"]])

        n_lines = code.count("\n") + 1
        height = HEAD_H + n_lines * ROW_H + PAD_H

        slug = re.sub(r"[^a-z0-9]+", "-", s["file"].lower().split("/")[-1]).strip("-")
        name = f'{i:02d}-{slug}-{s["start"]}-{s["end"]}'
        html_path = os.path.join(HTML_DIR, name + ".html")
        png_path = os.path.join(SHOT_DIR, name + ".png")

        with open(html_path, "w", encoding="utf-8") as f:
            f.write(build_html(s["file"], s["start"], s["end"], code))

        url = "file:///" + html_path.replace("\\", "/")
        cmd = [
            edge,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--no-first-run",
            "--force-device-scale-factor=2",
            f"--window-size={CANVAS_W},{height}",
            f"--screenshot={png_path}",
            "--virtual-time-budget=3000",
            url,
        ]
        r = subprocess.run(cmd, capture_output=True)
        ok = os.path.exists(png_path) and os.path.getsize(png_path) > 5000
        print(f'[{"OK " if ok else "FAIL"}] {name}  lines={n_lines}  h={height}  '
              f'size={os.path.getsize(png_path) if os.path.exists(png_path) else 0}')
        if not ok:
            print("  stderr:", r.stderr.decode("utf-8", "ignore")[:300])

        s2 = dict(s)
        s2.update(dict(no=i, png=png_path, lines=n_lines, width=CANVAS_W, height=height))
        manifest.append(s2)

    with open(os.path.join(DOCS, "_code_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"\n共 {len(manifest)} 张，manifest 已写入 docs/_code_manifest.json")


if __name__ == "__main__":
    main()
