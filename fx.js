/* ===========================================================================
   Wishwa render engine
   ---------------------------------------------------------------------------
   ONE painter feeds BOTH the editor and the export, so what you see is what
   you get. Every layer that has an effect, frosted glass, a duotone or a 3D
   solid is painted to a canvas by renderLayer(); the editor shows that very
   canvas and the exporter draws that very canvas. Effects only use plain
   canvas operations (paths, gradients, shadows, compositing, pixel loops), so
   they work on text, shapes, images and 3D solids alike, in every browser.
   =========================================================================== */
(()=>{
'use strict';
const TAU=Math.PI*2;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
const ctx2=c=>c.getContext('2d',{willReadFrequently:false});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};

/* ---------- small canvas helpers ---------- */
const copy=C=>{const o=mk(C.width,C.height);ctx2(o).drawImage(C,0,0);return o};
/* a flat-colour copy of C's shape */
const sil=(C,col)=>{const o=mk(C.width,C.height),x=ctx2(o);x.drawImage(C,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,o.width,o.height);return o};
/* only the (blurred, offset) shadow of C, no copy of C itself */
function shadowOf(C,col,blur,dx,dy,alpha){const o=mk(C.width,C.height),x=ctx2(o),BIG=C.width+600;x.shadowColor=col;x.shadowBlur=blur;x.shadowOffsetX=BIG+dx;x.shadowOffsetY=dy;if(alpha!=null)x.globalAlpha=alpha;x.drawImage(C,-BIG,0);return o}
const mix=(a,b,t)=>{const A=hx(a).map(v=>v*255),B=hx(b).map(v=>v*255);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'};

/* proper blur for premultiplied pixels (3 box passes ~ gaussian) */
function boxesFor(sigma,n){const w=Math.sqrt(12*sigma*sigma/n+1);let wl=Math.floor(w);if(wl%2==0)wl--;const wu=wl+2,m=Math.round((12*sigma*sigma-n*wl*wl-4*n*wl-3*n)/(-4*wl-4)),r=[];for(let i=0;i<n;i++)r.push(((i<m?wl:wu)-1)/2);return r}
function boxPass(src,dst,w,h,r,horiz){const len=horiz?w:h,lines=horiz?h:w,st=horiz?1:w,ls=horiz?w:1,iv=1/(r+r+1);
 for(let l=0;l<lines;l++){const base=l*ls;let ti=base,li=base,ri=base+r*st;const fv=src[base],lv=src[base+(len-1)*st];let val=(r+1)*fv;for(let j=0;j<r;j++)val+=src[base+Math.min(len-1,j)*st];
  for(let j=0;j<=r;j++){val+=(ri<base+len*st?src[ri]:lv)-fv;ri+=st;dst[ti]=val*iv;ti+=st}
  for(let j=r+1;j<len-r;j++){val+=src[ri]-src[li];ri+=st;li+=st;dst[ti]=val*iv;ti+=st}
  for(let j=len-r;j<len;j++){val+=lv-src[li];li+=st;dst[ti]=val*iv;ti+=st}}}
function blurPx(src,sigma,sat){const w=src.width,h=src.height,id=ctx2(src).getImageData(0,0,w,h),d=id.data,n=w*h,ch=[0,1,2,3].map(()=>new Float32Array(n)),tmp=new Float32Array(n);
 for(let i=0;i<n;i++){const a=d[i*4+3]/255;ch[0][i]=d[i*4]*a;ch[1][i]=d[i*4+1]*a;ch[2][i]=d[i*4+2]*a;ch[3][i]=a}
 if(sigma>0.3)boxesFor(sigma,3).forEach(r=>{r=Math.max(0,Math.min(r|0,(Math.min(w,h)>>1)-1));ch.forEach(c=>{boxPass(c,tmp,w,h,r,true);boxPass(tmp,c,w,h,r,false)})});
 const o=mk(w,h),ox=ctx2(o),od=ox.createImageData(w,h),q=od.data;
 for(let i=0;i<n;i++){const a=ch[3][i];let r=0,g=0,b=0;if(a>0.001){r=ch[0][i]/a;g=ch[1][i]/a;b=ch[2][i]/a}
  if(sat&&sat!=1){const R=.213+.787*sat,G=.715-.715*sat,B=.072-.072*sat,r2=r*R+g*G+b*B,g2=r*(.213-.213*sat)+g*(.715+.285*sat)+b*(.072-.072*sat),b2=r*(.213-.213*sat)+g*(.715-.715*sat)+b*(.072+.928*sat);r=r2;g=g2;b=b2}
  q[i*4]=r;q[i*4+1]=g;q[i*4+2]=b;q[i*4+3]=a*255}
 ox.putImageData(od,0,0);return o}

/* ---------- the effect catalogue ----------
   ph 0 = changes the object itself, 1 = drawn behind it (depth), 2 = light (halos / bloom)
   rng = [min,max,step,default] of the strength slider; unit says what it means.            */
const FXD={
 /* --- light --- */
 glow:{n:'Glow',ic:'sun',ph:2,dc:'#00e5ff',rng:[.2,4,.05,1],need:i=>95*i+20,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),c=p.c,i=p.i;[[16*i,1],[40*i,1],[80*i,.85]].forEach(([b,a])=>{x.drawImage(shadowOf(C,c,b,0,0,a),0,0);x.drawImage(shadowOf(C,c,b,0,0,a),0,0)});return o}},
 neon:{n:'Neon',ic:'zap',ph:2,dc:'#ff2bd6',rng:[.2,4,.05,1],need:i=>75*i+20,
  pre:(C,p)=>{const w=C.width,h=C.height,inv=mk(w,h),ix=ctx2(inv);ix.fillStyle='#fff';ix.fillRect(0,0,w,h);ix.globalCompositeOperation='destination-out';ix.drawImage(C,0,0);
   const g=mk(w,h),gx=ctx2(g);for(let k=0;k<3;k++)gx.drawImage(shadowOf(inv,'#ffffff',Math.max(3,9*p.i),0,0),0,0);gx.globalCompositeOperation='destination-in';gx.drawImage(C,0,0);const o=copy(C);ctx2(o).drawImage(g,0,0);return o},
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),c=p.c,i=p.i;[[6*i,1],[18*i,1],[44*i,1],[84*i,.7]].forEach(([b,a])=>{x.drawImage(shadowOf(C,c,b,0,0,a),0,0)});return o}},
 bloom:{n:'Bloom',ic:'sparkles',ph:2,dc:null,rng:[.2,4,.05,1],need:i=>40*i+14,front:true,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),i=p.i;x.globalAlpha=Math.min(1,.8);x.drawImage(blurPx(C,9*i),0,0);x.globalAlpha=Math.min(1,.55);x.drawImage(blurPx(C,22*i),0,0);return o}},
 inner:{n:'Inner glow',ic:'circle-dot',ph:0,pri:7,dc:'#ff2d55',rng:[.2,4,.05,1],need:()=>2,
  fn:(C,p)=>{const w=C.width,h=C.height,inv=mk(w,h),ix=ctx2(inv);ix.fillStyle=p.c;ix.fillRect(0,0,w,h);ix.globalCompositeOperation='destination-out';ix.drawImage(C,0,0);
   const g=mk(w,h),gx=ctx2(g);gx.drawImage(shadowOf(inv,p.c,22*p.i,0,0),0,0);gx.drawImage(shadowOf(inv,p.c,10*p.i,0,0),0,0);gx.globalCompositeOperation='destination-in';gx.drawImage(C,0,0);
   const o=copy(C),x=ctx2(o);x.drawImage(g,0,0);return o}},
 shine:{n:'Gloss sweep',ic:'gem',ph:0,pri:8,dc:'#ffffff',rng:[.2,2,.05,1],need:()=>2,
  fn:(C,p)=>{const o=copy(C),x=ctx2(o),P=p.P,w=p.w,h=p.h,a=Math.min(1,.62*p.i),g=x.createLinearGradient(P,P,P+w,P+h),c=p.c,st=(t,al)=>g.addColorStop(clamp(t,0,1),rga(c,al));
   st(0,0);st(.2,0);st(.34,a*.55);st(.42,a);st(.5,a*.15);st(.54,0);st(.6,a*.85);st(.66,0);st(1,0);x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,o.width,o.height);
   const tg=x.createLinearGradient(0,P,0,P+h);tg.addColorStop(0,rga(c,.2*Math.min(1,p.i)));tg.addColorStop(.5,rga(c,0));x.fillStyle=tg;x.fillRect(0,0,o.width,o.height);
   const sh=x.createLinearGradient(0,P+h*.45,0,P+h);sh.addColorStop(0,'rgba(0,0,20,0)');sh.addColorStop(1,'rgba(0,0,20,'+(.3*Math.min(1,p.i))+')');x.fillStyle=sh;x.fillRect(0,0,o.width,o.height);return o}},
 /* --- depth --- */
 soft:{n:'Soft shadow',ic:'cloud',ph:1,dc:'#000000',rng:[.2,4,.05,1],need:i=>60*i+16,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o);x.drawImage(shadowOf(C,rga(p.c,.6),26*p.i,0,13*p.i),0,0);x.drawImage(shadowOf(C,rga(p.c,.35),6*p.i,0,3*p.i),0,0);return o}},
 hard:{n:'Hard shadow',ic:'copy',ph:1,dc:'#000000',rng:[.2,4,.05,1],need:i=>12*i+4,
  fn:(C,p)=>{const o=mk(C.width,C.height);ctx2(o).drawImage(sil(C,p.c),10*p.i,10*p.i);return o}},
 long:{n:'Long shadow',ic:'move-diagonal',ph:1,dc:'#000000',rng:[.2,4,.05,1],need:i=>72*i+4,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),S=sil(C,p.c),n=Math.round(64*p.i);for(let k=n;k>=1;k--){x.globalAlpha=.16*(1-(k-1)/n);x.drawImage(S,k,k)}return o}},
 extrude:{n:'3D extrude',ic:'box',ph:1,dc:'#5b2bd9',rng:[.2,4,.05,1],need:i=>18*i+4,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),S=sil(C,p.c),n=Math.max(2,Math.round(16*p.i));for(let k=n;k>=1;k--)x.drawImage(S,k,k);
   x.globalCompositeOperation='source-atop';const g=x.createLinearGradient(p.P,p.P,p.P+n,p.P+n);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;x.fillRect(0,0,o.width,o.height);
   return o}},
 echo:{n:'Echo',ic:'copy-plus',ph:1,dc:'#00e5ff',rng:[.2,4,.05,1],need:i=>14*i*4+6,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),S=sil(C,p.c),d=15*p.i;for(let k=4;k>=1;k--){x.globalAlpha=.62*(1-(k-1)/4.4);x.drawImage(S,d*k,d*k)}return o}},
 reflect:{n:'Reflection',ic:'flip-vertical-2',ph:1,dc:null,rng:[.2,2,.05,1],need:()=>4,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),y0=p.P+p.h,gap=Math.round(Math.min(14,p.h*.04));x.save();x.translate(0,2*y0+gap);x.scale(1,-1);x.drawImage(C,0,0);x.restore();
   x.globalCompositeOperation='destination-in';const L=p.h*.62*Math.min(1.6,p.i),g=x.createLinearGradient(0,y0+gap,0,y0+gap+L);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,y0+gap,o.width,L+2);
   x.globalCompositeOperation='destination-in';x.fillStyle='#000';x.fillRect(0,y0+gap,o.width,o.height);x.globalCompositeOperation='source-over';return trimTop(o,y0+gap)}},
 bevel:{n:'Bevel',ic:'stamp',ph:0,pri:6,dc:'#ffffff',rng:[.2,4,.05,1],need:()=>3,
  fn:(C,p)=>{const d=Math.max(1,Math.round(2.6*p.i)),w=C.width,h=C.height,band=(col,dx,dy,al)=>{const b=sil(C,col),bx=ctx2(b);bx.globalCompositeOperation='destination-out';bx.drawImage(C,dx,dy);const s=shadowOf(b,col,Math.max(1,d*.6),0,0,1),r=mk(w,h),rx=ctx2(r);rx.globalAlpha=al;rx.drawImage(b,0,0);rx.drawImage(s,0,0);rx.globalCompositeOperation='destination-in';rx.globalAlpha=1;rx.drawImage(C,0,0);return r};
   const o=copy(C),x=ctx2(o);x.drawImage(band(p.c,d,d,.95),0,0);x.drawImage(band('#000000',-d,-d,.55),0,0);return o}},
 /* --- outline --- */
 outline:{n:'Outline',ic:'square-dashed',ph:0,pri:9,dc:'#ffffff',rng:[1,30,1,6],unit:'px',need:i=>i+4,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),S=sil(C,p.c),r=Math.max(.5,p.i);[r,r*.66,r*.33].forEach(rr=>{const n=Math.max(16,Math.ceil(rr*5));for(let a=0;a<n;a++)x.drawImage(S,Math.cos(a/n*TAU)*rr,Math.sin(a/n*TAU)*rr)});x.drawImage(C,0,0);return o}},
 /* --- texture & glitch --- */
 rgb:{n:'RGB split',ic:'layers',ph:0,pri:3,dc:null,rng:[.2,4,.05,1],need:i=>7*i+4,
  fn:(C,p)=>{const d=Math.round(5*p.i),o=mk(C.width,C.height),x=ctx2(o);x.globalCompositeOperation='lighter';
   [['#ff0000',-d],['#00ff00',0],['#0000ff',d]].forEach(([col,dx])=>{const t=copy(C),tx=ctx2(t);tx.globalCompositeOperation='multiply';tx.fillStyle=col;tx.fillRect(0,0,t.width,t.height);tx.globalCompositeOperation='destination-in';tx.drawImage(C,0,0);x.drawImage(t,dx,0)});return o}},
 glitch:{n:'Glitch slices',ic:'split',ph:0,pri:2,dc:null,rng:[.2,4,.05,1],need:i=>46*i+4,
  fn:(C,p)=>{const o=copy(C),x=ctx2(o),R=rng(1000+(p.o.id|0)*7),n=7+Math.round(5*p.i),P=p.P,i=p.i;
   for(let k=0;k<n;k++){const bh=Math.max(3,Math.round((5+R()*34)*Math.min(1.5,p.h/300+.4))),y=Math.round(P+R()*Math.max(1,p.h-bh)),dx=Math.round((R()<.5?-1:1)*(8+R()*38)*i);
    x.clearRect(0,y,o.width,bh);x.drawImage(C,0,y,C.width,bh,dx,y,C.width,bh)}return o}},
 scan:{n:'Scanlines',ic:'align-justify',ph:0,pri:5,dc:null,rng:[.5,4,.25,1],need:()=>2,
  fn:(C,p)=>{const o=copy(C),x=ctx2(o),t=Math.max(1,Math.round(2*p.i));x.globalCompositeOperation='destination-out';x.fillStyle='#000';for(let y=p.P+t;y<p.P+p.h;y+=2*t)x.fillRect(0,y,o.width,t);return o}},
 grain:{n:'Film grain',ic:'grip',ph:0,pri:4,dc:null,rng:[.2,4,.05,1],need:()=>2,
  fn:(C,p)=>{const w=C.width,h=C.height,id=ctx2(C).getImageData(0,0,w,h),d=id.data,T=NOISE(),amt=46*p.i;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]){const v=(T[((y&255)<<8)|(x&255)]-.5)*amt*2;d[i]+=v;d[i+1]+=v;d[i+2]+=v}}
   const o=mk(w,h);ctx2(o).putImageData(id,0,0);return o}},
 pixel:{n:'Pixelate',ic:'grid-3x3',ph:0,pri:1,dc:null,rng:[.25,4,.05,1],need:()=>2,
  fn:(C,p)=>{const n=Math.max(2,Math.round(9*p.i)),w=C.width,h=C.height,P=p.P,id=ctx2(C).getImageData(0,0,w,h),d=id.data,o=mk(w,h),ox=ctx2(o),od=ox.createImageData(w,h),q=od.data;
   for(let by=P%n-n;by<h;by+=n)for(let bx=P%n-n;bx<w;bx+=n){let r=0,g=0,b=0,a=0,c=0;const x0=Math.max(0,bx),x1=Math.min(w,bx+n),y0=Math.max(0,by),y1=Math.min(h,by+n);if(x1<=x0||y1<=y0)continue;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4,al=d[i+3];r+=d[i]*al;g+=d[i+1]*al;b+=d[i+2]*al;a+=al;c++}
    if(!a)continue;const R=r/a,G=g/a,B=b/a,A=a/c>127?255:0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4;q[i]=R;q[i+1]=G;q[i+2]=B;q[i+3]=A}}
   ox.putImageData(od,0,0);return o}},
 wave:{n:'Wave',ic:'waves',ph:0,pri:1,dc:null,rng:[.2,4,.05,1],need:i=>14*i+4,
  fn:(C,p)=>{const o=mk(C.width,C.height),x=ctx2(o),A=11*p.i,L=Math.max(40,Math.min(110,p.h/3));for(let y=0;y<C.height;y++){const dx=Math.round(A*Math.sin((y-p.P)/L*TAU));x.drawImage(C,0,y,C.width,1,dx,y,C.width,1)}return o}},
 colorize:{n:'Colorize',ic:'droplets',ph:0,pri:0,dc:'#ff7a1a',rng:[.2,1,.05,1],need:()=>2,
  fn:(C,p)=>{const w=C.width,h=C.height,id=ctx2(C).getImageData(0,0,w,h),d=id.data,c=hx(p.c).map(v=>v*255),k=Math.min(1,p.i),lo=c.map(v=>v*.12),hi=c.map(v=>v+(255-v)*.86);
   for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const L=(.299*d[i]+.587*d[i+1]+.114*d[i+2])/255,a=L<.5?lo:c,b=L<.5?c:hi,t=L<.5?L*2:(L-.5)*2;for(let j=0;j<3;j++){const v=a[j]+(b[j]-a[j])*t;d[i+j]=d[i+j]+(v-d[i+j])*k}}
   const o=mk(w,h);ctx2(o).putImageData(id,0,0);return o}}
};
function trimTop(o,y){return o}
let _noise=null;function NOISE(){if(_noise)return _noise;const R=rng(20240229),t=new Float32Array(65536);for(let i=0;i<65536;i++)t[i]=R();return _noise=t}
window.FXD=FXD;

