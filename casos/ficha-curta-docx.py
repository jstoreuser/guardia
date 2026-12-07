# FICHA-CURTA.md -> FICHA-CURTA.docx, for sending to someone who will fill it in Word or Google Docs.
# python ficha-curta-docx.py   (no library needed: a .docx is a zip of three XML files)
import re
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

DIR = Path(__file__).parent
md = (DIR / 'FICHA-CURTA.md').read_text(encoding='utf-8').replace('\r\n', '\n')


def run(text, bold=False, italic=False, color=None, size=None):
    props = ''.join([
        '<w:b/>' if bold else '', '<w:i/>' if italic else '',
        f'<w:color w:val="{color}"/>' if color else '', f'<w:sz w:val="{size}"/>' if size else '',
    ])
    return f'<w:r>{f"<w:rPr>{props}</w:rPr>" if props else ""}<w:t xml:space="preserve">{escape(text)}</w:t></w:r>'


def inline(text, **kw):
    """**bold** and `code` inside a line"""
    out = []
    for part in re.split(r'(\*\*[^*]+\*\*|`[^`]+`)', text):
        if not part:
            continue
        if part.startswith('**'):
            out.append(run(part[2:-2], bold=True, **kw))
        elif part.startswith('`'):
            out.append(run(part[1:-1], **kw))
        else:
            out.append(run(part, **kw))
    return ''.join(out)


def para(runs, space_after=120, shade=None, border=False):
    ppr = f'<w:spacing w:after="{space_after}"/>'
    if border:
        ppr += '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="999999"/></w:pBdr>'
    if shade:
        ppr += f'<w:shd w:val="clear" w:color="auto" w:fill="{shade}"/>'
    return f'<w:p><w:pPr>{ppr}</w:pPr>{runs}</w:p>'


body = []
for line in md.split('\n'):
    s = line.strip()
    if s == '---' or not s:
        continue
    if s.startswith('# '):
        body.append(para(run(s[2:], bold=True, size=36), 240))
    elif s.startswith('## '):
        body.append(para(run(s[3:], bold=True, size=28, color='7A4E1D'), 120))
    elif s.startswith('> '):
        ex = s[2:].strip('_')
        body.append(para(run('Exemplo (Rubén): ', italic=True, color='888888', size=18) + run(ex, italic=True, color='888888', size=18), 80))
        body.append(para(run('Resposta: ', bold=True), 360, shade='F3EEE4', border=True))
    elif s.startswith('**') and re.match(r'\*\*\d+\.', s):
        body.append(para(inline(s), 60))
    elif s == '**Livre:**':
        body.append(para(run('Livre', bold=True, size=28, color='7A4E1D'), 120))
        body.append(para(run(' '), 1200, shade='F3EEE4', border=True))
    else:
        body.append(para(inline(s), 160))

doc = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
       '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
       + ''.join(body) +
       '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>'
       '</w:body></w:document>')
types = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
         '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
         '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
         '<Default Extension="xml" ContentType="application/xml"/>'
         '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
         '</Types>')
rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        '</Relationships>')
out = DIR / 'FICHA-CURTA.docx'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', types)
    z.writestr('_rels/.rels', rels)
    z.writestr('word/document.xml', doc)
print('escrito', out)
