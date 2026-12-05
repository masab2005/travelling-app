from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

src = Path('/home/user/model_labelling_run/model_assisted_labelling_report.md')
out = Path('/home/user/model_labelling_run/model_assisted_labelling_report.docx')
lines = src.read_text(encoding='utf-8').splitlines()
doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(0.65)
sec.bottom_margin = Inches(0.65)
sec.left_margin = Inches(0.75)
sec.right_margin = Inches(0.75)

styles = doc.styles
styles['Normal'].font.name = 'Aptos'
styles['Normal'].font.size = Pt(10)
styles['Normal'].paragraph_format.space_after = Pt(5)
for name, size, color in [('Title', 24, '1F4E79'), ('Heading 1', 16, '1F4E79'), ('Heading 2', 12, '2F5597')]:
    styles[name].font.name = 'Aptos Display'
    styles[name].font.size = Pt(size)
    styles[name].font.color.rgb = RGBColor.from_string(color)


def add_runs(paragraph, text):
    # A small inline formatter for bold text and code spans.
    parts = re.split(r'(\*\*.*?\*\*|`[^`]+`)', text)
    for part in parts:
        if not part:
            continue
        if part.startswith('**') and part.endswith('**'):
            paragraph.add_run(part[2:-2]).bold = True
        elif part.startswith('`') and part.endswith('`'):
            r = paragraph.add_run(part[1:-1])
            r.font.name = 'Consolas'
            r.font.size = Pt(9)
        else:
            paragraph.add_run(part)


def parse_row(line):
    return [cell.strip() for cell in line.strip().strip('|').split('|')]


def shade(cell, fill='D9EAF7'):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    tcPr.append(shd)


i = 0
first_title = True
while i < len(lines):
    raw = lines[i].strip()
    if not raw:
        i += 1
        continue
    if raw.startswith('|'):
        block = []
        while i < len(lines) and lines[i].strip().startswith('|'):
            block.append(parse_row(lines[i]))
            i += 1
        if len(block) >= 2 and all(re.fullmatch(r':?-{3,}:?', c.replace(' ', '')) for c in block[1]):
            block.pop(1)
        if not block:
            continue
        table = doc.add_table(rows=1, cols=len(block[0]))
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.style = 'Light Shading Accent 1'
        for j, value in enumerate(block[0]):
            cell = table.rows[0].cells[j]
            cell.text = ''
            p = cell.paragraphs[0]
            add_runs(p, value)
            for r in p.runs:
                r.bold = True
            shade(cell)
        for row in block[1:]:
            cells = table.add_row().cells
            for j in range(len(block[0])):
                value = row[j] if j < len(row) else ''
                cells[j].text = ''
                add_runs(cells[j].paragraphs[0], value)
        for row in table.rows:
            for cell in row.cells:
                cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        doc.add_paragraph().paragraph_format.space_after = Pt(1)
        continue
    if raw.startswith('# '):
        title = raw[2:].strip()
        if first_title:
            p = doc.add_paragraph(style='Title')
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            add_runs(p, title)
            first_title = False
        else:
            doc.add_heading(title, level=1)
        i += 1
        continue
    if raw.startswith('## '):
        doc.add_heading(raw[3:].strip(), level=1)
        i += 1
        continue
    if raw.startswith('### '):
        doc.add_heading(raw[4:].strip(), level=2)
        i += 1
        continue
    if raw.startswith('- '):
        p = doc.add_paragraph(style='List Bullet')
        add_runs(p, raw[2:])
        i += 1
        continue
    # Join a paragraph until a blank line or structural block.
    paragraph_lines = [raw]
    i += 1
    while i < len(lines) and lines[i].strip() and not lines[i].strip().startswith(('#', '|', '- ')):
        paragraph_lines.append(lines[i].strip())
        i += 1
    p = doc.add_paragraph()
    add_runs(p, ' '.join(paragraph_lines))

# Add footer page number field.
for section in doc.sections:
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run('Model-Assisted Labelling Report  |  Page ')
    fld = OxmlElement('w:fldSimple')
    fld.set(qn('w:instr'), 'PAGE')
    footer._p.append(fld)

doc.save(out)
print(out)