/* ---------- migrate old saves: map retired effects to their closest honest replacement ---------- */
const OLD={chroma:'rgb',lift:'soft',splice:'hard',d3:'extrude',emboss:'bevel',metal:'shine',distort:'wave',hollow:'outline',sticker:'outline'};
function fixO(o){
 if(!o||o._fx2||o.t=='light')return o;
 if(o.t=='glass'){o.t='rect';o.gl=1;if(!o.rad&&!o.rc)o.rad=30}
 const L=[];const add=(k,c,i)=>{if(FXD[k]&&!L.some(e=>e.k==k))L.push({k,c:c||undefined,i})};
 const feed=(k,c,i)=>{if(!k)return;if(k=='glass'){if(o.t!='text')o.gl=1;return}
  if(k=='box'){return}
  if(k=='outline'||k=='sticker'){add('outline',o.stroke||'#ffffff',Math.max(1,o.sw||6));if(k=='sticker')add('soft','#000000',.7);if(o.t!='line')o.sw=0;return}
  const m=OLD[k]||k;if(FXD[m])add(m,c,i)};
 if(o.fx)feed(o.fx,o.fxc,o.fxi);(o.fxs||[]).forEach(e=>feed(e.k,e.c,e.i));
 o.fx='';o.fxc=undefined;o.fxi=1;o.fxs=[];
 L.forEach((e,n)=>{const d=FXD[e.k];const ent={k:e.k,c:e.c||d.dc||undefined,i:e.i==null?d.rng[3]:+e.i};if(n==0){o.fx=ent.k;o.fxc=ent.c;o.fxi=ent.i}else o.fxs.push(ent)});
 o._fx2=1;return o}
