/* Layered textures + 2.5D material lighting (an artistic look, not physically based). */
(()=>{
const BL=['source-over','multiply','screen','overlay','soft-light','hard-light','darken','lighten','color-dodge','color-burn','difference','exclusion','hue','saturation','color','luminosity'];
const num=(v,d)=>v==null||!Number.isFinite(+v)?d:+v,mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c};
/* built-in textures are generated, so nothing is downloaded */
const PRE={gold:['#8a6418','#ffe08a',1,.3],silver:['#777d85','#eef1f5',1,.35],chrome:['#2b3038','#ffffff',1,.08],plastic:['#1a73e8','#3b8cf5',0,.3],stone:['#55524e','#aaa59c',0,.9],wood:['#4a2a12','#a8692f',0,.6],fabric:['#35406b','#6d7ab0',0,1]};
const G={};const gen=n=>{if(G[n])return G[n];const S_=256,c=mk(S_,S_),x=c.getContext('2d'),[a,b]=PRE[n]||PRE.gold,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=rgb(a),B=rgb(b),d=x.createImageData(S_,S_);let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647,T=Math.PI*2/S_;
 for(let j=0;j<S_;j++)for(let i=0;i<S_;i++){const r=rnd();let t=n=='wood'?.5+.5*Math.sin(j*T*14+3*Math.sin(i*T*2)+r*.6):n=='stone'?r*.6+.2+.2*Math.sin(i*T*5)*Math.sin(j*T*7):n=='fabric'?((i>>2)+(j>>2))%2*.6+r*.4:n=='plastic'?.5:n=='chrome'?.5+.5*Math.sin(j*T*3+Math.sin(i*T)):.5+.3*Math.sin((i+j)*T*2)+r*.2;
  const k=(j*S_+i)*4;for(let q=0;q<3;q++)d.data[k+q]=A[q]+(B[q]-A[q])*t;d.data[k+3]=255}
 x.putImageData(d,0,0);return G[n]=c};
const IM=new Map();const img=src=>{let i=IM.get(src);if(!i){i=new Image();IM.set(src,i);i.onload=()=>{fxFlush();render();if(ui)preview()};i.src=src}return i};
function compose(m,W_,H_,c=mk(W_,H_),ox=0,oy=0){const x=c.getContext('2d');for(const l of m.layers||[]){const t=l.gen?gen(l.gen):img(String(l.src||''));const tw=t.naturalWidth||t.width,th=t.naturalHeight||t.height;if(!tw||(t.tagName=='IMG'&&!t.complete))continue;
  const masked=l.mk&&l.mk.type,T=masked?mk(W_,H_):null,z=x;{const x=T?T.getContext('2d'):z;x.save();if(!T)x.translate(ox,oy);x.globalAlpha=T?1:num(l.o,1);x.globalCompositeOperation=BL.includes(l.blend)?l.blend:'source-over';x.filter=`brightness(${num(l.br,1)}) contrast(${num(l.ct,1)}) saturate(${num(l.sa,1)})`;
  x.translate(W_*(.5+num(l.x,0)),H_*(.5+num(l.y,0)));x.rotate(num(l.r,0)*Math.PI/180);const k=(l.tile?Math.min(1,Math.max(W_,H_)/1200):Math.max(W_/tw,H_/th))*Math.max(.02,num(l.s,1));x.scale(k,k);
  if(l.tile){x.fillStyle=x.createPattern(t,'repeat');const R=Math.hypot(W_,H_)*1.5/k;x.fillRect(-R,-R,2*R,2*R)}else x.drawImage(t,-tw/2,-th/2);x.restore()}
  if(T){applyMask(T,l.mk);z.save();z.globalAlpha=num(l.o,1);z.globalCompositeOperation=BL.includes(l.blend)?l.blend:'source-over';z.drawImage(T,ox,oy);z.restore()}}return c}
/* white keeps the layer, black hides it */
function applyMask(T,q){const w=T.width,h=T.height,m=mk(w,h),g=m.getContext('2d');
 if(q.type=='image'){const i=img(String(q.src||''));if(!i.complete||!i.naturalWidth)return;g.drawImage(i,0,0,w,h);const d=g.getImageData(0,0,w,h);for(let k=0;k<d.data.length;k+=4)d.data[k+3]=(d.data[k]*.3+d.data[k+1]*.6+d.data[k+2]*.1)*d.data[k+3]/255;g.putImageData(d,0,0)}
 else{const gr=q.type=='radial'?g.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)/2):g.createLinearGradient(0,0,q.type=='left'?w:0,q.type=='top'?h:0);gr.addColorStop(0,'#000');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(0,0,w,h)}
 const t=T.getContext('2d');t.save();t.globalCompositeOperation=q.invert?'destination-out':'destination-in';t.drawImage(m,0,0);t.restore()}
