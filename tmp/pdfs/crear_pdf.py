from html.parser import HTMLParser
from pathlib import Path
import re

SRC = Path('tmp/pdfs/guia-estudio-tp2.html')
OUT = Path('output/pdf/guia-estudio-tp2-red-antisocial.pdf')
class Extract(HTMLParser):
    def __init__(self):
        super().__init__(); self.blocks=[]; self.stack=[]; self.buf=[]; self.table=False
    def handle_starttag(self, tag, attrs):
        if tag in ('h1','h2','h3','p','li','tr','div'):
            if tag=='tr': self.buf=[]
            self.stack.append(tag)
        elif tag=='br': self.buf.append(' ')
    def handle_endtag(self, tag):
        if tag=='td' or tag=='th': self.buf.append('  |  ')
        if tag in ('h1','h2','h3','p','li','tr','div'):
            txt=' '.join(''.join(self.buf).split())
            if tag=='tr': txt=txt.removesuffix('|').strip()
            if txt and tag!='div': self.blocks.append((tag,txt))
            if tag=='h1': self.blocks.append(('cover_title',txt))
            if tag=='h2': self.blocks.append(('pagebreak',''))
            if self.stack: self.stack.pop()
            if tag in ('p','li','h1','h2','h3','tr'): self.buf=[]
    def handle_data(self, data):
        if self.stack: self.buf.append(data)

p=Extract(); p.feed(SRC.read_text(encoding='utf-8-sig'))
blocks=[]
for tag,txt in p.blocks:
    if tag=='cover_title': continue
    if tag=='pagebreak': blocks.append((tag,''))
    elif tag=='li': blocks.append(('bullet',txt))
    elif tag=='tr': blocks.append(('row',re.sub(r'\s*\|\s*','   •   ',txt).strip(' •')))
    else: blocks.append((tag,txt))

W,H=595,842; ML=52; MR=52; TOP=58; BOTTOM=54; BODY=W-ML-MR
pages=[]; ops=[]; y=H-TOP; page_no=0
NAVY=(.08,.20,.34); BLUE=(.08,.43,.59); PALE=(.90,.95,.98); INK=(.14,.20,.28); MUTED=(.38,.45,.53)
def rgb(c): return ' '.join(f'{x:.3f}' for x in c)
def new_page():
    global ops,y,page_no
    if ops: pages.append(ops)
    page_no+=1; ops=[]; y=H-TOP
    ops.append(f'{rgb(BLUE)} rg {ML} {H-34} {BODY} 8 re f')
    ops.append(f'BT /F2 9 Tf {rgb(MUTED)} rg {ML} {H-47} Td (RED ANTI-SOCIAL NET  /  GUIA TP2) Tj ET')
def esc(s):
    b=s.encode('cp1252',errors='replace'); out=''
    for x in b:
        if x in (40,41,92): out+='\\'+chr(x)
        elif x<32 or x>126: out+='\\%03o'%x
        else: out+=chr(x)
    return out
def put(text,x,y,size,font='F1',color=INK):
    ops.append(f'BT /{font} {size} Tf {rgb(color)} rg {x:.1f} {y:.1f} Td ({esc(text)}) Tj ET')
def wrap(text,size,maxw=BODY):
    words=text.split(); lines=[]; line=''; maxchars=max(12,int(maxw/(size*.50)))
    for word in words:
        if len(line)+len(word)+(1 if line else 0)>maxchars:
            if line: lines.append(line)
            line=word
        else: line=(line+' '+word).strip()
    if line: lines.append(line)
    return lines

def ensure(h):
    global y
    if y-h<BOTTOM: new_page()
new_page()
for tag,text in blocks:
    if tag=='pagebreak':
        if y < H-TOP-70: new_page()
        continue
    if tag=='h1':
        y-=26; put(text,ML,y,29,'F2',NAVY); y-=34; continue
    if tag=='h2':
        ensure(40); y-=5; put(text,ML,y,19,'F2',NAVY); y-=7
        ops.append(f'{rgb(BLUE)} RG 1.5 w {ML} {y} m {W-MR} {y} l S'); y-=17; continue
    if tag=='h3':
        ensure(26); y-=5; put(text,ML,y,12,'F2',BLUE); y-=16; continue
    if tag=='row':
        lines=wrap(text,8.5,BODY-10); height=11*len(lines)+10; ensure(height)
        ops.append(f'{rgb(PALE)} rg {ML} {y-height+3} {BODY} {height} re f')
        yy=y-11
        for line in lines: put(line,ML+6,yy,8.5,'F1',INK); yy-=11
        y-=height+3; continue
    size=9.5; x=ML; color=INK
    if tag=='bullet': text='•  '+text; x=ML+4
    lines=wrap(text,size,BODY-(x-ML)); height=len(lines)*13+3; ensure(height)
    for line in lines: put(line,x,y,size,'F1',color); y-=13
    y-=4
# finish pages
if ops: pages.append(ops)
# append page numbers and bottom line
objects=[]
objects.append('<< /Type /Catalog /Pages 2 0 R >>')
page_ids=[]; content_ids=[]
# ids 1 catalog,2 pages,3/4 fonts; page and stream objects follow
for i,content in enumerate(pages):
    page_id=5+2*i; stream_id=page_id+1; page_ids.append(page_id); content_ids.append(stream_id)
objects.append('<< /Type /Pages /Kids ['+' '.join(f'{n} 0 R' for n in page_ids)+f'] /Count {len(pages)} >>')
objects.append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
objects.append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
for i,content in enumerate(pages):
    pn=i+1
    content.append(f'{rgb(MUTED)} RG 0.5 w {ML} 38 m {W-MR} 38 l S')
    content.append(f'BT /F1 8 Tf {rgb(MUTED)} rg {ML} 24 Td (Material de estudio  |  TP2 Persistencia documental) Tj ET')
    content.append(f'BT /F2 8 Tf {rgb(MUTED)} rg {W-MR-45} 24 Td (Pagina {pn}) Tj ET')
    stream='\n'.join(content).encode('latin1')
    objects.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {W} {H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {content_ids[i]} 0 R >>')
    objects.append(f'<< /Length {len(stream)} >>\nstream\n'.encode('ascii')+stream+b'\nendstream')
# assemble mixed string/bytes objects
pdf=bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); offsets=[0]
for obj in objects:
    offsets.append(len(pdf)); pdf.extend(f'{len(offsets)-1} 0 obj\n'.encode('ascii'))
    pdf.extend(obj if isinstance(obj,bytes) else obj.encode('latin1'))
    pdf.extend(b'\nendobj\n')
xref=len(pdf); pdf.extend(f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode())
for off in offsets[1:]: pdf.extend(f'{off:010d} 00000 n \n'.encode())
pdf.extend(f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF'.encode())
OUT.write_bytes(pdf)
print(f'PDF creado: {OUT.resolve()} | paginas: {len(pages)} | bytes: {len(pdf)}')