window.fixO=fixO;
const stackOf=o=>{fixO(o);const L=[];if(o.fx&&FXD[o.fx])L.push({k:o.fx,c:o.fxc,i:o.fxi});(o.fxs||[]).forEach(e=>{if(FXD[e.k])L.push(e)});
 return L.map(e=>{const d=FXD[e.k];return{k:e.k,c:e.c||d.dc||'#ffffff',i:e.i==null?d.rng[3]:clamp(+e.i,d.rng[0],d.rng[1])}})};
window.fxStack=stackOf;

/* ---------- image cache ---------- */
const IM=new Map();
function imgSync(src,onload){if(!src)return null;let r=IM.get(src);if(r&&r.ok)return r.im;if(!r){const im=new Image();r={im,ok:0};IM.set(src,r);im.crossOrigin='anonymous';im.onload=()=>{r.ok=1;if(onload)onload()};im.onerror=()=>{r.bad=1};im.src=src}return null}
function imgAsync(src){return new Promise(res=>{if(!src)return res(null);let r=IM.get(src);if(r&&r.ok)return res(r.im);if(r&&r.bad)return res(null);const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{IM.set(src,{im,ok:1});res(im)};im.onerror=()=>{IM.set(src,{im,ok:0,bad:1});res(null)};im.src=src})}

