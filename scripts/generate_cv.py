"""Generate the two-page banking CV from content/cv.json.

Requires reportlab, pillow and svglib. Pass an optional destination path.
"""

import json
import os
import sys
from pathlib import Path
from xml.sax.saxutils import escape

from PIL import Image, ImageChops
from reportlab import rl_config
from reportlab.graphics import renderPDF
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from svglib.svglib import svg2rlg
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

rl_config.useA85 = 0
ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'content/cv.json').read_text(encoding='utf-8'))
DEST = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'public/Ta-Anh-Luan-CV.pdf'

font_dirs = [
    Path(os.environ.get('CV_FONT_DIR', '/System/Library/Fonts/Supplemental')),
    Path('/usr/share/fonts/truetype/liberation2'),
    Path('/usr/share/fonts/truetype/dejavu'),
]
font_pairs = (
    ('Arial.ttf', 'Arial Bold.ttf', 'Georgia.ttf'),
    ('LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf', 'LiberationSerif-Regular.ttf'),
    ('DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSerif.ttf'),
)
for directory in font_dirs:
    match = next((pair for pair in font_pairs if all((directory / font).is_file() for font in pair[:2])), None)
    if match:
        regular, bold, serif = (directory / font for font in match)
        break
else:
    raise RuntimeError('Set CV_FONT_DIR to a directory containing Arial, Liberation Sans or DejaVu Sans.')
for alias, font in [('CVSans', regular), ('CVSans-Bold', bold), ('CVSerif', serif if serif.is_file() else regular)]:
    pdfmetrics.registerFont(TTFont(alias, str(font)))
pdfmetrics.registerFontFamily('CVSans', normal='CVSans', bold='CVSans-Bold')

ink = HexColor('#28231F')
muted = HexColor('#4C4741')
bronze = HexColor('#764B22')
gold = HexColor('#B4915E')
rule = HexColor('#D8D0C4')

width, height = A4
left = 44
right = width - left
footer_y = 35
DEST.parent.mkdir(parents=True, exist_ok=True)
doc = canvas.Canvas(str(DEST), pagesize=A4, pageCompression=1)
doc.setTitle(f'{DATA["name"]} | {DATA["title"]}')
doc.setAuthor(DATA['name'])
doc.setSubject('Digital banking product delivery, business analysis and Agentic AI workflow')
doc.setCreator('Tạ Anh Luận Portfolio')

styles = {
    'body': ParagraphStyle('body', fontName='CVSans', fontSize=10.5, leading=14.9, textColor=ink, alignment=TA_LEFT),
    'bullet': ParagraphStyle('bullet', fontName='CVSans', fontSize=10.4, leading=14.4, textColor=ink, leftIndent=12, bulletIndent=1, bulletFontName='CVSans', bulletFontSize=9.5, bulletColor=bronze),
    'brief': ParagraphStyle('brief', fontName='CVSans', fontSize=10.1, leading=14.3, textColor=muted),
    'links': ParagraphStyle('links', fontName='CVSans', fontSize=9.2, leading=14.2, textColor=muted),
}

def line(y, color=rule, weight=.55):
    doc.setStrokeColor(color)
    doc.setLineWidth(weight)
    doc.line(left, y, right, y)

def text(x, y, label, font='CVSans', size=10, color=ink):
    doc.setFont(font, size)
    doc.setFillColor(color)
    doc.drawString(x, y, label)

def right_text(y, label, font='CVSans', size=9.5, color=muted):
    doc.setFont(font, size)
    doc.setFillColor(color)
    doc.drawRightString(right, y, label)

def paragraph(top, markup, style='body', bullet=None, x=left, end=right):
    block = Paragraph(markup, styles[style], bulletText=bullet)
    _, h = block.wrap(end - x, height)
    block.drawOn(doc, x, top - h)
    return top - h

def link(label, url):
    return f'<link href="{escape(url)}" color="#764B22"><u>{escape(label)}</u></link>'

