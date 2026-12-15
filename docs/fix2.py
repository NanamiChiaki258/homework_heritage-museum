# -*- coding: utf-8 -*-
"""补一次收尾括号：table 块结尾由 `]],` 修正为 `]]),`"""
import io

p = r'C:\Users\ASUS\WorkBuddy\2026-12-12-22-31-36\heritage-museum\docs\content.py'
src = io.open(p, encoding='utf-8').read()
lines = src.split('\n')
n = 0
for i, ln in enumerate(lines):
    if ln.strip() == ']],':
        lines[i] = ln.replace(']],', ']]),')
        n += 1
io.open(p, 'w', encoding='utf-8').write('\n'.join(lines))
print('fixed closings:', n)