/* ---------- painting the object itself (no effects) ---------- */
const BHH=o=>typeof bh=='function'?bh(o):(o.t=='line'?(o.sw||6):o.h);
function lg(x,o,w,h){const a=((o.a||135)-90)*Math.PI/180,cx=w/2,cy=h/2,L=Math.abs(w*Math.cos(a))/2+Math.abs(h*Math.sin(a))/2,g=x.createLinearGradient(cx-Math.cos(a)*L,cy-Math.sin(a)*L,cx+Math.cos(a)*L,cy+Math.sin(a)*L);(o.stops||[[0,o.fill],[1,o.c2]]).forEach(s=>g.addColorStop(s[0],s[1]));return g}
const fillOf=(x,o,w,h)=>o.g?lg(x,o,w,h):o.fill;
function shapePath(x,o,w,h,ins){ins=ins||0;x.beginPath();
 if(o.t=='ellipse')x.ellipse(w/2,h/2,Math.max(0,w/2-ins),Math.max(0,h/2-ins),0,0,TAU);
 else if(o.t=='poly'&&o.cp)polyPath(x,{w,h,cp:o.cp});
 else x.roundRect(ins,ins,Math.max(0,w-2*ins),Math.max(0,h-2*ins),o.rc?o.rc.map(v=>Math.max(0,v-ins)):Math.max(0,(o.rad||0)-ins))}
