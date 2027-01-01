"""Render guide.md as four printable A4 lesson sheets. Run with Python 3 and ReportLab."""
from pathlib import Path
import json
import re
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth

root = Path(__file__).resolve().parent
W, H = A4
pdf = canvas.Canvas(str(root / "Star-Catcher.pdf"), pagesize=A4, invariant=1)
pdf.setTitle("Star Catcher | Byteblox trainer guide")
pdf.setAuthor("Byteblox")
ink, soft, violet, teal = "#192442", "#455774", "#5838BA", "#087769"
light, white = "#F2F3FC", "#FFFFFF"
palette = {"Events":"#F7C244", "Movement":"#2763BD", "Appearance":"#7440C6",
           "Sound":"#A7389D", "Variables":"#AB4109"}
ship, star = json.loads((root / "star-catcher.pocket").read_text())["art"]


def box(x, y, w, h, fill, r=0):
    pdf.setFillColor(HexColor(fill))
    pdf.roundRect(x, H-y-h, w, h, r, stroke=0, fill=1)


def label(x, y, text, size=11, color=ink, bold=False, align="left"):
    pdf.setFillColor(HexColor(color))
    pdf.setFont("Helvetica-Bold" if bold else "Helvetica", size)
    draw = {"left":pdf.drawString, "right":pdf.drawRightString, "middle":pdf.drawCentredString}
    draw[align](x, H-y, text)


def sprite(x, y, data, scale, color):
    for j, row in enumerate(data):
        for i in range(8):
            if row & (128 >> i):
                box(x+i*scale, y+j*scale, scale+.12, scale+.12, color)


def paragraph(x, y, width, text, size=11, leading=14, color=ink):
    for line in simpleSplit(text, "Helvetica", size, width):
        label(x, y, line, size, color)
        if "https://byteblox.netlify.app" in line:
            pdf.linkURL("https://byteblox.netlify.app", (x,H-y-2,x+width,H-y+size))
        y += leading
    return y


def diagram(y, rows):
    # A separate category column lets a trainer locate each colour in the toolbox.
    box(39,y,W-78,len(rows)*24+19+rows.count("")*0,light,9)
    y += 8
    for row in rows:
        if not row:
            y += 24
            continue
        group, text = row.split(" | ")
        parts = re.split(r"(\[[^\]]+\])", text)
        def width(part):
            if part == "[<->]":
                return 40
            if part == "[flag]":
                return 22
            if part.startswith("["):
                return stringWidth(part[1:-1],"Helvetica-Bold",10)+16
            return stringWidth(part,"Helvetica-Bold",10.5)
        color = palette[group]
        label(52,y+16,group,9.5,soft,True)
        x = 152
        total = sum(width(p) for p in parts)+21
        assert x+total < W-41, text
        box(x,y,total,24.2,color,4)
        box(x+13,y+22,18,5,color,2)
        if group=="Events":
            box(x+4,y-3,48,10,color,5)
        x += 10
        for part in parts:
            n = width(part)
            if part=="[flag]":
                box(x+3,y+5,1.7,14,ink)
                box(x+5,y+5,12,8,teal,1)
            elif part.startswith("["):
                box(x+1,y+4,n-2,16,white,7)
                if part=="[<->]":
                    pdf.setStrokeColor(HexColor(ink))
                    pdf.setLineWidth(1.2)
                    for a,b in [(x+16,x+8),(x+23,x+31)]:
                        pdf.line(a,H-y-12,b,H-y-12)
                        for dy in (-3,3):
                            pdf.line(b,H-y-12,b+(a-b)*.4,H-y-12+dy)
                else:
                    label(x+n/2,y+15.5,part[1:-1],10,ink,True,"middle")
            else:
                label(x,y+16,part,10.5,ink if group=="Events" else white,True)
            x += n
        y += 24
    return y+23


def preview(y):
    box(39,y,W-78,133,ink,12)
    for i,(art,caption) in enumerate([(star,"Sprite 2   /   Falling star"),(ship,"Sprite 1   /   Ship")]):
        sprite(66,y+23+i*52,art,4,"#FFCB55" if not i else "#78E8CC")
        label(114,y+44+i*52,caption,12,white,True)
    box(324,y+13,204,107,"#273961",9)
    label(338,y+30,"SCORE   0",8.5,white,True)
    label(514,y+30,"LIVES   3",8.5,white,True,"right")
    sprite(416,y+37,star,2.5,"#FFCB55")
    for j in range(5):
        box(425,y+60+j*6,2,3,"#B1C1E6")
    sprite(416,y+92,ship,2.5,"#78E8CC")
    return y+155


source=(root/"guide.md").read_text(encoding="utf8")
pages=re.split(r"^## ",source,flags=re.M)[1:]
assert len(pages)==4
for page in pages:
    heading, body = page.split("\n",1)
    number, time, title = heading.split(" | ")
    box(0,0,W,5,violet)
    sprite(39,25,star,2,violet)
    label(64,38,"BYTEBLOX   /   TRAINER GUIDE",10,violet,True)
    label(W-39,38,"STAR CATCHER     /     "+time.upper(),10,soft,True,"right")
    label(39,86,title,29,ink,True)
    y=paragraph(40,110,W-80,body.split("\n")[0],12,16,soft)+9
    if number=="01":
        y=preview(y)
    tips=[]
    diagram_rows=None
    for line in body.splitlines()[1:]:
        if line=="```blocks":
            diagram_rows=[]
        elif line=="```":
            y=diagram(y-4,diagram_rows)
            diagram_rows=None
        elif diagram_rows is not None:
            diagram_rows.append(line)
        elif line.startswith("### "):
            label(40,y+10,line[4:],15,violet,True)
            y+=31
        elif re.match(r"^\d+\. ",line):
            num, prose=line.split(". ",1)
            box(40,y-10,16,16,light,7)
            label(48,y+1,num,9,violet,True,"middle")
            y=paragraph(65,y+1,W-109,prose,11.3,14.6)+7
        elif line.startswith("> "):
            tips.append(line[2:].split(" | "))
    print("Page",number,"content ends at",y)
    assert y<680 and len(tips)==2
    for i,(name,prose) in enumerate(tips):
        t=679+i*62
        box(39,t,W-78,55,"#E7F7F3" if i==0 else "#F1EFFB",8)
        label(52,t+21,name.upper(),9.5,teal if i==0 else violet,True)
        bottom=paragraph(127,t+17,W-180,prose,10.5,13)
        assert bottom<=t+56, prose
    label(40,822,"BYTEBLOX.NETLIFY.APP",8.5,soft,True)
    label(W-39,822,number+"   /   04",9,ink,True,"right")
    pdf.showPage()
pdf.save()