def section(top, title, bookmark):
    doc.bookmarkHorizontalAbsolute(bookmark, top + 8)
    doc.addOutlineEntry(title, bookmark, 0)
    text(left, top - 11, title.upper(), 'CVSans-Bold', 10.4, bronze)
    line(top - 18)
    return top - 29

logo_dir = ROOT / 'public/logos'
logo_width = 66
role_left = left + logo_width + 15
dark_logos = {'axon.webp', 'home-credit.webp', 'cole.png'}

def logo(name, top, directory=logo_dir):
    path = directory / name
    if not path.is_file():
        return
    if path.suffix == '.svg':
        drawing = svg2rlg(str(path))
        w, h = drawing.width, drawing.height
    else:
        photo = Image.open(path).convert('RGBA')
        if name in {'abbank.png', 'bic-bank.png'}:
            rgb = photo.convert('RGB')
            contrast = ImageChops.difference(rgb, Image.new('RGB', photo.size, 'white')).convert('L')
            box = contrast.point(lambda level: 255 if level > 42 else 0).getbbox()
        else:
            box = photo.getchannel('A').getbbox()
        if box:
            photo = photo.crop(box)
        photo.thumbnail((480, 160), Image.Resampling.LANCZOS)
        w, h = photo.size
    on_dark = name in dark_logos
    padding = 4 if on_dark else 1
    tile_height = 22
    scale = min((logo_width - padding * 2) / w, (tile_height - 4) / h)
    x = left + (logo_width - w * scale) / 2
    y = top - (tile_height + h * scale) / 2
    if on_dark:
        doc.setFillColor(HexColor('#30251F'))
        doc.roundRect(left, top - tile_height, logo_width, tile_height, 2, stroke=0, fill=1)
    if path.suffix == '.svg':
        drawing.scale(scale, scale)
        renderPDF.draw(drawing, doc, x, y)
    else:
        doc.drawImage(ImageReader(photo), x, y, w * scale, h * scale, mask='auto')

def position(top, job, recent=False):
    marks = [mark for mark in job.get('logos', ()) if (logo_dir / mark).is_file()]
    for index, mark in enumerate(marks):
        logo(mark, top - 1 - index * 24)
    font_size = 12 if recent else 11.25
    baseline = top - 11
    company = job['company']
    dates = job['period']
    if pdfmetrics.stringWidth(company, 'CVSans-Bold', font_size) + pdfmetrics.stringWidth(dates, 'CVSans', 9.5) + 15 >= right - role_left:
        raise ValueError(f'{company} heading overlaps its dates')
    text(role_left, baseline, company, 'CVSans-Bold', font_size)
    right_text(baseline, dates, size=9.1)
    points = ' '.join(job['bullets'])
    role = escape(job['role'])
    if recent:
        top_content = paragraph(top - 17, role, 'brief', x=role_left) - 2
        bottom = paragraph(top_content, escape(points), 'bullet', '•', x=role_left)
    else:
        bottom = paragraph(top - 16, f'<b>{role}</b> · {escape(points)}', 'brief', x=role_left)
    return min(bottom, top - 24 * len(marks)) - (9 if recent else 6)


def footer(page, bottom):
    assert bottom > footer_y + 17, f'Page {page} collides with footer at y={bottom}'
    line(footer_y + 12)
    text(left, footer_y, 'TẠ ANH LUẬN', 'CVSans-Bold', 8.5, muted)
    right_text(footer_y, f'{page} / 2', size=8.5)
    doc.showPage()

# Page 1: professional positioning, recent experience and current AI practice.
line(height - 42, gold, 2)
text(left, height - 85, DATA['name'], 'CVSerif', 37)
text(left, height - 112, DATA['title'], 'CVSans-Bold', 17, bronze)