let GL;function light(tex,shape,m){
 if(GL===undefined)try{const c=mk(1,1),g=c.getContext('webgl2',{preserveDrawingBuffer:true}),p=g.createProgram(),sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,'#version 300 es\nprecision highp float;'+s);g.compileShader(o);g.attachShader(p,o)};
  sh(g.VERTEX_SHADER,'out vec2 v;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=vec2(q.x,1.-q.y);gl_Position=vec4(q*2.-1.,0,1);}');
  sh(g.FRAGMENT_SHADER,'in vec2 v;out vec4 o;uniform sampler2D T,S;uniform vec2 px;uniform float metal,rough,relief;float H(vec2 p){return texture(S,p).a+dot(texture(T,p).rgb,vec3(.3,.6,.1))*.25;}void main(){vec3 a=texture(T,v).rgb;vec3 n=normalize(vec3((H(v-vec2(px.x,0))-H(v+vec2(px.x,0)))*relief*3.,(H(v-vec2(0,px.y))-H(v+vec2(0,px.y)))*relief*3.,1.));vec3 L=normalize(vec3(-.4,-.6,.7));float d=max(dot(n,L),0.),s=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),mix(90.,6.,rough))*(1.-rough*.7);float env=.5+.5*sin(n.y*7.+n.x*3.+v.y*4.);vec3 base=a*(.45+.75*d),met=a*(.45+mix(env,.6,rough)*.9);o=vec4(mix(base,met,metal)+mix(vec3(1),a,metal)*s*.6,1);}');
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw 0;g.useProgram(p);g.uniform1i(g.getUniformLocation(p,'S'),1);GL={c,g,p}}catch(e){GL=null}
 if(!GL||GL.g.isContextLost()){GL=GL&&undefined;return tex}const{c,g,p}=GL;c.width=tex.width;c.height=tex.height;g.viewport(0,0,c.width,c.height);
 [tex,shape].forEach((s,i)=>{g.activeTexture(g.TEXTURE0+i);const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,s);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);(s.t=t)});
 g.uniform2f(g.getUniformLocation(p,'px'),3/c.width,3/c.height);for(const[k,d]of[['metal',0],['rough',.5],['relief',.5]])g.uniform1f(g.getUniformLocation(p,k),num(m[k],d));g.drawArrays(g.TRIANGLES,0,3);
 const out=mk(c.width,c.height);out.getContext('2d').drawImage(c,0,0);g.deleteTexture(tex.t);g.deleteTexture(shape.t);return out}
/* paints the material over whatever the object drew (called from fx.js) */
window.matApply=(B,o,w,h,P)=>{try{const m=o.mat;if(!m.layers||!m.layers.length)return;const fixed=m.map=='canvas',MW=fixed?W:w,MH=fixed?H:h,k=Math.min(1,2048/Math.max(MW,MH));
 const area=mk(w*k,h*k),a=area.getContext('2d');const keep=m.keep??+(o.t=='img');if(keep)a.drawImage(B,P,P,w,h,0,0,area.width,area.height);compose(m,MW*k,MH*k,area,fixed?-o.x*k:0,fixed?-o.y*k:0);
 const shape=mk(area.width,area.height),s=shape.getContext('2d');s.filter='blur(3px)';s.drawImage(B,P,P,w,h,0,0,shape.width,shape.height);
 const x=B.getContext('2d');x.save();x.globalCompositeOperation='source-atop';x.globalAlpha=num(m.amt,1);x.drawImage(keep&&!num(m.metal,0)&&!num(m.relief,.5)?area:light(area,shape,m),P,P,w,h);x.restore()}catch(e){console.warn('Material skipped',e)}};