window.shapePath=shapePath;

function paintText(x,o,w,h){
 o={...o,lh:o.lh||1.1,al:o.al||'left',ls:o.ls||0,fw:o.fw||700,fs:o.fs||60,font:o.font||'Inter',txt:o.txt==null?'':o.txt};
 x.font=`${o.it?'italic ':''}${o.fw} ${o.fs}px '${o.font}'`;x.textBaseline='alphabetic';x.textAlign=o.al;try{x.letterSpacing=o.ls+'px'}catch(e){}
 const fs=fillOf(x,o,w,h),mm=x.measureText('Hg'),bo=(mm.fontBoundingBoxAscent-mm.fontBoundingBoxDescent)/2||o.fs*.35,
  ls=o.cv?String(o.txt).split('\n'):wrapT(x,String(o.txt),w),lh=o.fs*o.lh,y0=h/2-(ls.length-1)*lh/2+bo,px=o.al=='left'?0:o.al=='right'?w:w/2;
 if(o.cv){x.save();x.textAlign='center';x.textBaseline='middle';try{x.letterSpacing='0px'}catch(e){}x.fillStyle=fs;arc(o).forEach(q=>{x.save();x.translate(q.x,q.y);x.rotate(q.a);x.fillText(q.ch,0,0);x.restore()});x.restore();return}
 ls.forEach((l,i)=>{if(o.sw){x.lineWidth=o.sw*2;x.lineJoin='round';x.strokeStyle=o.stroke;x.strokeText(l,px,y0+i*lh)}x.fillStyle=fs;x.fillText(l,px,y0+i*lh)})}

function paintShape(x,o,w,h){
 const line=o.t=='line',ins=(o.sw&&!line&&o.t!='poly')?o.sw/2:0;
 if(line){x.beginPath();x.roundRect(0,0,w,h,o.rc?o.rc:(o.rad||0))}else shapePath(x,o,w,h,ins);
 x.fillStyle=fillOf(x,o,w,h);x.fill();
 if(o.sw&&!line){x.strokeStyle=o.stroke;if(o.t=='poly'){x.save();x.clip();x.lineWidth=o.sw*2;x.stroke();x.restore()}else{x.lineWidth=o.sw;x.stroke()}}}

function paintGlass(x,o,w,h){
 const tc=o.gc||'#ffffff',ta=o.gt==null?.22:o.gt;
 shapePath(x,o,w,h,0);const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,rga(tc,Math.min(1,ta*1.8)));g.addColorStop(1,rga(tc,ta*.35));x.fillStyle=g;x.fill();
 /* edge light: strong top-left, faint bottom-right */
 shapePath(x,o,w,h,.9);const e=x.createLinearGradient(0,0,w,h);e.addColorStop(0,'rgba(255,255,255,.95)');e.addColorStop(.45,'rgba(255,255,255,.28)');e.addColorStop(1,'rgba(255,255,255,.55)');x.lineWidth=1.8;x.strokeStyle=e;x.stroke();
 if(o.sw){shapePath(x,o,w,h,o.sw/2);x.lineWidth=o.sw;x.strokeStyle=o.stroke;x.stroke()}}

function duoPx(C,a,b){const w=C.width,h=C.height,x=ctx2(C),id=x.getImageData(0,0,w,h),d=id.data,A=hx(a).map(v=>v*255),B=hx(b).map(v=>v*255);
 for(let i=0;i<d.length;i+=4){const g=(d[i]+d[i+1]+d[i+2])/765;for(let j=0;j<3;j++)d[i+j]=A[j]+(B[j]-A[j])*g}x.putImageData(id,0,0)}

function paintImage(B,P,o,w,h,im){
 const x=ctx2(B);x.save();x.translate(P,P);
 const t=mk(w,h),y=ctx2(t);
 MK(y,{w,h,cp:o.cp,rc:o.rc,rad:o.rad});y.clip();
 const g=igeo(o,im.width,im.height);y.save();y.translate(g.x+g.w/2,g.y+g.h/2);y.scale(o.fl||1,o.fv||1);y.drawImage(im,-g.w/2,-g.h/2,g.w,g.h);y.restore();
 VG(y,o);
 if(o.duo)duoPx(t,o.duo[0],o.duo[1]);
 if(o.sw){MK(y,{w,h,cp:o.cp,rc:o.rc,rad:o.rad});y.lineWidth=o.sw*2;y.strokeStyle=o.stroke;y.stroke()}
 if(o.fe){y.save();y.globalCompositeOperation='destination-in';y.translate(w/2,h/2);y.scale(1,h/w);const r=w/2,gg=y.createRadialGradient(0,0,r*(1-o.fe),0,0,r);gg.addColorStop(0,'#000');gg.addColorStop(1,'rgba(0,0,0,0)');y.fillStyle=gg;y.fillRect(-w/2,-w/2,w,w);y.restore()}
 x.drawImage(t,0,0);x.restore()}

