WORD='PNS'
from PIL import Image, ImageDraw, ImageFont
import numpy as np
im=Image.open('hit.png').convert('RGBA');a=np.array(im)[:,:,3];ys,xs=np.where(a>20)
im=im.crop((xs.min()-20,ys.min()-20,xs.max()+20,ys.max()+20))
A=np.array(im); A[:,880:,:]=0; sym=Image.fromarray(A); sym=sym.crop(sym.getbbox())
SERIF='/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'; MED='/root/.fonts/Pretendard-Medium.otf'
INK=(35,24,21,255)
def capfont(path,cap):
    f=ImageFont.truetype(path,500); ch=-f.getbbox('H',anchor='ls')[1]; return ImageFont.truetype(path,int(500*cap/ch))
def textimg(t,f,col,tr=0.0):
    L=Image.new('RGBA',(6000,1200),(0,0,0,0)); d=ImageDraw.Draw(L); x=50
    for c in t: d.text((x,900),c,font=f,fill=col,anchor='ls'); x+=f.getlength(c)+tr*f.size
    bb=L.getbbox(); return L.crop((bb[0],0,bb[2],1200)), 900
def make(col=INK, symw=1000, capP=300, cap2=62, out=None):
    s=sym.resize((symw,int(sym.height*symw/sym.width)),Image.LANCZOS)
    pn,bp=textimg(WORD,capfont(SERIF,capP),col)
    l1,b1=textimg('PEOPLE & SOCIETY',capfont(MED,cap2),col,0.04)
    l2,b2=textimg('SOCIAL COOPERATIVE',capfont(MED,cap2),col,0.04)
    W=max(s.width,pn.width,l1.width,l2.width)+40
    y_sym=20; y_pn=y_sym+s.height+90+capP   # baseline of PNSC
    y1=y_pn+70+cap2; y2=y1+cap2+30
    H=y2+40
    O=Image.new('RGBA',(W,H),(0,0,0,0)); O.alpha_composite(s,((W-s.width)//2,y_sym))
    for L,b,y in [(pn,bp,y_pn),(l1,b1,y1),(l2,b2,y2)]: O.alpha_composite(L,((W-L.width)//2,y-b))
    O=O.crop(O.getbbox())
    if out: O.save(out)
    return O
