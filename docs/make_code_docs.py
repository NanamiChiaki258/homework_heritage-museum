# -*- coding: utf-8 -*-
"""
生成两份交付文档：
  1. 2420505247_万轩岩_源代码截图.docx     —— 19 张核心代码截图 + 逐张说明
  2. 2420505247_万轩岩_代码答辩提纲.docx   —— 随机提问的应答索引
"""
import json
import os
import time

from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = "C:/Users/ASUS/WorkBuddy/2026-12-12-22-31-36/heritage-museum"
DOCS = os.path.join(ROOT, "docs")

STUDENT = "万轩岩"
SNO = "2420505247"
DATE = "2026 年 12 月"
INK = RGBColor(0x2F, 0x2A, 0x26)
GRAY = RGBColor(0x6E, 0x65, 0x5C)
ACCENT = RGBColor(0x6B, 0x4F, 0x3A)


# ---------------------------------------------------------------- 基础工具
def safe_save(doc, path):
    """预览面板 / Word 可能占用目标文件：先写临时文件，再原子替换，避免半截文件。"""
    tmp = path[:-5] + '.__new__.docx'
    doc.save(tmp)
    for _ in range(8):
        try:
            os.replace(tmp, path)
            return path
        except PermissionError:
            time.sleep(0.7)
    print('[警告] 目标文件被占用，已生成临时文件：' + tmp)
    return tmp


def set_run_font(run, name="宋体", size=12, bold=False, color=None, italic=False):
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:eastAsia"), name)
    rFonts.set(qn("w:ascii"), name)
    rFonts.set(qn("w:hAnsi"), name)


def set_style_font(style, name, size, bold=False, color=None):
    style.font.name = name
    style.font.size = Pt(size)
    style.font.bold = bold
    if color is not None:
        style.font.color.rgb = color
    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:eastAsia"), name)
    rFonts.set(qn("w:ascii"), name)
    rFonts.set(qn("w:hAnsi"), name)


def para(doc, text="", size=12, bold=False, color=None, indent=True,
         align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0, space_after=6,
         line=1.5, name="宋体"):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if indent:
        pf.first_line_indent = Pt(size * 2)
    if text:
        r = p.add_run(text)
        set_run_font(r, name, size, bold, color)
    return p