/* how far the letters reach outside the text box, so nothing gets cut */
const MX=mk(1,1).getContext('2d');
function inkPad(o,w,h){const fs=o.fs||60,al=o.al||'left';let p=0;
 if(o.cv){arc({...o,fs,txt:String(o.txt||''),fw:o.fw||700,font:o.font||'Inter',ls:o.ls||0,w,h}).forEach(q=>{p=Math.max(p,fs-q.x,q.x+fs-w,fs-q.y,q.y+fs-h)})}
 else{MX.font=`${o.it?'italic ':''}${o.fw||700} ${fs}px '${o.font||'Inter'}'`;MX.textAlign=al;MX.textBaseline='alphabetic';try{MX.letterSpacing=(o.ls||0)+'px'}catch(e){}
  const mm=MX.measureText('Hg'),bo=(mm.fontBoundingBoxAscent-mm.fontBoundingBoxDescent)/2||fs*.35,ls=wrapT(MX,String(o.txt||''),w),lh=fs*(o.lh||1.1),y0=h/2-(ls.length-1)*lh/2+bo,px=al=='left'?0:al=='right'?w:w/2;
  ls.forEach((l,i)=>{const m=MX.measureText(l),y=y0+i*lh;p=Math.max(p,m.actualBoundingBoxLeft-px,px+m.actualBoundingBoxRight-w,m.actualBoundingBoxAscent-y,y+m.actualBoundingBoxDescent-h)})}
 return Math.ceil(p+(o.sw||0))+2}

window.textOverflows=o=>!o.cv&&inkPad(o,o.w,o.h)-(o.sw||0)-2>1;
window.fitFont=o=>{let lo=8,hi=o.fs;while(lo<hi){const m=Math.ceil((lo+hi)/2);if(textOverflows({...o,fs:m}))hi=m-1;else lo=m}o.fs=lo};

/* ---------- build one layer ---------- */
const LC=new Map();
const srcIds=new Map();let srcN=0;const sid=s=>{if(!s)return 0;let v=srcIds.get(s);if(!v){v=++srcN;srcIds.set(s,v)}return v};
const KEYS=['t','w','h','fill','c2','g','a','stops','rad','rc','cp','stroke','sw','txt','fs','fw','font','ls','lh','al','it','cv','cz','cx','cy','fit','vg','fe','duo','fl','fv','gl','gb','gt','gc','k3','rx','ry','sh3','gs','sx','sy','sz','fx','fxc','fxi','fxs','fixed'];
function keyOf(o){const f=o.f||{};return JSON.stringify([KEYS.map(k=>o[k]),o.mat&&[JSON.stringify(o.mat,(k,v)=>k=='src'?sid(v):v),o.mat.map=='canvas'&&[o.x,o.y,W,H]],sid(o.src),sid(o.tex),o.id,f.bl||0,window.SOLID?SOLID.ver:0,o.t=='text'&&document.fonts&&document.fonts.check(`${o.fw||700} 20px '${o.font||'Inter'}'`)?1:0])}

function buildLayer(o,im){
 fixO(o);
 const st=stackOf(o),w=Math.max(1,o.w),h=Math.max(1,BHH(o));
 let P=4;st.forEach(e=>{P=Math.max(P,Math.ceil(FXD[e.k].need(e.i,w,h)))});if(o.f&&o.f.bl)P=Math.max(P,Math.ceil(o.f.bl*3));
 P=Math.min(P,360)|0;if(o.t=='text')P+=inkPad(o,w,h);
 const refl=st.find(e=>e.k=='reflect'),extraB=refl?Math.round(h*.7*Math.min(1.6,refl.i))+24:0;
 const CW=Math.ceil(w)+2*P,CH=Math.ceil(h)+2*P+extraB;
 const B=mk(CW,CH),x=ctx2(B);
 if(o.t=='text'){x.save();x.translate(P,P);if(o.fixed&&!o.cv){x.beginPath();x.rect(0,0,w,h);x.clip()}paintText(x,o,w,h);x.restore()}
 else if(o.t=='img'){if(im)paintImage(B,P,o,w,h,im);else{x.save();x.translate(P,P);x.fillStyle='rgba(255,255,255,.05)';x.fillRect(0,0,w,h);x.restore()}}
 else if(o.t=='solid'){const s=window.SOLID&&SOLID.render(o,Math.ceil(w),Math.ceil(h));if(s)x.drawImage(s,P,P,w,h)}
 else{x.save();x.translate(P,P);if(o.gl)paintGlass(x,o,w,h);else paintShape(x,o,w,h);x.restore()}
 if(o.mat&&window.matApply)matApply(B,o,w,h,P);
 /* pipeline: surface -> behind -> object -> light */
 const par=e=>({c:e.c,i:e.i,w,h,P,o});
 let obj=B;
 const pre=st.filter(e=>FXD[e.k].pre);pre.forEach(e=>{obj=FXD[e.k].pre(obj,par(e))});
 st.filter(e=>FXD[e.k].ph==0).sort((a,b)=>FXD[a.k].pri-FXD[b.k].pri).forEach(e=>{obj=FXD[e.k].fn(obj,par(e))});
 const out=mk(CW,CH),ox=ctx2(out);
 st.filter(e=>FXD[e.k].ph==2&&!FXD[e.k].front).forEach(e=>ox.drawImage(FXD[e.k].fn(obj,par(e)),0,0));
 ['reflect','long','extrude','hard','echo','soft'].forEach(k=>{const e=st.find(q=>q.k==k);if(e)ox.drawImage(FXD[k].fn(obj,par(e)),0,0)});
 ox.drawImage(obj,0,0);
 st.filter(e=>FXD[e.k].front).forEach(e=>{ox.save();ox.globalCompositeOperation='screen';ox.drawImage(FXD[e.k].fn(obj,par(e)),0,0);ox.restore()});
 return{cv:out,P,w,h}}

function layerSync(o,onload){
 const ck=keyOf(o);let L=LC.get(ck);if(L)return L;
 const im=o.t=='img'?imgSync(o.src,onload):null;
 if(o.t=='img'&&!im)return null;
 L=buildLayer(o,im);LC.set(ck,L);if(LC.size>96)LC.delete(LC.keys().next().value);return L}