email = DATA['email']
phone = DATA['phone']
tel = '+' + ''.join(character for character in phone if character.isdigit())
portfolio = DATA['portfolio']
contacts = ' · '.join([
    escape(DATA['location']),
    link(phone, f'tel:{tel}'),
    link(email, f'mailto:{email}'),
    link('LinkedIn', DATA['linkedin']),
    link('Portfolio', portfolio),
])
y = paragraph(height - 124, contacts, 'links')
y = paragraph(y - 13, escape(DATA['summary']))
for label, detail in DATA['expertise']:
    y = paragraph(y - 3, f'<b>{escape(label)}</b> · {escape(detail)}', 'brief')

y = section(y - 15, 'Recent experience', 'recent')
for job in DATA['recent']:
    y = position(y, job, recent=True)

y = section(y - 4, 'Agentic AI for product discovery', 'agentic-ai')
y = paragraph(y, escape(DATA['agenticAI']))
y = paragraph(y - 5, link('Portfolio · Selected Work', f'{portfolio}#work'), 'brief')
footer(1, y)

# Page 2: earlier experience, teaching, education and credentials.
line(height - 42, gold, 2)
text(left, height - 75, DATA['name'], 'CVSerif', 29)
text(left, height - 94, DATA['title'], 'CVSans-Bold', 11.9, bronze)
y = section(height - 112, 'Additional experience', 'additional')
for job in DATA['earlier']:
    y = position(y, job)

y = section(y - 4, 'Teaching', 'teaching')
mentoring = DATA['mentoring']
logo(mentoring['logo'], y)
y = paragraph(
    y,
    f'<b>{link(mentoring["organization"], mentoring["url"])} · {escape(mentoring["title"])}</b><br/>'
    f'{escape(mentoring["description"])}',
    x=role_left,
)

y = section(y - 9, 'Education', 'education')
education = DATA['education']
logo(education['logo'], y + 1, ROOT / 'content')
text(role_left, y - 9, education['school'], 'CVSans-Bold', 11.4)
right_text(y - 9, education['period'], size=9.1)
y = paragraph(y - 15, escape(education['study']), 'brief', x=role_left)

y = section(y - 9, 'Certifications and training', 'credentials')

# Neutral category markers keep unverified issuers out of the document.
def credential_marker(center_y, score=False):
    center_x = left + logo_width / 2
    doc.setFillColor(HexColor('#F4ECE0'))
    doc.roundRect(center_x - 9, center_y - 8, 18, 16, 2, stroke=0, fill=1)
    doc.setStrokeColor(bronze)
    doc.setLineWidth(.7)
    doc.roundRect(center_x - 4.5, center_y - 4.5, 9, 9, 1, stroke=1, fill=0)
    if score:
        for offset, bar in [(-2.6, 2.6), (0, 4.5), (2.6, 6.3)]:
            doc.line(center_x + offset, center_y - 2.6, center_x + offset, center_y - 2.6 + bar)
    else:
        doc.line(center_x - 2.5, center_y, center_x - .5, center_y - 2)
        doc.line(center_x - .5, center_y - 2, center_x + 2.7, center_y + 2.5)

split = left + 275
right_bottom = y + 2
for item in DATA['credentials']['training']:
    title = escape(item['title'])
    detail = f'<br/>{escape(item["detail"])}' if item.get('detail') else ''
    right_bottom = paragraph(right_bottom, title + detail, 'brief', x=split + 9) - 2

left_bottom = y + 2
for item in DATA['credentials']['certifications']:
    marker_top = left_bottom
    title = escape(item['title'])
    left_bottom = paragraph(
        left_bottom, f'<b>{title}</b> · {escape(item["detail"])}', 'brief',
        x=role_left, end=split - 14,
    ) - 2
    mark = item.get('logo')
    if mark and (logo_dir / mark).is_file():
        logo(mark, marker_top + 2)
        left_bottom = min(left_bottom, marker_top - 22)
    else:
        credential_marker(marker_top - 7, item.get('score', False))

doc.setStrokeColor(rule)
doc.setLineWidth(.55)
doc.line(split - 7, y, split - 7, min(left_bottom, right_bottom) + 2)
footer(2, min(left_bottom, right_bottom))
doc.save()
