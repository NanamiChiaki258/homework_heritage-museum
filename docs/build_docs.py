# -*- coding: utf-8 -*-
"""
交付文档生成器：按 doc-formatter 的 HTML 版式契约（正文宋体小四、首行缩进 2em、
h1/h2 标题语义、nav.doc-toc 目录、@page 页脚页码、封面独立成节并重起页码）
批量产出 5 份 HTML，再交 convert_doc.py 转 DOCX。

用法：python build_docs.py            # 只生成 html
"""
import os
import html as H

OUT_DIR = os.path.join(os.path.dirname(__file__), 'html')
os.makedirs(OUT_DIR, exist_ok=True)

STUDENT = '万轩岩'
STUDENT_NO = '2420505247'
COURSE = '网页前端技术 · 综合大作业'
DATE = '2026 年 12 月'

CSS = """
@page { @bottom-center { content: "第 " counter(page) " 页"; } }
@page cover { @bottom-center { content: none; } }
section[role="cover"] { page: cover; }

body { font-family: "SimSun", "宋体", serif; font-size: 12pt; color: #1f1c19; line-height: 1.75; }
p { font-family: "SimSun", "宋体", serif; font-size: 12pt; text-indent: 2em; margin: 6pt 0; text-align: justify; }
p.noindent { text-indent: 0; }
h1 { font-family: "SimSun", "宋体", serif; font-size: 16pt; font-weight: bold; color: #3f2f24;
     margin: 18pt 0 8pt; padding-bottom: 4pt; border-bottom: 1px solid #cbb9a6; }
h2 { font-family: "SimSun", "宋体", serif; font-size: 13.5pt; font-weight: bold; color: #4a3728; margin: 12pt 0 6pt; }
h3 { font-family: "SimSun", "宋体", serif; font-size: 12pt; font-weight: bold; color: #4a3728; margin: 10pt 0 4pt; }
table { border-collapse: collapse; width: 100%; margin: 8pt 0 10pt; font-size: 10.5pt; }
th { background-color: #f4efe7; border: 0.5pt solid #b9a892; padding: 5pt 6pt;
     font-family: "SimSun", "宋体", serif; font-weight: bold; text-align: left; }
td { border: 0.5pt solid #cdbfae; padding: 5pt 6pt; font-family: "SimSun", "宋体", serif; vertical-align: top; }
ul, ol { margin: 6pt 0 8pt 0; padding-left: 24pt; }
li { font-family: "SimSun", "宋体", serif; font-size: 12pt; line-height: 1.7; }
.note { background-color: #fbf6ee; border-left: 3pt solid #c8a97e; padding: 8pt 10pt; margin: 8pt 0;
        font-size: 10.5pt; text-indent: 0; }
.code { font-family: "Consolas", monospace; font-size: 9.5pt; background-color: #f6f4f0;
        border: 0.5pt solid #d8cfc2; padding: 8pt 10pt; margin: 8pt 0; text-indent: 0; white-space: pre-wrap; }
.toc-title { font-size: 16pt; font-weight: bold; text-align: center; margin: 0 0 14pt; text-indent: 0; }
.toc-list, .toc-list ol, .toc-list ul { list-style: none; padding-left: 0; margin: 0; }
.toc-list > li { font-size: 12pt; line-height: 2.1; }
.toc-list ol { padding-left: 22pt; }
.toc-list ol li { font-size: 10.5pt; line-height: 1.9; }
.toc-list a { color: #1f1c19; text-decoration: none; }
.cover-wrap { text-align: center; padding-top: 120pt; }
.cover-kicker { font-size: 10.5pt; letter-spacing: 4pt; color: #8a7561; text-indent: 0; }
.cover-title { font-size: 30pt; font-weight: bold; color: #2f2118; letter-spacing: 6pt; margin: 26pt 0 10pt; text-indent: 0; }
.cover-sub { font-size: 14pt; color: #4a3728; margin: 0 0 40pt; text-indent: 0; }
.cover-meta { font-size: 12pt; line-height: 2.4; color: #3f2f24; text-indent: 0; }
.cover-line { width: 120pt; border-top: 1px solid #a08b75; margin: 26pt auto; }
"""


def render_blocks(blocks):
    out = []
    for kind, val in blocks:
        if kind == 'h2':
            out.append(f'<h2>{H.escape(str(val))}</h2>')
        elif kind == 'h3':
            out.append(f'<h3>{H.escape(str(val))}</h3>')
        elif kind == 'p':
            out.append(f'<p>{H.escape(str(val))}</p>')
        elif kind == 'p0':
            out.append(f'<p class="noindent">{H.escape(str(val))}</p>')
        elif kind == 'note':
            out.append(f'<p class="note">{H.escape(str(val))}</p>')
        elif kind == 'ul':
            out.append('<ul>' + ''.join(f'<li>{H.escape(str(x))}</li>' for x in val) + '</ul>')
        elif kind == 'ol':
            out.append('<ol>' + ''.join(f'<li>{H.escape(str(x))}</li>' for x in val) + '</ol>')
        elif kind == 'code':
            out.append('<p class="code">' + H.escape(val).replace('\n', '<br/>') + '</p>')
        elif kind == 'table':
            head = val[0]
            rows = val[1] if len(val) == 2 else val[1:]
            th = ''.join(f'<th>{H.escape(str(c))}</th>' for c in head)
            body = ''.join('<tr>' + ''.join(f'<td>{H.escape(str(c))}</td>' for c in r) + '</tr>' for r in rows)
            out.append(f'<table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>')
    return '\n'.join(out)


def build(doc):
    chapters = doc['chapters']
    toc_items = []
    body = []
    for i, (title, blocks) in enumerate(chapters, start=1):
        sid = f'section-{i}'
        toc_items.append(f'<li><a href="#{sid}">{title}</a></li>')
        hs = [b for b in blocks if b[0] == 'h2']
        sub = ''
        if hs:
            sub = '<ol>' + ''.join(f'<li><a href="#{sid}">{H.escape(str(t))}</a></li>' for _, t in hs) + '</ol>'
        toc_items[-1] = toc_items[-1].replace('</li>', sub + '</li>')
        body.append(f'<section class="chapter"{" data-page-restart=\"1\"" if i == 1 else ""}>'
                    f'<h1 id="{sid}">{title}</h1>' + render_blocks(blocks) + '</section>')

    cover = f'''
<section role="cover">
  <div class="cover-wrap">
    <p class="cover-kicker">{doc["kicker"]}</p>
    <p class="cover-title">{doc["title"]}</p>
    <p class="cover-sub">{doc["subtitle"]}</p>
    <div class="cover-line"></div>
    <p class="cover-meta">项目名称：《非遗·迹》本地非遗数字展馆<br/>
    课程：{COURSE}<br/>
    学号：{STUDENT_NO}　姓名：{STUDENT}<br/>
    完成日期：{DATE}</p>
  </div>
</section>
<section role="cover">
<nav class="doc-toc" aria-label="文档目录">
  <p class="toc-title">目　录</p>
  <ol class="toc-list">{''.join(toc_items)}</ol>
</nav>
</section>'''

    return f'''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"/>
<title>{doc["title"]}</title><style>{CSS}</style></head>
<body>{cover}{''.join(body)}</body></html>'''


def main():
    from content import DOCS
    for doc in DOCS:
        path = os.path.join(OUT_DIR, doc['file'] + '.html')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(build(doc))
        print('[html]', path)


if __name__ == '__main__':
    main()
