# -*- coding: utf-8 -*-
"""
DOCX 表格列宽后处理

背景：表格由 HTML 转换而来，列宽为自动分配。当单元格里出现「T-24」这类
带连字符的编号时，Word 会在连字符处断行，把编号拆成 3–4 行，观感极差。
HTML 的 white-space / colgroup 不保证被转换器保留，因此在 DOCX 层面
直接写死列宽与「首列不换行」，效果稳定且可重复执行。

用法：python fix_table_widths.py
"""
import glob
import os

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Cm

DOCS = os.path.dirname(os.path.abspath(__file__))

# 版心宽度 16cm，各表列宽按内容长度分配，合计不超过 16cm
LAYOUTS = {
    # 接口用例表：输入与预期最长，编号与结论最窄
    ('编号', '接口', '输入', '预期结果', '实际结果', '结论'):
        [1.30, 4.80, 2.90, 3.30, 2.40, 1.30],
    # 功能用例表：操作步骤最长
    ('编号', '模块', '用例', '操作步骤', '预期', '结果'):
        [1.35, 1.60, 3.65, 4.05, 3.75, 1.20],
    # 缺陷记录表
    ('编号', '缺陷描述', '级别', '原因分析', '处理'):
        [1.35, 5.05, 1.20, 4.30, 4.05],
    # 素材清单表
    ('编号', '绑定项目', '素材', '生成工具', '处理方式', '授权与标识'):
        [1.35, 3.30, 2.90, 3.00, 3.00, 2.40],
    # 接口清单表
    ('方法', '路径', '鉴权', '请求参数', '响应 data', '说明'):
        [1.20, 4.05, 2.65, 3.15, 3.10, 1.70],
    # 功能清单表
    ('编号', '功能', '端', '优先级', '说明'):
        [1.35, 4.95, 1.60, 1.50, 6.55],
    # 用例统计表
    ('类别', '用例数', '通过', '失败', '通过率'):
        [4.00, 3.00, 3.00, 3.00, 3.00],
    # 表结构表
    ('表名', '字段', '类型', '约束与说明'):
        [3.20, 3.40, 2.90, 6.40],
    # 技术选型表
    ('层次', '选型', '备选方案', '选择理由'):
        [2.60, 3.50, 3.20, 6.70],
    # 答辩「十个数字」表
    ('项目', '数值 / 结论', '出处'):
        [2.90, 8.70, 4.40],
    # 限流策略表
    ('策略', '作用路径', '阈值', '超限响应'):
        [2.30, 5.30, 3.60, 4.80],
    # 安全检查场景表
    ('场景', '期望', '实际'):
        [8.60, 3.60, 3.60],
}

# 列数多、内容长的表降到 9pt，换取横向空间；其余保持 10.5pt
FONT_PT = {
    ('编号', '接口', '输入', '预期结果', '实际结果', '结论'): 9,
    ('编号', '模块', '用例', '操作步骤', '预期', '结果'): 9,
    ('方法', '路径', '鉴权', '请求参数', '响应 data', '说明'): 9,
    ('编号', '绑定项目', '素材', '生成工具', '处理方式', '授权与标识'): 9,
}


def set_no_wrap(cell):
    """首列禁止换行：给每个 run 加 w:noWrap 不生效，改在段落上设 keepLines 并用 noWrap 属性。"""
    tcPr = cell._tc.get_or_add_tcPr()
    for tag in ('w:noWrap',):
        if tcPr.find(qn(tag)) is None:
            el = tcPr.makeelement(qn(tag), {})
            tcPr.append(el)


