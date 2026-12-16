import sys
from PIL import Image, ImageDraw, ImageFont
v=Image.open('/home/claude/home/assets/ci/pns-vertical.png?v=2').convert('RGBA')
sym=v.crop((0,0,v.width,757)); sym=sym.crop(sym.getbbox())
F='/root/.fonts/Pretendard-%s.otf'
def make(weight, sx, color, sub, out, size=80, tr=0.0):
    S=4; H=166*S; top=8*S; sh=150*S; bot=top+sh
    sw=int(sym.width*sh/sym.height); s=sym.resize((sw,sh),Image.LANCZOS)
    f1=ImageFont.truetype(F%weight,size*S); f2=ImageFont.truetype(F%'SemiBold',27*S)
    t1='People & Society'; t2='SOCIAL COOPERATIVE'
    # title layer, condensed horizontally
    b1=f1.getbbox(t1,anchor='ls'); em=size*S
    L=Image.new('RGBA',(b1[2]-b1[0]+40*S,b1[3]-b1[1]+4),(0,0,0,0)); dl=ImageDraw.Draw(L)
    xx=-b1[0]
    for i,c in enumerate(t1):
        dl.text((xx,-b1[1]),c,font=f1,fill=color,anchor='ls')
        xx+=f1.getlength(t1[i:i+2])-f1.getlength(t1[i+1:i+2]) if i+1<len(t1) else 0
        xx+=tr*em
    L=L.crop(L.getbbox()); 
    L=L.resize((int(L.width*sx),L.height),Image.LANCZOS); w1=L.width
    x0=sw+26*S
    im=Image.new('RGBA',(x0+w1+8*S,H),(0,0,0,0)); im.alpha_composite(s,(0,top))
    d=ImageDraw.Draw(im)
    cb=f2.getbbox('SOCIAL')
    ws=[f2.getbbox(c)[2]-f2.getbbox(c)[0] if c!=' ' else 0 for c in t2]
    gap=(w1-sum(ws))/(len(t2)-1); y2=bot-cb[3]; x=x0
    for c,w in zip(t2,ws):
        if c!=' ': d.text((x-f2.getbbox(c)[0],y2),c,font=f2,fill=sub)
        x+=w+gap
    base=y2+cb[1]-27*S
    im.alpha_composite(L,(x0,base+b1[1]+(0)))
    im=im.resize((im.width//S,H//S),Image.LANCZOS); im.save(out); return im
if __name__=='__main__':
    f=ImageFont.truetype(F%'SemiBold',26)
    rows=[('지금 한국어 로고',Image.open('/home/claude/home/assets/ci/pns-horizontal.png?v=2'))]
    for n,tr in [('1안 자간 -2%',-.02),('2안 자간 -4%',-.04),('3안 자간 -6%',-.06)]:
        rows.append((n+' · SemiBold · 장평 95%',make('SemiBold',.95,(39,39,39,255),(110,110,110,255),'t_%d.png'%(-tr*100),tr=tr)))
    W=max(i.width for _,i in rows)+80;H=sum(i.height+70 for _,i in rows)
    S=Image.new('RGBA',(W,H),'white');d=ImageDraw.Draw(S);y=10
    for n,i in rows: d.text((30,y),n,font=f,fill=(200,120,0,255));S.alpha_composite(i,(30,y+40));y+=i.height+70
    S.save('tracking.png')
