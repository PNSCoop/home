WORD='PNS'  # 2026-12-17 사용자 요청으로 마지막 C 제거
from PIL import Image, ImageDraw, ImageFont
import numpy as np
im=Image.open('hit.png').convert('RGBA');a=np.array(im)[:,:,3];ys,xs=np.where(a>20)
im=im.crop((xs.min()-20,ys.min()-20,xs.max()+20,ys.max()+20))
A=np.array(im); A[:,880:,:]=0; sym=Image.fromarray(A); sym=sym.crop(sym.getbbox())
SERIF='/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'; MED='/root/.fonts/Pretendard-Medium.otf'
INK=(35,24,21,255)
H=sym.height; k=H/199.0   # user sample: symbol 199px tall
def capfont(path,cap):
    f=ImageFont.truetype(path,500); ch=-f.getbbox('H',anchor='ls')[1]; return ImageFont.truetype(path,max(1,int(500*cap/ch)))
def text(t,f,col,targetw=None):
    def r(tr):
        L=Image.new('RGBA',(int(f.size*len(t)*1.2)+200,int(f.size*2)),(0,0,0,0)); d=ImageDraw.Draw(L); x=50; base=int(f.size*1.4)
        for c in t: d.text((x,base),c,font=f,fill=col,anchor='ls'); x+=f.getlength(c)+tr
        bb=L.getbbox(); return L.crop(bb), base-bb[1]
    if not targetw: return r(0)
    lo,hi=-f.size*0.2,f.size*0.6
    for _ in range(30):
        m=(lo+hi)/2; L,_=r(m)
        if L.width>targetw: hi=m
        else: lo=m
    return r(lo)
def make(col=INK,out=None):
    full,_=text('PNSC',capfont(SERIF,80*k),col); f=285*k/full.width   # 사용자 조정본 배율 유지
    pn,_=text(WORD,capfont(SERIF,80*k),col)
    pn=pn.resize((int(pn.width*f),int(pn.height*f)),Image.LANCZOS)
    l1,_=text('PEOPLE & SOCIETY',capfont(MED,16*k),col,184*k)
    l2,_=text('SOCIAL COOPERATIVE',capfont(MED,16*k),col,217*k)
    x0=sym.width+int(40*k); W=x0+max(pn.width,l1.width,l2.width)+10
    O=Image.new('RGBA',(W,H),(0,0,0,0)); O.alpha_composite(sym,(0,0))
    for L,y in [(pn,64-9),(l1,161-9),(l2,188-9)]:
        O.alpha_composite(L,(x0,int(y*k)))
    if out: O.save(out)
    return O
