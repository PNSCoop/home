from PIL import Image, ImageDraw, ImageFont
import numpy as np
im=Image.open('hit.png').convert('RGBA');a=np.array(im)[:,:,3];ys,xs=np.where(a>20)
im=im.crop((xs.min()-20,ys.min()-20,xs.max()+20,ys.max()+20))
P='/root/.fonts/Pretendard-%s.otf'; N='/home/claude/work/fonts/%s.ttf'
TOP,BASE,X0,SUBX1=278,603,929,2428
INK=(35,24,21,255); OR=(248,182,43,255); GR=(144,195,31,255)
def make(segs, tr=-0.03, hs=1.0, maxw=None, cap=325, out=None):
    # segs: [(text,font,color)]; size so that cap height of 'P' in first font == cap
    S=[]
    for t,fp,col in segs:
        f0=ImageFont.truetype(fp,500); b=f0.getbbox('H',anchor='ls'); ch=-b[1]
        S.append((t,fp,col,500*cap/ch))
    def render(scale):
        L=Image.new('RGBA',(6000,800),(0,0,0,0)); d=ImageDraw.Draw(L); x=100; base=600
        for t,fp,col,sz in S:
            f=ImageFont.truetype(fp,int(sz*scale))
            for i,c in enumerate(t):
                d.text((x,base),c,font=f,fill=col,anchor='ls')
                x+=f.getlength(t[i:i+2])-(f.getlength(t[i+1]) if i+1<len(t) else 0)+tr*sz*scale
        bb=L.getbbox(); L=L.crop((bb[0],0,bb[2],bb[3]))
        L=L.resize((max(1,int(L.width*hs)),L.height if FIXH else 800),Image.LANCZOS)
        return L
    L=render(1.0)
    if maxw and L.width>maxw: L=render(maxw/L.width); 
    o=im.copy(); A=np.array(o); A[260:620,880:,:]=0; o=Image.fromarray(A)
    W=max(o.width,X0+L.width+40); O=Image.new('RGBA',(W,o.height),(0,0,0,0)); O.alpha_composite(o,(0,0))
    t0=L.getbbox()[1]; desc=L.height-600
    if desc>5:
        k=(632-TOP)/(L.height-t0)
        L=L.resize((int(L.width*k),int(L.height*k)),Image.LANCZOS)
        O=Image.new('RGBA',(max(o.width,X0+L.width+40),o.height),(0,0,0,0)); O.alpha_composite(o,(0,0))
        O.alpha_composite(L,(X0,int(TOP-t0*k)))
    else:
        O.alpha_composite(L,(X0,BASE-600))
    O=O.crop(O.getbbox())
    if out: O.save(out)
    return O
