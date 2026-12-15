# -*- coding: utf-8 -*-
"""按课程要求打包两个压缩包：
学号-姓名-综合大作业-doc.zip  （文档 + 素材台账 + PC 门户截图 + 2 分钟演示录屏）
学号-姓名-综合大作业-src.zip  （完整源码：后端 / 管理端 / 门户 / 移动端 / 小程序 / 共用层，剔除依赖与产物）
"""
import os
import zipfile

ROOT = r'C:\Users\ASUS\WorkBuddy\2026-12-12-22-31-36\heritage-museum'
DESK = os.path.join(os.path.expanduser('~'), 'Desktop')
PREFIX = '2420505247-万轩岩-综合大作业'

# 注意：不能把 'data' 放进全局排除项——miniprogram/data/snapshot.js 是必交的离线快照，
# 只有 server/data（SQLite 运行库）需要剔除，见 add_tree 内的定向判断。
EXCLUDE_DIRS = {'node_modules', 'dist', 'unpackage', '_raw', 'html', '_code_html', '.git',
                '__pycache__', '.workbuddy', '.tmp-mp', '.tmp-video'}
EXCLUDE_FILES = {'.DS_Store', 'Thumbs.db'}


def add_tree(zf, base, arc_root):
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS and not d.startswith('.tmp')]
        # 只剔除后端运行库目录，保留小程序随包快照
        if os.path.relpath(dirpath, base).replace('\\', '/') == 'server/data':
            dirnames[:] = []
        for fn in filenames:
            if fn in EXCLUDE_FILES or fn.endswith('.log') or fn.startswith('_pv_') or fn.endswith('.pdf') or fn.endswith('.db') or fn.endswith('.db-wal') or fn.endswith('.db-shm') or fn.endswith('.mp4'):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, base)
            zf.write(full, os.path.join(arc_root, rel))


doc_zip = os.path.join(DESK, PREFIX + '-doc.zip')
with zipfile.ZipFile(doc_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    docs = os.path.join(ROOT, 'docs')
    for fn in sorted(os.listdir(docs)):
        if fn.endswith('.docx'):
            zf.write(os.path.join(docs, fn), fn)
    prompts = os.path.join(ROOT, 'server', 'docs', 'prompts.md')
    if os.path.exists(prompts):
        zf.write(prompts, os.path.join('素材台账', 'prompts.md'))
    # PC 门户验收截图：按分辨率归档，作为「前端实现可运行」的证据
    shots = os.path.join(docs, 'portal-shots')
    if os.path.isdir(shots):
        for fn in sorted(os.listdir(shots)):
            if fn.lower().endswith(('.jpg', '.png')):
                zf.write(os.path.join(shots, fn), os.path.join('PC门户截图', fn))
    # 答辩 2 分钟演示录屏（课程交付项 4）：随文档包提交，不放源码包
    for fn in sorted(os.listdir(docs)):
        if fn.lower().endswith('.mp4'):
            zf.write(os.path.join(docs, fn), fn)

src_zip = os.path.join(DESK, PREFIX + '-src.zip')
with zipfile.ZipFile(src_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    add_tree(zf, ROOT, 'heritage-museum')

for p in (doc_zip, src_zip):
    print(f'{os.path.basename(p)}\t{round(os.path.getsize(p)/1024/1024, 2)} MB')
