/* Painting on images. With a selection, nothing outside it changes. The original photo is kept. */
(()=>{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const TOOLS={paint:['Paint','source-over'],glow:['Glow','screen'],soft:['Soft light','soft-light'],high:['Highlight','overlay'],shadow:['Shadow','multiply'],erase:['Eraser','destination-out'],blur:['Blur','source-over'],texture:['Texture','source-over']};
window.paintImage2=async(o,sel)=>{
 const im=new Image();im.src=o.src;await im.decode();const W_=im.naturalWidth,H_=im.naturalHeight,cv=mk(W_,H_),x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
 const v={tool:'paint',tip:'round',color:'#ff3366',size:Math.round(W_/20),hard:60,op:100,space:15,power:2},undo=[],redo=[],MAX=Math.max(3,Math.min(20,(2e8/(W_*H_*4))|0));
 let base,layer,last,blurred,tex,tipImg,dirty=0;
 const ui=document.createElement('div');ui.id='objpaint';ui.style.cssText='position:fixed;inset:0;z-index:9999;background:var(--ws);color:var(--tx);display:flex;flex-wrap:wrap;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 12px 12px;overflow:auto';
 const btn=(k,val,t)=>`<button class="b" data-${k}="${val}">${t}</button>`,range=(k,t,a,b)=>`<label class="mu">${t} <input type="range" data-r="${k}" min="${a}" max="${b}" value="${v[k]}"></label>`;
 ui.innerHTML=`<div style="flex:1 1 320px;display:flex;align-items:center;justify-content:center;min-height:240px"></div>
 <aside style="flex:0 1 250px;display:flex;flex-direction:column;gap:8px"><b>Paint</b><p class="mu">${sel?'Limited to your selection.':'Painting the whole image. Use Object Selection to limit it.'}</p>
 <select data-r="tool">${Object.entries(TOOLS).map(([k,t])=>`<option value="${k}">${t[0]}</option>`).join('')}</select>
 <select data-r="tip"><option value="round">Round tip</option><option value="square">Square tip</option><option value="spray">Spray</option><option value="image">Image tip…</option></select>
 <label class="mu">Colour <input type="color" data-r="color" value="${v.color}"></label>
 ${range('size','Size',2,Math.max(20,W_>>1))}${range('hard','Hardness',0,99)}${range('op','Opacity',1,100)}${range('space','Spacing',2,100)}${range('power','Glow intensity',1,5)}
 <div class="seg">${btn('a','undo','Undo')}${btn('a','redo','Redo')}</div><div class="seg">${btn('a','fill','Fill')}${btn('a','del','Delete pixels')}</div>
 ${btn('a','ok','Apply')}${btn('a','cancel','Cancel')}</aside>`;
 cv.style.cssText='max-width:100%;max-height:85vh;touch-action:none;cursor:crosshair;background:repeating-conic-gradient(#555 0 25%,#777 0 50%) 0 0/16px 16px';ui.firstElementChild.appendChild(cv);document.body.appendChild(ui);
 const snap=()=>{undo.push(x.getImageData(0,0,W_,H_));if(undo.length>MAX)undo.shift();redo.length=0;dirty=1};
 function stamp(px,py){const g=layer.getContext('2d'),s=v.size,r=s/2;
  if(v.tip=='image'&&tipImg){g.drawImage(tipImg,px-r,py-r,s,s*tipImg.height/tipImg.width);return}
  if(v.tip=='spray'){g.fillStyle=v.color;for(let i=0;i<24;i++){const a=Math.random()*7,d=Math.sqrt(Math.random())*r;g.fillRect(px+Math.cos(a)*d,py+Math.sin(a)*d,Math.max(1,s/30),Math.max(1,s/30))}return}
  if(v.tip=='square'){g.fillStyle=v.color;g.fillRect(px-r,py-r,s,s);return}
  const gr=g.createRadialGradient(px,py,r*v.hard/100,px,py,r);gr.addColorStop(0,v.color);gr.addColorStop(1,v.color+'00');g.fillStyle=gr;g.fillRect(px-r,py-r,s,s)}
 /* redraw = picture before the stroke + the stroke, clipped to the selection */
 function compose(){const s=mk(W_,H_),g=s.getContext('2d');
  if(v.tool=='glow'){g.globalCompositeOperation='lighter';g.filter=`blur(${v.size/3}px)`;for(let i=0;i<v.power;i++)g.drawImage(layer,0,0);g.filter='none';g.globalAlpha=.5;g.drawImage(layer,0,0);g.globalAlpha=1}else g.drawImage(layer,0,0);
  if(v.tool=='blur'||(v.tool=='texture'&&tex)){g.globalCompositeOperation='source-in';if(v.tool=='blur')g.drawImage(blurred,0,0);else{g.fillStyle=g.createPattern(tex,'repeat');g.fillRect(0,0,W_,H_)}}
  if(sel){g.globalCompositeOperation='destination-in';g.drawImage(sel,0,0,W_,H_)}
  x.clearRect(0,0,W_,H_);x.drawImage(base,0,0);x.save();x.globalAlpha=v.op/100;
  if(v.tool=='blur'){x.globalCompositeOperation='destination-out';x.drawImage(s,0,0);x.globalCompositeOperation='lighter'}else x.globalCompositeOperation=TOOLS[v.tool][1];
  x.drawImage(s,0,0);x.restore()}
 const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W_/r.width,(e.clientY-r.top)*H_/r.height]};
 cv.onpointerdown=e=>{if(v.tool=='texture'&&!tex)return pick(i=>tex=i);cv.setPointerCapture(e.pointerId);snap();base=mk(W_,H_);base.getContext('2d').drawImage(cv,0,0);layer=mk(W_,H_);
  if(v.tool=='blur'){blurred=mk(W_,H_);const g=blurred.getContext('2d');g.filter=`blur(${Math.max(2,v.size/8)}px)`;g.drawImage(base,0,0)}last=at(e);stamp(...last);compose()};
 cv.onpointermove=e=>{if(!layer)return;const p=at(e),step=Math.max(1,v.size*v.space/100),d=Math.hypot(p[0]-last[0],p[1]-last[1]);if(d<step)return;const a=last;for(let t=step;t<=d;t+=step){last=[a[0]+(p[0]-a[0])*t/d,a[1]+(p[1]-a[1])*t/d];stamp(...last)}compose()};
 cv.onpointerup=cv.onpointercancel=()=>{layer=base=blurred=null};
 function pick(done){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{try{const i=new Image();i.src=await shrink(f.files[0]);await i.decode();done(i)}catch(e){toast('Could not read that image')}};f.click()}
 function whole(mode){snap();const s=mk(W_,H_),g=s.getContext('2d');g.fillStyle=v.color;g.fillRect(0,0,W_,H_);if(sel){g.globalCompositeOperation='destination-in';g.drawImage(sel,0,0,W_,H_)}x.save();x.globalCompositeOperation=mode;x.globalAlpha=mode=='destination-out'?1:v.op/100;x.drawImage(s,0,0);x.restore()}
 ui.addEventListener('keydown',e=>e.stopPropagation());
 ui.oninput=e=>{const k=e.target.dataset.r;if(!k)return;v[k]=e.target.type=='range'?+e.target.value:e.target.value;if(k=='tip'&&v.tip=='image')pick(i=>tipImg=i);if(k=='tool'&&v.tool=='texture')pick(i=>tex=i)};
 ui.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
  if(a=='undo'&&undo.length){redo.push(x.getImageData(0,0,W_,H_));x.putImageData(undo.pop(),0,0)}
  if(a=='redo'&&redo.length){undo.push(x.getImageData(0,0,W_,H_));x.putImageData(redo.pop(),0,0)}
  if(a=='fill')whole('source-over');if(a=='del')whole('destination-out');
  if(a=='ok'&&dirty){o.orig=o.orig||o.src;o.src=cv.toDataURL('image/png');o.painted=1;push();all()}
  if(a=='ok'||a=='cancel')ui.remove()}};
{const _rp=rp;rp=function(){_rp();const o=get();if(!o||o.t!='img'||!o.src)return;const b=document.createElement('button');b.className='b';b.dataset.paint=1;b.textContent='Paint';b.style.marginBottom='8px';b.onclick=()=>paintImage2(o).catch(e=>{console.warn(e);toast('Paint could not open')});$('#rp').prepend(b)}}
})();
