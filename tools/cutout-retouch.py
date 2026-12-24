import sys;sys.path.insert(0,'../up/py')
import numpy as np,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O='/home/user/car-demo/assets/originals/';OUT='/home/user/car-demo/public/cars/'
B={4:(280,310,765,735),2:(130,95,670,528),5:(248,205,848,722),16:(168,346,888,745),12:(108,180,828,720),13:(112,146,842,720),1:(125,78,905,680),6:(62,452,908,1192),8:(248,244,1042,856),10:(150,300,1090,852),28:(156,302,1116,1036)}
B[7]=(213,126,845,676)
B[12]=(135,180,825,720)
NAME={4:'gold-front',16:'gold-corner',2:'blue-front',5:'gwagon-front',1:'x9-front',6:'jetour-front',8:'univ-front',10:'univ-corner',28:'hiphi-front',12:'uniz-rear',13:'uniz-front',7:'x9b-front'}
PL={7:[(438,483),(604,483),(604,537),(438,537)],1:[(400,477),(626,477),(626,550),(400,550)],6:[(374,990),(597,994),(596,1067),(374,1064)],8:[(519,685),(779,685),(779,773),(519,773)],10:[(218,666),(369,698),(362,755),(216,721)],28:[(491,765),(786,760),(787,865),(492,867)],12:[(383,450),(599,450),(599,524),(383,527)],13:[(369,593),(601,592),(601,662),(369,664)],4:[(461,594),(579,594),(579,632),(461,632)],16:[(265,597),(357,600),(355,636),(262,631)],5:[(476,572),(622,572),(622,621),(476,621)]}
# regions to clear (original coords)
CL={7:[[(560,100),(720,100),(720,162),(702,156),(640,151),(560,150)]],1:[[(270,0),(290,131),(316,99),(332,92),(420,88),(520,86),(620,88),(705,91),(722,98),(748,131),(770,0)]],
5:[[(200,0),(900,0),(900,210),(200,210)],[(477,200),(609,200),(609,224),(477,224)],[(200,200),(376,200),(340,322),(296,328),(296,440),(200,452)],[(706,200),(900,200),(900,322),(748,322)],[(796,320),(900,320),(900,452),(805,440)]],
4:[[(270,300),(385,300),(345,414),(296,414),(270,420)],[(270,468),(318,468),(311,492),(270,492)]],
10:[[(1000,300),(1100,300),(1100,460),(1067,455),(1060,425),(1057,406),(1042,396),(1022,378),(1000,360)]],
8:[[(300,330),(398,330),(392,392),(384,400),(300,398)],[(858,322),(850,300),(960,300),(960,402),(908,403),(895,396)]]}
ADD={5:[[(303,334),(318,328),(344,330),(344,364),(322,366),(306,360)],[(742,328),(770,327),(785,334),(786,354),(775,362),(742,363)]],8:[[(332,360),(342,352),(356,345),(372,344),(388,351),(388,372),(393,390),(386,400),(378,398),(366,386),(355,379),(336,374)],[(897,347),(902,349),(935,350),(946,352),(953,360),(952,376),(948,386),(938,389),(921,389),(912,395),(908,403),(898,400),(893,392),(896,370)]]}
def quad(src,dst,size):
    w,h=src;s=[(0,0),(w,0),(w,h),(0,h)];A=[];b=[]
    for (X,Y),(x,y) in zip(s,dst):
        A+= [[x,y,1,0,0,0,-X*x,-X*y],[0,0,0,x,y,1,-Y*x,-Y*y]];b+=[X,Y]
    return np.linalg.solve(np.array(A,float),np.array(b,float))
def plate(r=3.1):
    h=300;w=int(h*r);p=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(p)
    d.rounded_rectangle((0,0,w-1,h-1),26,fill=(14,14,16,255),outline=(190,190,196,255),width=7)
    t='IFEANYI';f=ImageFont.truetype('m.ttf',138);W=sum(d.textlength(c,f) for c in t)+18*6;x=(w-W)/2
    for c in t:d.text((x,38),c,font=f,fill=(240,240,243,255));x+=d.textlength(c,f)+18
    t='AUTOS';f=ImageFont.truetype('m.ttf',52);W=sum(d.textlength(c,f) for c in t)+30*4;x=(w-W)/2
    for c in t:d.text((x,206),c,font=f,fill=(214,34,48,255));x+=d.textlength(c,f)+30
    return p
