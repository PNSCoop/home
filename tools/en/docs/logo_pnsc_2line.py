# PNSC 글꼴: Liberation Serif Regular (Times 계열, 2026-12-17 사용자 시안대로)
GF,GI,GT,GH='/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',0,0.0,1.0
from PIL import Image, ImageDraw, ImageFont
import numpy as np
im=Image.open('hit.png').convert('RGBA');a=np.array(im)[:,:,3];ys,xs=np.where(a>20)
im=im.crop((xs.min()-20,ys.min()-20,xs.max()+20,ys.max()+20))
P='/root/.fonts/Pretendard-%s.otf'; INK=(35,24,21,255); OR=(248,182,43,255); GR=(144,195,31,255)
A=np.array(im); A[:,880:,:]=0; base=Image.fromarray(A)
X=905
def line(d,y,segs,f,tr):
    x=X
    for t,col in segs:
        for c in t:
            b=f.getbbox(c,anchor='ls')
            d.text((x,y),c,font=f,fill=col,anchor='ls'); x+=f.getlength(c)+tr
    return x
def make(cap=66, w2='Medium', tr=0.04, gap=30, gapP=48, out=None, col2=INK):
    O=Image.new('RGBA',(im.width+400,im.height),(0,0,0,0)); O.alpha_composite(base,(0,0)); d=ImageDraw.Draw(O)
    f=ImageFont.truetype(P%w2,300); ch=-f.getbbox('H',anchor='ls')[1]; f=ImageFont.truetype(P%w2,int(300*cap/ch)); t=tr*f.size
    b2=731; b1=b2-cap-gap
    line(d,b1,[('PEOPLE & SOCIETY',col2)],f,t)
    line(d,b2,[('SOCIAL COOPERATIVE',col2)],f,t)
    pn_base=b1-cap-gapP; capP=pn_base-200
    g=ImageFont.truetype(GF,500,index=GI); chp=-g.getbbox('H',anchor='ls')[1]; sz=int(500*capP/chp); g=ImageFont.truetype(GF,sz,index=GI)
    L=Image.new('RGBA',(4000,1000),(0,0,0,0)); dl=ImageDraw.Draw(L); xx=50
    for i,c in enumerate('PNSC'):
        dl.text((xx,800),c,font=g,fill=INK,anchor='ls'); xx+=g.getlength('PNSC'[i:i+2])-(g.getlength('PNSC'[i+1]) if i<3 else 0)+GT*sz
    bb=L.getbbox(); L=L.crop(bb); top=800-bb[1]
    L=L.resize((int(L.width*GH),L.height),Image.LANCZOS)
    O.alpha_composite(L,(X-int(g.getbbox('P',anchor='ls')[0]*0),pn_base-top))
    O=O.crop(O.getbbox())
    if out: O.save(out)
    return O