window.matReady=()=>Promise.all(S.o.flatMap(o=>o.mat?.layers||[]).flatMap(l=>[l.src,l.mk?.src]).filter(Boolean).map(s=>img(s).decode().catch(()=>{}))).then(()=>fxFlush());
{const _d=drawAll;drawAll=async function(...a){await matReady();return _d.apply(this,a)}}
/* workspace */
let ui,obj,m,cur=0,scale=1;
const forImage=q=>obj&&obj.t=='img'?{...q,keep:1,metal:0,relief:0,layers:q.layers.map(l=>({...l,blend:'overlay'}))}:q;
const preset=n=>forImage({preset:n,metal:PRE[n][2],rough:PRE[n][3],relief:.6,amt:1,map:'object',layers:[{gen:n,tile:1,name:n}]});
function preview(){const cv=ui.querySelector('canvas'),L=renderLayer({...obj,id:-1,mat:m});if(!L)return;scale=Math.min(1,900/L.cv.width,600/L.cv.height);cv.width=L.cv.width*scale;cv.height=L.cv.height*scale;cv.getContext('2d').drawImage(L.cv,0,0,cv.width,cv.height)}
const slider=(k,label,v,min,max,layer)=>`<label class="mu" style="display:flex;gap:8px;align-items:center">${label}<input type="range" data-k="${k}" data-l="${layer|0}" min="${min}" max="${max}" step="0.01" value="${v}" style="flex:1"></label>`;
function panel(){const l=m.layers[cur],p=ui.querySelector('aside');
 p.innerHTML=`<b>Edit Texture</b><select data-pre><option value="">Preset…</option>${Object.keys(PRE).map(n=>`<option>${n}</option>`).join('')}</select><button class="b" data-a="add">Add images</button>
 ${m.layers.map((q,i)=>`<button class="b ${i==cur?'on':''}" data-i="${i}">Layer ${i+1}</button>`).reverse().join('')}
 ${l?`<div class="seg"><button class="b" data-a="up">Up</button><button class="b" data-a="down">Down</button><button class="b" data-a="del">Delete</button><button class="b ${l.tile?'on':''}" data-a="tile">Tile</button></div><select data-blend>${BL.map(b=>`<option ${b==(l.blend||'source-over')?'selected':''}>${b}</option>`).join('')}</select>
 <select data-mask>${[['','No mask'],['left','Fade sideways'],['top','Fade downwards'],['radial','Round fade'],['image','Image mask…']].map(a=>`<option value="${a[0]}" ${(l.mk?.type||'')==a[0]?'selected':''}>${a[1]}</option>`).join('')}</select><button class="b ${l.mk?.invert?'on':''}" data-a="minv">Invert mask</button>
 ${[['o','Opacity',1,0,1],['s','Scale',1,.05,4],['r','Rotate',0,-180,180],['x','Across',0,-1,1],['y','Down',0,-1,1],['br','Brightness',1,0,2],['ct','Contrast',1,0,2],['sa','Saturation',1,0,2]].map(([k,n,d,a,b])=>slider(k,n,num(l[k],d),a,b,1)).join('')}`:''}
 <button class="b ${(m.keep??+(obj.t=='img'))?'on':''}" data-a="keep">Blend with original colours</button><div class="seg"><button class="b" data-a="undo">Undo</button><button class="b" data-a="redo">Redo</button></div>
 <b>Material</b>${[['amt','Intensity',1],['metal','Metallic',0],['rough','Roughness',.5],['relief','Relief',.5]].map(([k,n,d])=>slider(k,n,num(m[k],d),0,1)).join('')}
 <select data-map><option value="object">Moves with object</option><option value="canvas" ${m.map=='canvas'?'selected':''}>Fixed to canvas</option></select>
 <div class="seg"><button class="b on" data-a="ok">Apply</button><button class="b" data-a="cancel">Cancel</button><button class="b" data-a="none">Remove</button></div>`}