for n in (list(map(int,sys.argv[1:])) or NAME):
    b=B[n];u=f'../up/u{n}.png'
    s=3 if os.path.exists(u) else 1.7
    size=(round((b[2]-b[0])*s),round((b[3]-b[1])*s))
    im=(Image.open(u) if s==3 else Image.open(f'{O}{n}.jpg').convert('RGB').crop(b)).resize(size,Image.LANCZOS)
    if s!=3: im=im.filter(ImageFilter.UnsharpMask(1.6,60,2))
    a=Image.open(f'c{n}.png').convert('RGBA').getchannel('A').crop(b)
    m=Image.new('L',a.size,255);d=ImageDraw.Draw(m)
    for poly in CL.get(n,[]):d.polygon([(x-b[0],y-b[1]) for x,y in poly],fill=0)
    a=Image.fromarray(np.minimum(np.asarray(a),np.asarray(m.filter(ImageFilter.GaussianBlur(.6)))))
    for poly in ADD.get(n,[]):ImageDraw.Draw(a).polygon([(x-b[0],y-b[1]) for x,y in poly],fill=255)
    a=a.resize(size,Image.BICUBIC).filter(ImageFilter.GaussianBlur(s*.45))
    A=np.asarray(a,float)/255;A=np.clip((A-.42)/.46,0,1)
    R=np.asarray(im,float)/255
    P=lambda pts:[((x-b[0])*s,(y-b[1])*s) for x,y in pts]
    H,W=A.shape;yy=np.linspace(0,1,H)[:,None]
    if n==5:
        g=Image.new('L',size,0);ImageDraw.Draw(g).polygon(P([(374,240),(706,240),(728,347),(357,347)]),fill=255)
        g=np.asarray(g.filter(ImageFilter.GaussianBlur(s*1.2)),float)[...,None]/255
        t=np.clip((np.arange(H)/s+b[1]-240)/107,0,1)[:,None]; xx=np.linspace(-1,1,W)[None,:]
        k=(.30-.22*t+.10*np.exp(-((xx+.35+.5*t)/.16)**2))[...,None]*np.array([.82,.93,1.08])
        R=R*(1-g)+R*k*g
        z=np.clip((np.arange(H)/s+b[1]-343)/8,0,1)*np.clip((470-(np.arange(H)/s+b[1]))/60,0,1);z=z[:,None,None]
        R=np.where(R>.62,.62+(R-.62)*.55,R);D=np.where(R>.16,.16+(R-.16)*.42,R);R=R*(1-z)+D*z
    if n in(6,):
        l=R.mean(2,keepdims=True);y=(R[...,:1]-R[...,2:]);w=np.clip((np.arange(H)/s+b[1]-700)/-60,0,1)[:,None,None]
        w=np.clip((R[...,1:2]-R[...,2:])*3,0,1)*(R[...,:1]<.8);R=R*(1-.75*w)+l*np.array([.92,.96,1.02])*.75*w
    if n==16:
        l=R.mean(2,keepdims=True);w=np.clip((R[...,2:]-R[...,:1])*6,0,1);w[int((480-b[1])*s):]=0;w[:,int((345-b[0])*s):]=0;R=R*(1-w)+l*np.array([1.03,1,.9])*w
    if n==7:
        g=Image.new('L',size,0);ImageDraw.Draw(g).polygon(P([(346,166),(708,166),(768,306),(290,308)]),fill=255)
        g=np.asarray(g.filter(ImageFilter.GaussianBlur(s*1.5)),float)[...,None]/255
        t=np.clip((np.arange(H)/s+b[1]-166)/140,0,1)[:,None,None];l=R.mean(2,keepdims=True)
        R=R*(1-g)+l*np.array([.92,.98,1.05])*(.24+.16*t)*g
    if n in(12,13): A=A*np.clip((1-yy)/.05,0,1)
    im=Image.fromarray((R.clip(0,1)*255).astype(np.uint8)).convert('RGBA')
    if n in PL:
        q=P(PL[n]);r=np.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/np.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])
        if n==10:r*=1.15
        p=plate(max(2.6,r));SS=2
        # shrink first so small plates stay crisp
        c=quad(p.size,[(x*SS,y*SS) for x,y in q],None)
        L=p.transform((size[0]*SS,size[1]*SS),Image.PERSPECTIVE,tuple(c),Image.BICUBIC).resize(size,Image.LANCZOS)
        im.alpha_composite(L)
    im.putalpha(Image.fromarray((A*255).astype(np.uint8)))
    bb=im.getchannel('A').point(lambda v:255*(v>20)).getbbox();im=im.crop(bb)
    if im.width>1500:im=im.resize((1500,round(im.height*1500/im.width)),Image.LANCZOS)
    im.save(f'{OUT}{NAME[n]}.webp',quality=86,method=5)
    sm=im.resize((720,round(im.height*720/im.width)),Image.LANCZOS);sm.save(f'{OUT}{NAME[n]}-sm.webp',quality=82,method=5)
    print(n,NAME[n],im.size,os.path.getsize(f'{OUT}{NAME[n]}.webp')//1024,'KB',s)
