# -*- coding: utf-8 -*-
"""一次性修正 content.py 中 table 结构的括号形态：
把 ('table', ([表头], [行...])) 统一为 ('table', [[表头], [行...]])
（列表形态更好写，且不会再出现括号不配对）"""
import io
import re

p = r'C:\Users\ASUS\WorkBuddy\2026-12-12-22-31-36\heritage-museum\docs\content.py'
src = io.open(p, encoding='utf-8').read()
lines = src.split('\n')

out = []
in_table = False
for ln in lines:
    if "('table', ([" in ln:
        in_table = True
        out.append(ln.replace("('table', ([", "('table', [["))
        continue
    if in_table:
        stripped = ln.strip()
        if stripped in ('])),', ']),'):
            out.append(ln.replace('])),', ']],').replace(']),', ']],'))
            in_table = False
            continue
    out.append(ln)

io.open(p, 'w', encoding='utf-8').write('\n'.join(out))
print('table blocks normalized')