async function layerAsync(o){
 if(o.t=='img')await imgAsync(o.src);
 if(o.t=='solid'&&window.SOLID)await SOLID.ready(o);
 if(o.t=='text'&&document.fonts)try{await document.fonts.load(`${o.fw} 40px '${o.font}'`,o.txt||' ')}catch(e){}
 return layerSync(o)||buildLayer(o,null)}
window.renderLayer=layerSync;window.renderLayerAsync=layerAsync;window.buildLayerFor=buildLayer;

/* which layers go through the shared painter (everything else is plain, identical CSS) */
const needsLayer=o=>o&&o.t!='light'&&(o.t=='text'||o.mat||o.t=='solid'||o.gl||o.duo||stackOf(o).length>0);
window.needsLayer=needsLayer;

/* ---------- frosted glass: backdrop blur (editor: CSS, export: pixel blur of what is underneath) ---------- */
const GB=o=>o.gb==null?16:o.gb,GSAT=1.25;
window.glassBackdropCSS=o=>`blur(${GB(o)}px) saturate(${GSAT})`;
function glassExport(x,o,c,w,h){
 /* x already carries the object's transform; paint the blurred backdrop clipped to the shape */
 const m=x.getTransform(),inv=m.inverse(),pts=[[0,0],[w,0],[w,h],[0,h]].map(([a,b])=>{const p=m.transformPoint(new DOMPoint(a,b));return[p.x,p.y]}),
  X0=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[0])))),Y0=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1])))),X1=Math.min(c.width,Math.ceil(Math.max(...pts.map(p=>p[0])))),Y1=Math.min(c.height,Math.ceil(Math.max(...pts.map(p=>p[1]))));
 if(X1<=X0||Y1<=Y0)return;void inv;
 const reg=mk(X1-X0,Y1-Y0);ctx2(reg).drawImage(c,X0,Y0,X1-X0,Y1-Y0,0,0,X1-X0,Y1-Y0);
 const bl=blurPx(reg,GB(o),GSAT);
 x.save();shapePath(x,o,w,h,0);x.clip();x.setTransform(1,0,0,1,0,0);x.drawImage(bl,X0,Y0);x.restore()}

/* ---------- export: the one true drawAll ---------- */
async function drawAll2(T){
 const S0=T||curS(),CW=T&&T.w||W,CH=T&&T.h||H,c=mk(CW,CH),x=ctx2(c);
 const gr=(o,w,h)=>lg(x,o,w,h);
 if(!S0.bg.t){x.fillStyle=S0.bg.g?gr({a:S0.bg.a,fill:S0.bg.c,c2:S0.bg.c2},CW,CH):S0.bg.c;x.fillRect(0,0,CW,CH)}
 for(const o of S0.o){
  if(o.hide)continue;
  if(o.t=='light'){lightExport(x,o,CW,CH);continue}
  const L=await layerAsync(o),h=BHH(o);
  x.save();x.translate(o.x+o.w/2,o.y+h/2);x.rotate((o.r||0)*Math.PI/180);if(o.t!='img')x.scale(o.fl||1,o.fv||1);x.translate(-o.w/2,-h/2);x.globalAlpha=o.o;
  if(o.gl)glassExport(x,o,c,o.w,h);
  const f=o.f||{};const fs=filt(f);if(fs!='brightness(1) contrast(1) saturate(1) hue-rotate(0deg) blur(0px) grayscale(0) sepia(0) invert(0)')x.filter=fs;
  x.drawImage(L.cv,-L.P,-L.P);x.restore()}
 return c}
window.drawAll=drawAll2;

/* ---------- editor: swap the live DOM of a layer for the shared canvas ---------- */
function install(e,o){
 const L=layerSync(o,()=>RF(render));if(!L)return;
 const h=BHH(o);
 Object.assign(e.style,{background:'none',border:'none',boxShadow:'none',borderRadius:'0',clipPath:'none',webkitMaskImage:'none',maskImage:'none',color:'transparent',webkitTextStroke:'0',textShadow:'none',overflow:'visible',display:'block',webkitBackgroundClip:'border-box',filter:(function(){const f=filt(o.f);return f=='brightness(1) contrast(1) saturate(1) hue-rotate(0deg) blur(0px) grayscale(0) sepia(0) invert(0)'?'none':f})()});
 e.style.pointerEvents='none';e.textContent='';e.classList.remove('sp');
 if(o.gl){const b=document.createElement('div');b.className='gbd';b.style.cssText=`position:absolute;inset:0;pointer-events:none;backdrop-filter:${glassBackdropCSS(o)};-webkit-backdrop-filter:${glassBackdropCSS(o)}`;
  if(o.t=='poly'&&o.cp){const pts=polyPts(o.cp).map(([x,y])=>(x*100).toFixed(2)+','+(y*100).toFixed(2)).join(' '),u='url("data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${pts}"/></svg>`)+'")';
   b.style.webkitMaskImage=b.style.maskImage=u;b.style.webkitMaskSize=b.style.maskSize='100% 100%';b.style.webkitMaskRepeat=b.style.maskRepeat='no-repeat'}
  else if(o.t=='ellipse')b.style.borderRadius='50%';else b.style.borderRadius=o.rc?o.rc.map(v=>v+'px').join(' '):(o.rad||0)+'px';e.appendChild(b)}
 const c=document.createElement('canvas');c.width=L.cv.width;c.height=L.cv.height;c.className='fxl';c.style.cssText=`position:absolute;left:${-L.P}px;top:${-L.P}px;width:${c.width}px;height:${c.height}px;pointer-events:none;max-width:none`;
 ctx2(c).drawImage(L.cv,0,0);e.appendChild(c);
 /* editor-only warning, never exported */
 if(o.t=='text'&&o.fixed&&textOverflows(o)){e.style.outline='3px dashed #ffb300';e.title='Text is cropped'}
 /* only the visible shape is clickable, so transparent corners never steal clicks */
 const hit=document.createElement('div');hit.style.cssText='position:absolute;inset:0;pointer-events:auto;cursor:inherit';
 if(o.t=='ellipse')hit.style.borderRadius='50%';else if(o.t=='poly'&&o.cp)hit.style.clipPath=o.cp;
 e.appendChild(hit);e.style.height=h+'px';if(typeof clickThru=='function'&&clickThru(o))hit.style.pointerEvents='none'}
{const _r=render;render=function(){_r();if(!window.__fxReady)return;S.o.forEach(o=>{if(o.hide||o.t=='light')return;const e=$(`.o[data-id="${o.id}"]`);if(!e)return;
  if(typeof editId!='undefined'&&editId==o.id&&o.t=='text')return;
  if(needsLayer(o))install(e,o)})}}