def rich(doc, parts, size=12, indent=True, space_after=6, line=1.5,
         align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    """parts: [(text, bold, color)]"""
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if indent:
        pf.first_line_indent = Pt(size * 2)
    for text, bold, color in parts:
        r = p.add_run(text)
        set_run_font(r, "宋体", size, bold, color)
    return p


def heading(doc, text, level=1):
    p = doc.add_heading(level=level)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT if level > 1 else WD_ALIGN_PARAGRAPH.LEFT
    pf = p.paragraph_format
    pf.space_before = Pt(14 if level == 1 else 10)
    pf.space_after = Pt(8 if level == 1 else 6)
    pf.keep_with_next = True
    r = p.add_run(text)
    set_run_font(r, "黑体", 16 if level == 1 else (13 if level == 2 else 12), True, INK)
    return p


def shade(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def cell_text(cell, text, size=10.5, bold=False, color=None, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(2)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.15
    r = p.add_run(text)
    set_run_font(r, "宋体", size, bold, color)


def add_page_number(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p.add_run("— ")
    set_run_font(r1, "宋体", 9, False, GRAY)
    run = p.add_run()
    set_run_font(run, "宋体", 9, False, GRAY)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)
    r2 = p.add_run(" —")
    set_run_font(r2, "宋体", 9, False, GRAY)


def setup_doc():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.5)
    sec.bottom_margin = Cm(2.5)
    sec.left_margin = Cm(2.5)
    sec.right_margin = Cm(2.5)

    normal = doc.styles["Normal"]
    set_style_font(normal, "宋体", 12)
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_after = Pt(6)

    for lv, size in ((1, 16), (2, 13), (3, 12)):
        set_style_font(doc.styles[f"Heading {lv}"], "黑体", size, True, INK)

    add_page_number(sec)
    return doc


def cover(doc, title, subtitle, lines):
    for _ in range(3):
        para(doc, "", indent=False, space_after=0)
    p = para(doc, title, size=26, bold=True, color=INK, indent=False,
             align=WD_ALIGN_PARAGRAPH.CENTER, space_after=10, name="黑体")
    para(doc, subtitle, size=14, color=ACCENT, indent=False,
         align=WD_ALIGN_PARAGRAPH.CENTER, space_after=28, name="黑体")
    for ln in lines:
        para(doc, ln, size=12, color=GRAY, indent=False,
             align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
    doc.add_page_break()


def table(doc, header, rows, widths, header_fill="EFE7DD", size=10.5):
    t = doc.add_table(rows=1, cols=len(header))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for i, w in enumerate(widths):
        t.columns[i].width = Cm(w)
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]
        c.width = Cm(widths[i])
        cell_text(c, h, size=size, bold=True, color=ACCENT,
                  align=WD_ALIGN_PARAGRAPH.CENTER)
        shade(c, header_fill)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].width = Cm(widths[i])
            cell_text(cells[i], str(v), size=size)
    return t


# ================================================================ 文档一：源代码截图
def doc_screens(manifest):
    doc = setup_doc()
    cover(doc, "《非遗·迹》源代码核心代码截图",
          "网页前端技术综合大作业 · 附录一",
          [f"学号：{SNO}　　姓名：{STUDENT}",
           "项目：本地非遗数字展馆（PC 管理端 + PC 门户 + uni-app 移动端 + 微信小程序 + Express 后端）",
           DATE])

    heading(doc, "说明", 1)
    groups = []
    for s in manifest:
        if s["group"] not in groups:
            groups.append(s["group"])
    para(doc, f"本附录共 {len(manifest)} 张截图，全部截取自本项目实际提交的源码，行号为文件真实行号（左侧灰色数字），"
              f"与压缩包 -src.zip 中的代码一一对应。截图按「{' → '.join(groups)}」{len(groups)} 个部分排列，"
              "每张图后附两段说明：")
    para(doc, "（1）这段代码做了什么：讲清它在整体链路里的位置与实现方式；")
    para(doc, "（2）可能被追问：提前准备一问一答，避免临场卡壳。")

    heading(doc, "截图索引", 1)
    para(doc, "下表路径省略了 server/src、admin/src、portal/src 前缀，完整路径见图下标注；序号与正文标题一一对应，"
              "答辩时可按「老师提到哪个模块 → 翻到对应图」的方式使用。",
         size=10, color=GRAY, indent=False, space_after=6)
    rows = []
    for s in manifest:
        short = (s["file"].replace("server/src/", "").replace("admin/src/", "")
                 .replace("portal/src/", ""))
        rows.append([s["no"], short, f'{s["start"]}–{s["end"]}', s["title"], s["group"]])
    table(doc, ["序号", "文件", "行号", "内容", "所属部分"], rows,
          [1.0, 5.8, 1.8, 4.4, 3.0], size=9)

    last_group = None
    for s in manifest:
        doc.add_page_break()
        if s["group"] != last_group:
            heading(doc, s["group"], 1)
            last_group = s["group"]
        heading(doc, f'图 {s["no"]}　{s["title"]}', 2)
        para(doc, f'{s["file"]}　第 {s["start"]}–{s["end"]} 行',
             size=9.5, color=GRAY, indent=False, space_after=4)

        w_cm = 15.6
        h_cm = w_cm * s["height"] / s["width"]
        if h_cm > 18.0:
            h_cm = 18.0
            w_cm = h_cm * s["width"] / s["height"]
        doc.add_picture(s["png"], width=Cm(w_cm))
        doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER

        para(doc, "", indent=False, space_after=2)
        rich(doc, [("这段代码做了什么：", True, ACCENT), (s["what"], False, None)],
             size=10.5, indent=True, space_after=4, line=1.4)
        rich(doc, [("可能被追问：", True, ACCENT), (s["ask"], False, None)],
             size=10.5, indent=True, space_after=4, line=1.4)

    out = os.path.join(DOCS, f"{SNO}_{STUDENT}_源代码截图.docx")
    out = safe_save(doc, out)
    print("[OK]", out)
    return out


# ================================================================ 文档二：答辩提纲
NUMBERS = [
    ["后端接口总数", "17 个（16 个业务接口 + 1 个健康检查 /api/health）", "routes/index.js、app.js:26"],
    ["数据表", "6 张：users / categories / items / item_images / timeline_events / favorites", "schema.sqlite.sql"],
    ["演示数据", "8 个项目、4 个门类、24 条图集记录、25 条时间轴、1 条讲解视频", "sql/seed.js"],
    ["分页", "默认 10 条，上限 100 条，pageSize=9999 实测被截断为 100", "utils/validate.js:7-23"],
    ["登录令牌", "JWT，载荷 {uid, role}，有效期 8 小时", "middleware/auth.js:7-13"],
    ["上传限制", "5MB，白名单 JPG / PNG / WebP / GIF 四种", "controllers/index.js:62-81"],
    ["错误码", "0 成功；1001 参数、1002 未登录、1003 权限、1004 不存在、1005 账密错、1006 文件、1007 限流、5000 服务器", "utils/response.js:13-24"],
    ["页面数", "四端共 19 个：PC 管理端 5（登录/看板/列表/编辑/分类）、PC 门户 5（首页/项目库/详情/收藏/关于）、移动端 3（展馆/详情/我的）、小程序 6（首页/项目库/详情/收藏/我的/登录）", "admin/src/views、portal/src/views、mobile/pages、miniprogram/pages"],
    ["测试", "134 条用例，134 条通过（接口 27 + 功能 18 + 兼容性 9 + 安全 5 + 门户 12 + 小程序 63，全部通过）", "测试报告.docx"],
    ["素材", "24 张图（8 封面 + 16 细节）+ 1 条视频，统一转 WebP，全部登记来源", "prompts.md、素材清单"],
]

QA = [
    ("二、后端分层与接口设计", [
        ("三层分层的职责边界怎么划？",
         "路由层只做「路径 + 挂中间件」，一眼能看出每个接口的权限；控制器只做取参、调用服务、统一响应，不写业务；"
         "服务层放业务规则与 SQL；数据库连接统一收在 db.js。好处是权限矩阵集中可见、业务逻辑可单测、将来换数据库只动一层。",
         "routes/index.js:13-39；controllers/index.js:9-15；item.service.js 全文",
         "控制器里为什么还要 wrap？——把同步抛出的异常转成 next(err)，交给全局错误中间件统一翻译，"
         "否则每个 action 都要写一遍 try-catch。"),
        ("怎么防止 SQL 注入？",
         "全部使用 better-sqlite3 的 prepare + 命名参数，用户输入只进 params 对象，从不拼进 SQL 文本。"
         "列表筛选时 where 是固定片段数组再 join，拼进去的是常量字符串而不是用户值。",
         "item.service.js:25-53",
         "LIKE 查询会不会有问题？——值仍然是参数 @kw，通配符在参数里拼，不会改变语句结构。"),
        ("分页参数怎么保证安全？",
         "pageParams 统一归一化：page 最小 1，pageSize 默认 10、上限 100，超限直接截断；offset 由服务端计算，"
         "不接收前端传 offset。自测时传 pageSize=9999，实际返回 100 条。",
         "utils/validate.js:7-23；item.service.js:20",
         "为什么用 OFFSET 不用游标分页？——当前数据量小，OFFSET 实现最直接；数据量上来后再换 keyset 分页。"),
        ("JWT 是怎么签发和校验的？",
         "登录成功后把 uid 与 role 签进 token，8 小时过期；前端放在请求头 Authorization: Bearer xxx；"
         "requireAuth 取出后 jwt.verify，失败统一返回 1002。",
         "middleware/auth.js:10-40；auth.service.js:36",
         "token 存在哪？——PC 端存 localStorage，由 axios 请求拦截器统一加头；移动端同理，不写死在页面里。"),
        ("怎么防止越权？",
         "双中间件：requireAuth 保证已登录，requireAdmin 校验 role 是否为 admin；所有写接口（分类、项目、上传、统计）"
         "都挂这两个。未登录返回 1002，非管理员返回 1003。",
         "routes/index.js:19-39；middleware/auth.js:42-47",
         "前端路由守卫能不能算防护？——不能，那只是体验；真正的拦截在后端中间件，前端守卫可以被绕过。"),
        ("为什么所有接口都返回 {code, message, data}？",
         "统一结构让前端只判断 code===0，成功直接拿 data，失败统一弹 message；错误码集中定义，便于文档和自测对齐。",
         "utils/response.js:13-39",
         "HTTP 状态码为什么还回 200？——业务失败不是协议失败，用业务码区分；只有 404/500 这类真正的协议错误才改状态码。"),
        ("新建项目为什么要用事务？",
         "一个项目要写 items 主表、item_images 图集、timeline_events 时间轴三张表，任何一步失败都会留下半截数据；"
         "用 db.transaction 包住，异常自动整体回滚。",
         "item.service.js:137-151、153-161",
         "新项目的 id 怎么拿？——info.lastInsertRowid；better-sqlite3 是同步驱动，事务函数里可以顺序写。"),
        ("更新项目时图集为什么全量替换？",
         "先 DELETE 该项目的图集与时间轴，再按提交顺序重建。相比逐条 diff（新增/改/删），全量替换逻辑最短，"
         "不会出现孤儿行和排序错乱；代价是子表主键会变，但图集没有外部引用，可以接受。",
         "item.service.js:179-181",
         "数据量大时怎么办？——再改成按 id diff，只增删改变化的行；当前 8 个项目、24 条图集，全量替换更稳。"),
        ("删除项目，图集和时间轴会被删掉吗？",
         "会。外键声明了 ON DELETE CASCADE；但 SQLite 默认不开外键，所以 db.js 里显式执行 PRAGMA foreign_keys = ON，"
         "否则级联不会生效。",
         "schema.sqlite.sql:60、72；db.js:19",
         "分类为什么是 RESTRICT？——分类下还有项目时不允许删除；业务层也先 count 再拦，形成双保险。"),
        ("上传接口怎么防住坏文件？",
         "multer 落盘；mimetype 白名单只放 jpeg/png/webp/gif；fileSize 限制 5MB；文件名用时间戳 + 6 字节随机串，"
         "不采用原始文件名，避免路径穿越和同名覆盖。",
         "controllers/index.js:57-91",
         "前端不是也校验了吗？——multipart 可以伪造，前端只是体验，真正防线在服务端 fileFilter 与 limits。"),
        ("收藏计数会不会算错？",
         "toggle 在同一个事务里写 favorites 和 items.favorite_count；取消收藏用 MAX(favorite_count - 1, 0) 防止负数；"
         "事务外回读最新计数返回给前端。",
         "common.service.js:56-75",
         "并发重复收藏怎么办？——favorites 表有 UNIQUE(user_id, item_id)，重复插入会失败并回滚，计数不会多加。"),
        ("错误处理为什么不能返回堆栈？",
         "全局 errorHandler 只回业务码和友好文案，未预期异常打日志后返回 5000；避免泄露表名、文件路径、依赖版本。",
         "middleware/auth.js:54-64",
         "那怎么排查问题？——控制台打完整堆栈，只在服务端可见；对外永远是统一话术。"),
        ("密码是怎么存的？",
         "只存 bcrypt 哈希，登录用 compareSync 比对；响应经过 toPublicUser 白名单输出，只给 id/username/nickname/role，"
         "绝不返回 password_hash。",
         "auth.service.js:14-37",
         "为什么不用 MD5？——无盐、可被彩虹表反查；bcrypt 自带盐且计算慢，能显著提高暴力破解成本。"),
        ("登录失败为什么提示同一句话？",
         "用户不存在和密码错误都返回 1005「用户名或密码错误」，防止攻击者用提示差异枚举出有效用户名。",
         "auth.service.js:29-34",
         "那被禁用的账号呢？——单独返回 1003「账号已被禁用」，这属于管理策略，不涉及账号是否存在。"),
    ]),
    ("三、数据库设计", [
        ("为什么用 SQLite 而不是 MySQL？",
         "如实说明：本机没有 MySQL 服务，一天工期内安装并初始化风险高，所以开发态用 SQLite 单文件跑通；"
         "但另给了同构的 MySQL 8 DDL（字段、类型、外键、索引逐项对应），连接层集中在 db.js，切生产只替换成 mysql2 连接池。",
         "sql/schema.mysql.sql；db.js:5-19",
         "方言差异具体在哪？——datetime('now','localtime') 要换 NOW()，AUTOINCREMENT 换 AUTO_INCREMENT，其余结构一致。"),
        ("六张表是怎么设计的？",
         "users 账号与角色；categories 门类；items 项目主表（封面、视频、状态、浏览/收藏计数）；item_images 图集（1:N）；"
         "timeline_events 时间轴（1:N）；favorites 收藏中间表（M:N + 唯一约束）。",
         "schema.sqlite.sql 全文",
         "为什么图集不塞进 items 的 JSON 字段？——图集要排序、要单独增删，独立表可查询、可加索引和约束。"),
        ("建了哪些索引，依据是什么？",
         "items 上建 category_id（按门类筛）、status（移动端只看已发布）、title（搜索）；两张子表建 item_id（详情页按项目取）；"
         "favorites 建 user_id，并加 (user_id, item_id) 唯一约束。",
         "schema.sqlite.sql:48-50、62、74、82、86",
         "title 索引对 LIKE '%kw%' 有用吗？——左模糊用不上索引，数据量大了要换全文索引或前缀匹配。"),
        ("表结构改了怎么迁移？",
         "schema 用的是 CREATE TABLE IF NOT EXISTS，旧库不会重建；所以加字段走 ensureColumn：先 PRAGMA table_info 判断列是否存在，"
         "缺了才 ALTER TABLE ADD COLUMN，可重复执行。",
         "db.js:26-38",
         "为什么不删库重建？——会丢种子与演示数据，答辩现场重建风险大。"),
        ("浏览量为什么直接加 1，不建浏览记录表？",
         "目前只需要一个总浏览数，不做去重和明细，自增字段最省；如果要做 UV 统计，再建 view_log 表按用户/IP 去重。",
         "item.service.js:78-81",
         "并发下会不会丢？——SQL 是 view_count = view_count + 1，数据库层面是原子更新，不会丢。"),
    ]),
    ("四、PC 管理端（Vue 3 + Element Plus）", [
        ("axios 封装做了哪些事？",
         "拦截逻辑不在管理端里，而在 shared/http.js 的 createHttp：请求拦截自动加 Authorization；响应拦截判断业务码，0 直接返回 data，1002 清登录态并回调 onUnauthorized，其余统一弹错；网络层异常提示「请确认后端服务已启动」。管理端只在 request.js 注入两个 UI 回调：ElMessage 与跳 #/login。",
         "shared/http.js:19-61；admin/src/api/request.js:10-15",
         "页面里还要 try-catch 吗？——要，拦截器只负责提示，页面负责结束 loading 与回滚本地状态。"),
        ("路由守卫是怎么写的？",
         "beforeEach 里读 Pinia 的 isLogin：非 public 页面未登录跳 login；已登录再访问 login 直接进 dashboard；"
         "同时按 meta.title 设置文档标题。",
         "admin/src/router/index.js:21-30",
         "刷新后登录态为什么还在？——token 与用户信息持久化在 localStorage，store 初始化时读回。"),
        ("为什么用 hash 路由？",
         "createWebHashHistory，构建出来是纯静态文件，放到任何静态服务器都不用配 rewrite，直接丢 Nginx 目录就能跑。",
         "admin/src/router/index.js:21",
         "有什么缺点？——URL 带 # 不太好看，SEO 不友好；后台系统不需要 SEO，可以接受。"),
        ("Pinia 里为什么既存 state 又存 localStorage？",
         "state 负责组件响应式，localStorage 负责刷新后持久化；登录时两处一起写，退出时两处一起清，"
         "避免「界面已退出、请求还带旧 token」。",
         "admin/src/stores/user.js:15-28",
         "为什么不用 vuex？——Vue 3 官方推荐 Pinia，写法更短、TypeScript 友好，组合式 API 直接可用。"),
        ("列表页的搜索和分页怎么做的？",
         "查询对象只带非空条件（keyword / status / categoryId），分页或筛选变化时重新拉取；后端返回 total 驱动分页器。"
         "空字符串不下发，避免后端把空串当关键词。",
         "admin/src/views/ItemList.vue（loadData）",
         "做了输入防抖吗？——没有，回车或点按钮才触发；这点如实说明，不夸大成「已做防抖」。"),
        ("Element Plus 是全量引入吗？",
         "是全量引入，图标也全量注册，开发期省事但包体偏大；生产环境可以换 unplugin-vue-components 做按需引入。",
         "admin/src/main.js:1-22",
         "知道代价吗？——dist 体积变大、首屏稍慢，课程作业规模可以接受。"),
    ]),
    ("五、uni-app 移动端", [
        ("为什么移动端用 HBuilderX 项目结构而不是 CLI 工程？",
         "本机装有 HBuilderX，导入目录即可运行到 H5 / 小程序，不需要 npm 和构建脚本；代价是不能用 npm 装包，"
         "所以只用 uni 内置 API 与原生组件。",
         "mobile/manifest.json、pages.json",
         "和 CLI 的区别？——CLI 用 vite 配置和 npm 依赖；HBuilderX 由 IDE 内置编译器处理，入口是 manifest.json + pages.json。"),
        ("首页的分页和触底加载怎么实现的？",
         "onLoad 拉第 1 页；onReachBottom 里 page+1 再 concat；hasMore = 已加载条数 < total；loading 标志防重复请求；"
         "下拉刷新重置到第 1 页并 stopPullDownRefresh。",
         "mobile/pages/index/index.vue:83-140",
         "为什么用 concat 而不是 push(...arr)？——concat 每次都生成新数组，能稳定触发响应式更新。"),
        ("图片地址为什么要拼 BASE_URL？",
         "小程序和 App 不支持开发服务器的代理，相对路径 /uploads/... 会解析到错误域名；imageUrl() 统一拼上 BASE_URL，"
         "真机调试只改 config.js 一处。",
         "mobile/common/config.js:6-13",
         "真机怎么调？——把 BASE_URL 改成电脑的局域网 IP，并在微信开发者工具里勾选「不校验合法域名」。"),
        ("首页请求失败为什么是静默的？",
         "刚进页面就弹错误框体验很差，所以 catch 里不提示，列表为空时展示「没有匹配的项目」空状态；"
         "用户主动下拉刷新时才是明确意图，可以在那里暴露问题。",
         "mobile/pages/index/index.vue:101-105",
         "调试时怎么发现请求失败？——看控制台 Network，或临时把 catch 里的注释换成 console.error。"),
    ]),
    ("六、PC 门户与微信小程序（多端复用）", [
        ("同一个后端怎么支撑四个前端？契约在哪里？",
         "后端不感知端，只有一套 /api；端与端之间的约定集中在 shared/endpoints.js 的 createApi，"
         "它只依赖调用方注入进来的请求对象。管理端与门户各传 axios 实例，小程序传入把 wx.request 包成同形的适配层，"
         "所以四端调用的路径、参数名、错误码判断完全一致。",
         "shared/endpoints.js；shared/http.js；miniprogram/utils/contract.js",
         "为什么不各写一遍接口？——四份拷贝必然漂移；小程序不能跨目录 require，才用脚本镜像并加 --check 校验。"),
        ("shared/http.js 为什么做成工厂函数而不是直接 import axios？",
         "shared/ 不在任何前端工程的 node_modules 解析链上，裸 import 会让 Vite 构建失败；"
         "改成 createHttp(axios, opts) 之后依赖由调用方提供，还顺带解决「两端提示方式不同」——"
         "管理端注入 ElMessage 加 hash 跳转，门户注入 ElMessage 加弹登录框。",
         "shared/http.js:19-61；admin/src/api/request.js:10-15；portal/src/api/index.js:10-14",
         "代价是什么？——每个调用方都要传一次 axios；换来的是同一份拦截逻辑两端共用，改一处两端生效。"),
        ("小程序为什么能离线演示？降级条件是什么？",
         "utils/api.js 先探 /health 并缓存模式：在线走契约请求，离线直接读随包 data/snapshot.js；"
         "在线请求若报网络错误（不是业务码错误）且 config.allowFallback 为真，才切离线并重放同一操作，同时亮出「离线示例」徽标。"
         "离线收藏只写本机 storage，恢复在线后以服务器为准。",
         "miniprogram/utils/api.js:53-101；miniprogram/utils/local-store.js",
         "为什么 1002 不降级？——那说明后端在正常工作，只是登录失效，必须提示重新登录；当成离线反而把问题藏起来。"),
        ("小程序和后端怎么保证接口不漂移？",
         "小程序 require 只能解析 miniprogramRoot 以内的文件，不能引用 shared/；用 tools/sync-contract.mjs 把 "
         "endpoints.js 转成 CommonJS 镜像到 utils/contract.js，只差两行模块语法，--check 逐字比对，不一致就退出码 1。"
         "另有 export-snapshot 从真实接口导离线快照、check-mp 静态自检、sim-mp 运行时仿真（在线 36 项 + 离线 10 项）。",
         "miniprogram/tools/sync-contract.mjs、export-snapshot.mjs、check-mp.mjs、sim-mp.mjs",
         "怎么证明脚本真在跑？——开发者工具开自动化端口，官方 automator 在真实渲染层跑了 17 项断言并出 8 张截图，控制台 0 error。"),
    ]),
    ("七、AIGC 素材与合规", [
        ("素材怎么来的，怎么证明合规？",
         "全部 AIGC 生成后统一转 WebP；docs/prompts.md 记录每张图的提示词、工具、时间、尺寸，"
         "《素材来源与授权清单》逐条登记来源与授权，AI 生成图带「AI 生成」标识。",
         "server/docs/prompts.md；2420505247_万轩岩_素材来源与授权清单.docx",
         "有没有用网络图片？——没有，全部自产；UI 组件与图标走 Element Plus 的 MIT 许可，清单里有列。"),
        ("为什么统一转 WebP？",
         "同尺寸下体积约为 PNG 的 1/5 到 1/3，列表首屏明显更快；用 sharp 批量转码并限制宽度，避免直接上传大原图。",
         "server/scripts/build-assets.js",
         "兼容性怎么办？——主流浏览器与小程序都支持 WebP；不支持的旧环境可以留 JPG 兜底。"),
        ("非遗的史实怎么保证准确？",
         "视觉可以 AI 生成，但「流布地区、保护级别、传承人、入选年份」四个字段以公开名录为准，属于人工核对项；"
         "AI 只做画面，不编造史实。",
         "server/sql/seed.js",
         "老师问「这段历史哪来的」怎么答？——如实说按公开名录整理，具体条目以本地文旅部门公布为准，答辩前已复核。"),
        ("为什么只有一条讲解视频？",
         "视频生成成本高（5 秒约 50–100 credits），只做了苏绣一条；没有视频的项目 video_url 为空，"
         "前端按无视频渲染，不会出现空播放器。",
         "items.video_url 字段；mobile/pages/detail/detail.vue",
         "如果要求每个项目都有呢？——模板和字段都已经留好，补生成后只要写 video_url，前端不用改。"),
    ]),
    ("八、测试与部署", [
        ("怎么启动、怎么验证是通的？",
         "后端 node app.js（3000 端口），前端 npm run dev（5173，代理 /api 与 /uploads 到 3000）；"
         "验证方式：GET /api/health 返回 code 0 即表示服务正常。",
         "server/app.js:26-28；admin/vite.config.js",
         "端口被占用怎么办？——后端改 .env 里的 PORT，前端 vite 会自动顺延，或按提示指定端口。"),
        ("限流为什么自己写，不用 express-rate-limit？",
         "两个原因：一是少一个生产依赖，降低部署失败面；二是这个中间件只有八十行，窗口、计数、过期、清理四件事全在 "
         "middleware/rateLimit.js 里，老师可以让我逐行讲。阈值分两档——登录 10 次/5 分钟、通用 120 次/分钟，"
         "超限回 HTTP 429 加 Retry-After，业务码 1007。实测登录第 11 次就被拦。",
         "server/src/middleware/rateLimit.js；server/app.js:26-33",
         "为什么不用令牌桶？——固定窗口实现简单、边界情况少；令牌桶能削峰更平滑，但本项目是单机演示，收益不明显。"
         "多实例部署时我会换成 Redis 存计数，接口签名不用改。"),
        ("如果要部署到服务器，怎么放？",
         "admin 构建出 dist 放 Nginx 静态目录，/api 与 /uploads 反向代理到 3000；后端用 pm2 守护，DB_FILE 指到持久化目录；"
         "上线前把 JWT_SECRET 换成环境变量。",
         "README.md（部署章节）",
         "数据库要换 MySQL 吗？——生产建议换，导入 schema.mysql.sql，db.js 换成 mysql2 连接池即可。"),
    ]),
]

TALK = [
    ("被问到一个自己没把握的点时",
     "「这块我记不清具体第几行了，但我知道它在哪个文件、解决什么问题——我打开定位给你看。」"
     "然后按《源代码截图》的索引翻到对应图。承认记不清比硬编造安全，但必须能立刻定位。"),
    ("被问到没做的功能（评论、多角色权限）时",
     "「评论和多角色权限没做，原因是工期取舍：评论涉及内容审核链路，多角色要重做权限矩阵。"
     "标准做法我了解，评论需要先审后发加敏感词过滤，多角色用 RBAC。如果继续做，我先补评论审核。」"
     "注意：限流已经做了，不要说成没做。"),
    ("被问到哪些是 AI 写的时",
     "「AI 参与生成，但我逐行核对并改过。比如移动端第一次运行报缺 index.html，是我补的入口文件；"
     "video_url 字段是后期加的，用的是 ensureColumn 幂等迁移，不是删库重建。」举出具体改动，证明看得懂代码。"),
]

SELF_INTRO = [
    ("0:00–0:20　题目与目标",
     "「我做的是《非遗·迹》，一个本地非遗数字展馆：PC 管理端负责内容生产，移动端负责沉浸浏览，后端提供接口。"
     "选题理由是——前端展示与素材合规占分最高，而后端只需要清晰的 CRUD，适合一个人一周内做扎实。」"),
    ("0:20–0:50　技术栈与分层",
     "「后端 Express + SQLite，四层结构：路由挂权限、控制器取参、服务层写业务、db.js 管连接；"
     "PC 端 Vue 3 + Element Plus + Vite + Pinia；移动端是 HBuilderX 的 uni-app Vue3 工程，共用同一套接口。」"),
    ("0:50–1:20　三个技术点",
     "「第一，全部 SQL 参数化，列表的 where 只拼固定片段；第二，项目的新建和更新都用事务，三张表一次成功或全回滚；"
     "第三，鉴权用 JWT 加双中间件，写接口必须过 requireAdmin。」"),
    ("1:20–1:45　素材与合规",
     "「24 张素材全部 AIGC 生成，统一转 WebP。prompts.md 里逐条记了提示词、工具、时间，还记了文件 SHA-256——"
     "引擎不开放 seed，所以我用文件哈希保证可追溯，现场可以 certutil 校验。清单里逐条登记授权并标注 AI 生成。」"),
    ("1:45–2:00　不足与改进",
     "「不足有两点：数据库为了赶工期用了 SQLite，已有 MySQL 同构 DDL 可切；限流计数存在进程内，多实例部署要换 Redis。"
     "如果继续做，先把限流状态迁到 Redis，再把移动端发布到小程序。」"),
]


def doc_advisor():
    doc = setup_doc()
    cover(doc, "《非遗·迹》代码答辩提纲",
          "随机提问的应答索引 · 按代码定位回答",
          [f"学号：{SNO}　　姓名：{STUDENT}",
           "适用场景：现场答辩、教师随机抽问代码、自查复习",
           DATE])

    heading(doc, "使用说明", 1)
    para(doc, "这份提纲不是演讲稿，而是「被点到代码时」的应答索引。每一题按三层组织：")
    para(doc, "第一层给一句话结论，先用一句话把态度和答案立住；第二层给代码位置，指明在哪个文件第几行，"
              "让老师看到你确实写过、找得到；第三层给追问防守，提前堵住最常见的下一问。")
    para(doc, "建议顺序：先背熟下面的「十个数字」，再看自己最没底的两三个模块，最后照着第十节的骨架串一遍。"
              "其余内容不需要逐字背，记住「哪个文件解决什么问题」即可。")

    heading(doc, "一、先背这十个数字", 1)
    para(doc, "答辩时被问到规模、参数、限制，答不上具体数字最容易被判定「没参与开发」。这一张表必须张口就来。")
    table(doc, ["项目", "数值 / 结论", "出处"], NUMBERS, [2.4, 9.0, 4.6], size=9.5)

    qno = 0
    for sec_title, items in QA:
        heading(doc, sec_title, 1)
        for (q, a, where, follow) in items:
            qno += 1
            heading(doc, f"Q{qno}　{q}", 3)
            rich(doc, [("答：", True, ACCENT), (a, False, None)], size=11, space_after=3, line=1.4)
            rich(doc, [("代码指路：", True, GRAY), (where, False, GRAY)],
                 size=9.5, space_after=2, line=1.3)
            if follow:
                rich(doc, [("追问防守：", True, GRAY), (follow, False, GRAY)],
                     size=9.5, space_after=8, line=1.3)

    heading(doc, "九、被问住时的三段话术", 1)
    para(doc, "以下三句不是让你背，而是让你在紧张时不至于沉默或编造。核心原则：承认边界、给出定位、说明取舍。")
    for i, (t, body) in enumerate(TALK, start=1):
        heading(doc, f"{i}. {t}", 3)
        para(doc, body, size=11, line=1.4)

    heading(doc, "十、两分钟自述骨架", 1)
    para(doc, "如果答辩要求先自述再提问，按下面五段走，每段 20 秒左右，总时长控制在 1 分 50 秒，留 10 秒缓冲。")
    for t, body in SELF_INTRO:
        heading(doc, t, 3)
        para(doc, body, size=11, line=1.4)

    heading(doc, "十一、答辩前的最后检查", 1)
    for line in [
        "后端与前端都能启动：后端 3000 返回 code 0，前端 5173 能登录（admin / 123456）。",
        "电脑上打开《源代码截图》，确认 19 张图能正常显示，翻页不卡。",
        "准备好三个具体改动的例子（index.html 入口、ensureColumn 迁移、图集全量替换），证明看得懂代码。",
        "非遗四个字段（地区、级别、传承人、年份）按本地名录复核过，能说清来源。",
        "提前想好「如果只能再改一处，你改什么」——建议答：把限流计数迁到 Redis，或把 SQLite 换成 MySQL。",
    ]:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.4
        r = p.add_run(line)
        set_run_font(r, "宋体", 11)

    out = os.path.join(DOCS, f"{SNO}_{STUDENT}_代码答辩提纲.docx")
    out = safe_save(doc, out)
    print("[OK]", out)
    return out


def main():
    with open(os.path.join(DOCS, "_code_manifest.json"), "r", encoding="utf-8") as f:
        manifest = json.load(f)
    doc_screens(manifest)
    doc_advisor()


if __name__ == "__main__":
    main()