def fix_table(table, widths, font_pt=None):
    table.autofit = False
    tblPr = table._tbl.tblPr
    # 明确写 100% 宽度，避免 Word 按内容重算
    layout = tblPr.find(qn('w:tblLayout'))
    if layout is None:
        layout = tblPr.makeelement(qn('w:tblLayout'), {})
        tblPr.append(layout)
    layout.set(qn('w:type'), 'fixed')
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            if idx < len(widths):
                cell.width = Cm(widths[idx])
    # 首列不换行（编号 T-24 之类不会被拆开）
    for row in table.rows:
        if row.cells:
            set_no_wrap(row.cells[0])
    if font_pt:
        from docx.shared import Pt
        for row in table.rows:
            for cell in row.cells:
                for para in cell.paragraphs:
                    for run in para.runs:
                        run.font.size = Pt(font_pt)



PAGE_W = 16.0          # 版心宽度（cm）
MIN_COL = 1.6          # 单列最小宽度


def auto_widths(table):
    """未手工指定列宽的表：按各列内容长度按比例分配，保证总宽不超过版心。

    权重取「该列最长单元格长度」与「平均长度」的折中，并设上下限，
    避免一列极长把其他列挤成一条缝。
    """
    if not table.rows:
        return None
    ncol = len(table.rows[0].cells)
    weights = []
    for c in range(ncol):
        lens = []
        for row in table.rows:
            if c < len(row.cells):
                lens.append(min(len(row.cells[c].text.strip()), 40))
        if not lens:
            weights.append(1.0)
            continue
        longest = max(lens)
        avg = sum(lens) / len(lens)
        weights.append(max(4.0, 0.65 * longest + 0.35 * avg))

    total = sum(weights)
    widths = [PAGE_W * w / total for w in weights]
    # 抬到最小宽度，再从最宽的列按比例扣回，保证总和不变
    deficit = sum(max(0.0, MIN_COL - w) for w in widths)
    if deficit > 0:
        widths = [max(MIN_COL, w) for w in widths]
        over = sum(widths) - PAGE_W
        if over > 0:
            spare = [w - MIN_COL for w in widths]
            ssum = sum(spare) or 1.0
            widths = [w - over * (s / ssum) for w, s in zip(widths, spare)]
    return [round(w, 2) for w in widths]


def cant_split(table):
    """整行不允许跨页拆断，避免一个单元格被切到两页。"""
    for row in table.rows:
        trPr = row._tr.get_or_add_trPr()
        if trPr.find(qn('w:cantSplit')) is None:
            trPr.append(trPr.makeelement(qn('w:cantSplit'), {}))



def keep_together(table):
    """小表整体不跨页：给除末行外的所有段落设 keepNext，把整表推到下一页。"""
    rows = table.rows
    for row in rows[:-1]:
        for cell in row.cells:
            for para in cell.paragraphs:
                para.paragraph_format.keep_with_next = True


def repeat_header(table):
    """大表跨页时首行作为表头重复。"""
    if not table.rows:
        return
    trPr = table.rows[0]._tr.get_or_add_trPr()
    if trPr.find(qn('w:tblHeader')) is None:
        trPr.append(trPr.makeelement(qn('w:tblHeader'), {}))


def main():
    total = 0
    # 单列表格多为代码块或单格说明，不做列宽处理
    for path in sorted(glob.glob(os.path.join(DOCS, '*.docx'))):
        if os.path.basename(path).startswith('~$'):
            continue
        doc = Document(path)
        hit = 0
        for table in doc.tables:
            if not table.rows:
                continue
            headers = tuple(c.text.strip() for c in table.rows[0].cells)
            if not table.rows or len(table.rows[0].cells) < 2:
                continue
            if headers in LAYOUTS:
                widths = LAYOUTS[headers]
                font = FONT_PT.get(headers)
            else:
                widths = auto_widths(table)
                font = None
            if not widths:
                continue
            fix_table(table, widths, font)
            cant_split(table)
            if len(table.rows) <= 8:
                keep_together(table)
            else:
                repeat_header(table)
            hit += 1
        if hit:
            doc.save(path)
            print('%s：修正 %d 张表' % (os.path.basename(path), hit))
            total += hit
    print('合计修正 %d 张表' % total)


if __name__ == '__main__':
    main()