/* retire the old CSS-only effect paths so they can never disagree with the export */
shadow=()=>'';tshadow=()=>'';imgfx=()=>'';fxf=o=>'';
if(typeof updDefs=='function'){const _u=updDefs;updDefs=function(){try{_u()}catch(e){}}}

/* ---------- little previews for effect tiles, painted by the real renderer ---------- */
const TH=new Map();const thumbPx=(e)=>e.k=='outline'?{...e,i:Math.max(1,(e.i==null?6:e.i)*.4)}:e;
window.fxThumb=function(list,box){
 const key=JSON.stringify([list,box||0]);if(TH.has(key))return TH.get(key);
 const o={id:1,t:'text',txt:'Aa',fs:44,fw:800,font:'Inter',fill:'#ffffff',w:84,h:54,al:'center',lh:1.1,ls:0,x:0,y:0,r:0,o:1,fx:'',fxs:[],fl:1,fv:1,rad:0,f:{},stroke:'#fff',sw:0};
 list.map(thumbPx).forEach((e,n)=>{const d=FXD[e.k];if(!d)return;const ent={k:e.k,c:e.c||d.dc||undefined,i:e.i==null?d.rng[3]:e.i};if(n==0){o.fx=ent.k;o.fxc=ent.c;o.fxi=ent.i}else o.fxs.push(ent)});
 o._fx2=1;
 const L=buildLayer(o,null),W2=108,H2=70,cvs=mk(W2,H2),x=ctx2(cvs);x.fillStyle='#363a47';x.fillRect(0,0,W2,H2);
 const sc=Math.min(1,(W2)/(o.w+80));x.translate(W2/2,H2/2);x.scale(sc,sc);x.drawImage(L.cv,-L.P-o.w/2,-L.P-o.h/2);
 const u=cvs.toDataURL('image/png');TH.set(key,u);return u};


/* ---------- right-panel: frosted glass controls for any shape ---------- */
{const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp');if(!o||!['rect','ellipse','poly'].includes(o.t))return;
 const st=[...p.querySelectorAll('h4')].find(h=>/State/.test(h.textContent));if(!st)return;
 const R=(l,a,min,max,stp,v)=>`<label class="r">${l}<input type="range" min="${min}" max="${max}" step="${stp}" value="${v}" ${a}><span>${v}</span></label>`;
 st.insertAdjacentHTML('beforebegin',`<h4>${ic('glass-water')} Frosted glass</h4><div class="seg"><button class="b ${o.gl?'on':''}" data-gl="1">${ic('glass-water')}Glass on</button><button class="b ${o.gl?'':'on'}" data-gl="0">Solid</button></div>`+
  (o.gl?R('Blur','data-gb',0,40,1,o.gb==null?16:o.gb)+R('Tint','data-gt',0,.8,.01,o.gt==null?.22:o.gt)+`<label class="r">Tint colour<input type="color" data-gc value="${o.gc||'#ffffff'}"><span></span></label>`:''));
 ICN();
 p.querySelectorAll('[data-gl]').forEach(b=>b.onclick=()=>{o.gl=b.dataset.gl=='1'?1:0;if(o.gl&&!o.rc&&!o.rad&&o.t=='rect')o.rad=30;push();all()});
 const bind=(sel,k,num)=>p.querySelectorAll(sel).forEach(i=>{i.oninput=()=>{o[k]=num?+i.value:i.value;if(i.nextElementSibling&&num)i.nextElementSibling.textContent=i.value;RF(render)};i.onchange=()=>push()});
 bind('[data-gb]','gb',1);bind('[data-gt]','gt',1);bind('[data-gc]','gc',0)}}

{const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp'),a=o&&o.t=='text'&&!o.cv&&p.querySelector('textarea[data-p=txt]');if(!a)return;const cut=o.fixed&&textOverflows(o);
 a.insertAdjacentHTML('afterend',`<div class="seg"><button class="b ${o.fixed?'':'on'}" data-box="0">Auto height</button><button class="b ${o.fixed?'on':''}" data-box="1">Fixed size</button></div>`+(cut?'<p class="mu">Text is cropped.</p><button class="b" data-fit style="margin-bottom:8px">Fit text</button>':''));
 p.querySelectorAll('[data-box]').forEach(b=>b.onclick=()=>{o.fixed=+b.dataset.box;if(!o.fixed)fitText(o,true);push();all()});
 const f=p.querySelector('[data-fit]');if(f)f.onclick=()=>{fitFont(o);push();all()}}}
window.fxFlush=()=>LC.clear();
window.__fxReady=1;
})();
