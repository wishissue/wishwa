/* Object Selection: the selection is a real mask at image resolution. */
(()=>{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function open(o){
 const im=new Image();im.src=o.painted?o.src:o.orig||o.src;await im.decode();const W_=im.naturalWidth,H_=im.naturalHeight,mask=mk(W_,H_),mx=mask.getContext('2d',{willReadFrequently:true});
 if(o.orig&&!o.painted){const c=new Image();c.src=o.src;await c.decode();mx.drawImage(c,0,0,W_,H_)}
 let tool='auto',mode='add',size=Math.round(W_/20),tol=32,feather=0,preview=0,w,ready,pending,pts;const hist=[],redo=[];
 const ui=document.createElement('div');ui.id='objsel';ui.style.cssText='position:fixed;inset:0;z-index:9999;background:var(--ws);color:var(--tx);display:flex;flex-wrap:wrap;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 12px 12px;overflow:auto';
 const btn=(k,v,t)=>`<button class="b" data-${k}="${v}">${t}</button>`,range=(k,t,v,a,b)=>`<label class="mu">${t} <input type="range" data-r="${k}" min="${a}" max="${b}" value="${v}"></label>`;
 ui.innerHTML=`<div style="flex:1 1 320px;display:flex;align-items:center;justify-content:center;min-height:240px"><canvas style="max-width:100%;max-height:85vh;touch-action:none;cursor:crosshair;background:repeating-conic-gradient(#555 0 25%,#777 0 50%) 0 0/16px 16px"></canvas></div>
 <aside style="flex:0 1 250px;display:flex;flex-direction:column;gap:8px"><b>Object Selection</b><p class="mu" data-s>Auto: click an object or drag a box around it.</p>
 ${[['auto','Auto'],['rect','Rectangle'],['lasso','Lasso'],['brush','Brush'],['wand','Colour wand']].map(a=>btn('t',...a)).join('')}<div class="seg">${btn('m','add','Add')}${btn('m','sub','Subtract')}</div>
 ${range('size','Brush size',size,2,Math.round(W_/4))}${range('tol','Wand tolerance',tol,1,120)}${range('feather','Feather',0,0,40)}
 <div class="seg">${btn('a','undo','Undo')}${btn('a','redo','Redo')}${btn('a','invert','Invert')}${btn('a','clear','Clear')}${btn('a','preview','Preview')}</div>
 ${btn('a','refine','Refine edges')}${btn('a','keep','Keep selection')}${btn('a','delete','Delete selection')}${btn('a','paint','Paint in selection')}${btn('a','cancel','Cancel')}</aside>`;
 document.body.appendChild(ui);const cv=ui.querySelector('canvas'),x=cv.getContext('2d'),say=t=>ui.querySelector('[data-s]').textContent=t;cv.width=W_;cv.height=H_;
 const soft=()=>{const c=mk(W_,H_),g=c.getContext('2d');g.filter=`blur(${feather}px)`;g.drawImage(mask,0,0);return c};
 const cut=(inv)=>{const c=mk(W_,H_),g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation=inv?'destination-out':'destination-in';g.drawImage(soft(),0,0);return c};
 function draw(){x.clearRect(0,0,W_,H_);if(preview)x.drawImage(cut(),0,0);else{x.drawImage(im,0,0);const t=mk(W_,H_),g=t.getContext('2d');g.drawImage(soft(),0,0);g.globalCompositeOperation='source-in';g.fillStyle='#1a73e8';g.fillRect(0,0,W_,H_);x.globalAlpha=.55;x.drawImage(t,0,0);x.globalAlpha=1}
  if(pts&&tool!='brush'){x.strokeStyle='#fff';x.lineWidth=Math.max(1,W_/400);x.beginPath();if(tool=='lasso')pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));else{const a=pts[0],b=pts[pts.length-1];x.rect(a[0],a[1],b[0]-a[0],b[1]-a[1])}x.stroke()}
  ui.querySelectorAll('[data-t],[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.t==tool||b.dataset.m==mode))}
 const snap=()=>{redo.length=0;hist.push(mx.getImageData(0,0,W_,H_));if(hist.length>8)hist.shift()};
 const put=fn=>{mx.save();mx.globalCompositeOperation=mode=='sub'?'destination-out':'source-over';mx.fillStyle=mx.strokeStyle='#000';fn();mx.restore()};
 function wand([sx,sy]){const t=mk(W_,H_),g=t.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,W_,H_).data,out=g.createImageData(W_,H_),seen=new Uint8Array(W_*H_),q=[(sy|0)*W_+(sx|0)],s=q[0]*4;
  seen[q[0]]=1;while(q.length){const i=q.pop();if(Math.max(Math.abs(d[i*4]-d[s]),Math.abs(d[i*4+1]-d[s+1]),Math.abs(d[i*4+2]-d[s+2]))>tol)continue;out.data[i*4+3]=255;
   for(const j of[i%W_?i-1:-1,i%W_<W_-1?i+1:-1,i-W_,i+W_])if(j>=0&&j<W_*H_&&!seen[j]){seen[j]=1;q.push(j)}}
  g.putImageData(out,0,0);put(()=>mx.drawImage(t,0,0))}
 async function auto(a,b){const f=p=>[p[0]/W_,p[1]/H_],box=Math.hypot(b[0]-a[0],b[1]-a[1])>W_/50;
  pending={pts:box?[f([Math.min(a[0],b[0]),Math.min(a[1],b[1])]),f([Math.max(a[0],b[0]),Math.max(a[1],b[1])])]:[f(a)],labels:box?[2,3]:[1]};
  if(box){const p=pending.pts;p.push([(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]);pending.labels.push(1)}/* the box centre marks the object */
  if(ready){say('Selecting…');return w.postMessage(pending)}if(w)return;say('Loading selection model (41 MB on first use)…');
  try{const blob=await(await fetch(im.src)).blob();w=new Worker('ai-worker.js');const fail=m=>{say('Auto selection failed: '+m+'. The other tools still work.');w.terminate();w=null};w.onerror=e=>fail(e.message);
   w.onmessage=({data:d})=>{if(d.status)say(d.status);else if(d.error)fail(d.error);else if(d.ready){ready=1;w.postMessage(pending)}else{const t=mk(d.mask.width,d.mask.height);t.getContext('2d').putImageData(d.mask,0,0);snap();put(()=>mx.drawImage(t,0,0,W_,H_));say('Selected. Use Add or Subtract to refine.');draw()}};
   w.postMessage({samStart:blob})}catch(e){say('Auto selection is unavailable.')}}
 function refine(){const k=Math.min(1,1024/Math.max(W_,H_)),w=Math.round(W_*k),h=Math.round(H_*k),read=(src,W2,H2)=>{const g=mk(W2,H2).getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,W2,H2);return g.getImageData(0,0,W2,H2)};
  const I=read(im,w,h).data,M=read(mask,w,h).data,n=w*h,r=Math.max(3,Math.round(Math.max(w,h)/150)),g=new Float32Array(n),p=new Float32Array(n);for(let i=0;i<n;i++){g[i]=(I[i*4]*.3+I[i*4+1]*.6+I[i*4+2]*.1)/255;p[i]=M[i*4+3]/255}
  const box=s=>{const t=new Float32Array(n),o=new Float32Array(n),run=(a,b,len,lines,step,jump)=>{for(let l=0;l<lines;l++){const at_=i=>a[l*jump+Math.max(0,Math.min(len-1,i))*step];let sum=0;for(let i=-r;i<=r;i++)sum+=at_(i);for(let i=0;i<len;i++){b[l*jump+i*step]=sum/(2*r+1);sum+=at_(i+r+1)-at_(i-r)}}};run(s,t,w,h,1,w);run(t,o,h,w,w,1);return o};
  const mg=box(g),mp=box(p),gg=box(g.map(v=>v*v)),gp=box(g.map((v,i)=>v*p[i])),A=new Float32Array(n),B=new Float32Array(n);for(let i=0;i<n;i++){A[i]=(gp[i]-mg[i]*mp[i])/(gg[i]-mg[i]*mg[i]+.001);B[i]=mp[i]-A[i]*mg[i]}
  const a=box(A),b=box(B),F=read(im,W_,H_).data,out=mx.getImageData(0,0,W_,H_);for(let y=0;y<H_;y++){const sy=Math.min(h-1,y*k|0)*w;for(let x2=0;x2<W_;x2++){const s=sy+Math.min(w-1,x2*k|0),i=(y*W_+x2)*4;if(mp[s]<.02||mp[s]>.98)continue;out.data[i+3]=255*(a[s]*(F[i]*.3+F[i+1]*.6+F[i+2]*.1)/255+b[s])}}mx.putImageData(out,0,0)}
 const at=e=>{const r=cv.getBoundingClientRect();return[Math.max(0,Math.min(W_-1,(e.clientX-r.left)*W_/r.width)),Math.max(0,Math.min(H_-1,(e.clientY-r.top)*H_/r.height))]};
 const stroke=(a,b)=>put(()=>{mx.lineCap='round';mx.lineWidth=size;mx.beginPath();mx.moveTo(...a);mx.lineTo(b[0]+.01,b[1]);mx.stroke()});
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const p=at(e);pts=[p];if(tool=='brush'){snap();stroke(p,p)}if(tool=='wand'){snap();wand(p);pts=null}draw()};
 cv.onpointermove=e=>{if(!pts)return;const p=at(e);if(tool=='brush')stroke(pts[pts.length-1],p);pts.push(p);draw()};
 cv.onpointerup=()=>{if(!pts)return;const a=pts[0],b=pts[pts.length-1];if(tool=='rect'){snap();put(()=>mx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]))}if(tool=='lasso'){snap();put(()=>{mx.beginPath();pts.forEach(p=>mx.lineTo(...p));mx.fill()})}if(tool=='auto')auto(a,b);pts=null;draw()};
 const close=()=>{w&&w.terminate();ui.remove();window.selShare=null};
 overlayKeys(ui);
 ui.oninput=e=>{const k=e.target.dataset.r,v=+e.target.value;if(k=='size')size=v;if(k=='tol')tol=v;if(k=='feather'){feather=v;draw()}};
 ui.onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.t)tool=d.t;if(d.m)mode=d.m;const a=d.a;
  if(a=='undo'&&hist.length){redo.push(mx.getImageData(0,0,W_,H_));mx.putImageData(hist.pop(),0,0)}
  if(a=='redo'&&redo.length){hist.push(mx.getImageData(0,0,W_,H_));mx.putImageData(redo.pop(),0,0)}
  if(a=='clear'){snap();mx.clearRect(0,0,W_,H_)}
  if(a=='invert'){snap();mx.save();mx.globalCompositeOperation='source-out';mx.fillRect(0,0,W_,H_);mx.restore()}
  if(a=='preview')preview^=1;if(a=='refine'){snap();refine()}if(a=='paint'){const s=soft(),any=mx.getImageData(0,0,W_,H_).data.some((v,i)=>i%4==3&&v);if(!any)return say('Select something first.');close();return paintImage2(o,s)}if(a=='cancel')return close();
  if(a=='keep'||a=='delete'){if(!mx.getImageData(0,0,W_,H_).data.some((v,i)=>i%4==3&&v))return say('Select something first.');o.orig=o.orig||o.src;o.src=cut(a=='delete').toDataURL('image/png');close();push();return all()}
  draw()};
 window.selShare=()=>{const d=mx.getImageData(0,0,W_,H_).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>127;return n/(W_*H_)};
 draw()}
{const _rp=rp;rp=function(){_rp();const o=get();if(!o||o.t!='img'||!o.src)return;const b=document.createElement('button');b.className='b';b.dataset.sel=1;b.textContent='Object Selection';b.style.marginBottom='8px';b.onclick=()=>open(o).catch(e=>{console.warn(e);toast('Object Selection could not open')});$('#rp').prepend(b)}}
})();