const close=()=>{ui.remove();ui=null};
function open(o){obj=o;m=o.mat?JSON.parse(JSON.stringify(o.mat)):o.t=='img'?{keep:1,metal:0,rough:.5,relief:0,amt:1,map:'object',layers:[]}:preset('gold');cur=m.layers.length-1;
 ui=document.createElement('div');ui.id='tex';ui.style.cssText='position:fixed;inset:0;z-index:9999;background:var(--ws);color:var(--tx);display:flex;flex-wrap:wrap;padding:calc(12px + env(safe-area-inset-top,0px)) 12px 12px;gap:12px;overflow:auto';
 ui.innerHTML='<div style="flex:1 1 320px;display:flex;align-items:center;justify-content:center;min-height:240px"><canvas style="max-width:100%;max-height:100%;touch-action:none;cursor:move"></canvas></div><aside style="flex:0 1 280px;display:flex;flex-direction:column;gap:8px;overflow:auto;max-height:100%"></aside>';
 document.body.appendChild(ui);
 overlayKeys(ui);
 ui.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,L=m.layers;
  if(b.dataset.i)cur=+b.dataset.i;
  else if(a=='add'){const f=document.createElement('input');f.type='file';f.accept='image/*';f.multiple=true;f.onchange=async()=>{for(const file of f.files)try{L.push({src:await shrink(file),blend:obj.t=='img'?'overlay':'source-over'});cur=L.length-1;await img(L[cur].src).decode()}catch(x){toast('Could not read that image')}rec();panel();preview()};return f.click()}
  else if(a=='up'||a=='down'){const j=cur+(a=='up'?1:-1);if(L[j]){[L[cur],L[j]]=[L[j],L[cur]];cur=j}}
  else if(a=='del'){L.splice(cur,1);cur=Math.max(0,cur-1)}
  else if(a=='tile')L[cur].tile=L[cur].tile?0:1;
  else if(a=='minv'){if(L[cur].mk)L[cur].mk.invert=L[cur].mk.invert?0:1}
  else if(a=='keep')m.keep=(m.keep??+(obj.t=='img'))?0:1;
  else if(a=='undo'||a=='redo'){const j=step+(a=='undo'?-1:1);if(past[j]){step=j;m=JSON.parse(past[j]);cur=Math.min(cur<0?0:cur,m.layers.length-1);panel();preview()}return}
  else if(a=='cancel')return close();
  else if(a=='ok'||a=='none'){if(a=='ok'&&L.length)obj.mat=m;else delete obj.mat;close();push();return all()}
  rec();panel();preview()};
 const past=[JSON.stringify(m)];let step=0;const rec=()=>{const j=JSON.stringify(m);if(j!=past[step]){past.length=++step;past.push(j)}};ui.onchange=()=>rec();
 ui.oninput=e=>{const t=e.target,d=t.dataset;if(d.k)(+d.l?m.layers[cur]:m)[d.k]=+t.value;else if('blend'in d)m.layers[cur].blend=t.value;else if('map'in d)m.map=t.value;else if('mask'in d){const l=m.layers[cur];if(t.value=='image'){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{try{l.mk={type:'image',src:await shrink(f.files[0])};await img(l.mk.src).decode()}catch(x){toast('Could not read that image')}panel();preview()};return f.click()}l.mk=t.value?{type:t.value}:undefined}else if('pre'in d&&t.value){m=preset(t.value);cur=0;panel()}else return;preview()};
 const cv=ui.querySelector('canvas');cv.onpointerdown=e=>{const l=m.layers[cur];if(!l)return;cv.setPointerCapture(e.pointerId);const x0=e.clientX,y0=e.clientY,lx=num(l.x,0),ly=num(l.y,0),r=cv.getBoundingClientRect();
  cv.onpointermove=v=>{l.x=lx+(v.clientX-x0)/r.width;l.y=ly+(v.clientY-y0)/r.height;preview()};cv.onpointerup=()=>{cv.onpointermove=null;rec();panel()}};
 panel();preview()}
window.editTexture=o=>{try{open(o)}catch(e){console.warn(e);ui&&close();toast('Texture editor could not open')}};
{const _rp=rp;rp=function(){_rp();const o=get();if(!o||!['text','img','rect','ellipse','poly'].includes(o.t))return;const b=document.createElement('button');b.className='b';b.id='edittex';b.textContent='Edit Texture';b.style.marginBottom='8px';b.onclick=()=>editTexture(o);$('#rp').prepend(b)}}
})();
