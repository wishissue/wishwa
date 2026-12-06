/* ===========================================================================
   3D solids: cube, sphere, cylinder, cone, pyramid, torus, prism, gem.
   Painted with plain WebGL into a canvas by the same renderLayer() pipeline as
   everything else, so the editor and the export always show the same pixels.
   Any image can wrap the solid as a texture; drag the round handle under a
   selected solid (or use the sliders) to rotate it.
   =========================================================================== */
(()=>{
'use strict';
const D2R=Math.PI/180;

/* ---------- geometry (position, normal, uv, indices), normalised to a unit bounding sphere ---------- */
function G(){return{p:[],n:[],u:[],i:[]}}
function vert(g,p,n,u){g.p.push(...p);g.n.push(...n);g.u.push(...u);return g.p.length/3-1}
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function norm(v){const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]}
/* flat polygon (convex, counter-clockwise seen from outside) */
function poly(g,pts,uvs){let n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));const ct=pts.reduce((a,p)=>[a[0]+p[0],a[1]+p[1],a[2]+p[2]],[0,0,0]);if(n[0]*ct[0]+n[1]*ct[1]+n[2]*ct[2]<0)n=[-n[0],-n[1],-n[2]];const ids=pts.map((p,k)=>vert(g,p,n,uvs[k]));for(let k=1;k<pts.length-1;k++)g.i.push(ids[0],ids[k],ids[k+1])}
function fit(g){let r=0;for(let k=0;k<g.p.length;k+=3)r=Math.max(r,Math.hypot(g.p[k],g.p[k+1],g.p[k+2]));g.p=g.p.map(v=>v/r);return g}
const KINDS={
 cube(){const g=G(),s=.62,f=(a,b,c,d)=>poly(g,[a,b,c,d],[[0,1],[1,1],[1,0],[0,0]]);
  const P=(x,y,z)=>[x*s,y*s,z*s];
  f(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1));f(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1));
  f(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1));f(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1));
  f(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1));f(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1));return fit(g)},
 sphere(){const g=G(),A=40,B=24;for(let y=0;y<=B;y++)for(let x=0;x<=A;x++){const v=y/B,u=x/A,t=u*Math.PI*2,ph=v*Math.PI,p=[Math.cos(t)*Math.sin(ph),Math.cos(ph),Math.sin(t)*Math.sin(ph)];vert(g,p,p,[u,v])}
  for(let y=0;y<B;y++)for(let x=0;x<A;x++){const a=y*(A+1)+x,b=a+A+1;g.i.push(a,a+1,b,a+1,b+1,b)}return g},
 cylinder(){const g=G(),N=48,h=.8;for(let k=0;k<=N;k++){const t=k/N*Math.PI*2,c=Math.cos(t),s=Math.sin(t);vert(g,[c,h,s],[c,0,s],[k/N,0]);vert(g,[c,-h,s],[c,0,s],[k/N,1])}
  for(let k=0;k<N;k++){const a=k*2;g.i.push(a,a+1,a+2,a+1,a+3,a+2)}
  [[1,h],[-1,-h]].forEach(([sg,y])=>{const c0=vert(g,[0,y,0],[0,sg,0],[.5,.5]),ids=[];for(let k=0;k<=N;k++){const t=k/N*Math.PI*2;ids.push(vert(g,[Math.cos(t),y,Math.sin(t)],[0,sg,0],[.5+.5*Math.cos(t),.5+.5*Math.sin(t)*sg]))}
   for(let k=0;k<N;k++)sg>0?g.i.push(c0,ids[k+1],ids[k]):g.i.push(c0,ids[k],ids[k+1])});return fit(g)},
 cone(){const g=G(),N=48,h=1,r=.9;for(let k=0;k<=N;k++){const t=k/N*Math.PI*2,c=Math.cos(t),s=Math.sin(t),n=norm([c*h,r,s*h]);vert(g,[0,h,0],n,[k/N,0]);vert(g,[c*r,-h*.6,s*r],n,[k/N,1])}
  for(let k=0;k<N;k++){const a=k*2;g.i.push(a,a+1,a+3)}
  const c0=vert(g,[0,-h*.6,0],[0,-1,0],[.5,.5]),ids=[];for(let k=0;k<=N;k++){const t=k/N*Math.PI*2;ids.push(vert(g,[Math.cos(t)*r,-h*.6,Math.sin(t)*r],[0,-1,0],[.5+.5*Math.cos(t),.5-.5*Math.sin(t)]))}
  for(let k=0;k<N;k++)g.i.push(c0,ids[k],ids[k+1]);return fit(g)},
 pyramid(){const g=G(),T=[0,1,0],B=[[-1,-.7,1],[1,-.7,1],[1,-.7,-1],[-1,-.7,-1]];
  for(let k=0;k<4;k++)poly(g,[B[k],B[(k+1)%4],T],[[0,1],[1,1],[.5,0]]);poly(g,[B[3],B[2],B[1],B[0]],[[0,0],[1,0],[1,1],[0,1]]);return fit(g)},
 torus(){const g=G(),A=56,B=26,R=1,r=.42;for(let y=0;y<=B;y++)for(let x=0;x<=A;x++){const u=x/A*Math.PI*2,v=y/B*Math.PI*2,cx=Math.cos(u),sx=Math.sin(u),p=[(R+r*Math.cos(v))*cx,r*Math.sin(v),(R+r*Math.cos(v))*sx],n=[Math.cos(v)*cx,Math.sin(v),Math.cos(v)*sx];vert(g,p,n,[x/A*2,y/B])}
  for(let y=0;y<B;y++)for(let x=0;x<A;x++){const a=y*(A+1)+x,b=a+A+1;g.i.push(a,b,a+1,a+1,b,b+1)}return fit(g)},
 prism(){const g=G(),h=.9,T=[0,1,2].map(k=>{const t=(-90+k*120)*D2R;return[Math.cos(t),Math.sin(t)]});
  for(let k=0;k<3;k++){const a=T[k],b=T[(k+1)%3];poly(g,[[a[0],-h,-a[1]],[b[0],-h,-b[1]],[b[0],h,-b[1]],[a[0],h,-a[1]]].reverse().map(p=>p),[[1,1],[0,1],[0,0],[1,0]].reverse())}
  poly(g,T.map(t=>[t[0],h,-t[1]]).reverse(),[[.5,0],[1,1],[0,1]]);poly(g,T.map(t=>[t[0],-h,-t[1]]),[[.5,0],[1,1],[0,1]]);return fit(g)},
 gem(){const g=G(),T=[0,1.1,0],Bm=[0,-1.1,0],E=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];
  for(let k=0;k<4;k++){const a=E[k],b=E[(k+1)%4];poly(g,[a,b,T],[[0,1],[1,1],[.5,0]]);poly(g,[b,a,Bm],[[0,0],[1,0],[.5,1]])}return fit(g)}
};
const NAMES={cube:'Cube',sphere:'Sphere',cylinder:'Cylinder',cone:'Cone',pyramid:'Pyramid',torus:'Torus',prism:'Prism',gem:'Gem'};
const MESH={};const mesh=k=>MESH[k]||(MESH[k]=(KINDS[k]||KINDS.cube)());

/* ---------- tiny matrix helpers (column-major) ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const persp=(fy,asp,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const scl=(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]);
const trans=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);

/* ---------- WebGL ---------- */
let GLC=null,gl=null,prog=null,loc={},bad=false;const BUF={},TEX=new Map();
const SOLID={ver:0,ok:false,kinds:Object.keys(KINDS),names:NAMES};
function init(){
 if(gl&&gl.isContextLost())gl=null;
 if(gl||bad)return !!gl;
 try{GLC=document.createElement('canvas');GLC.width=GLC.height=64;gl=GLC.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true})}catch(e){gl=null}
 if(!gl){bad=true;return false}
 GLC.addEventListener('webglcontextlost',e=>{e.preventDefault();if(gl){gl=null;prog=null;for(const k in BUF)delete BUF[k];TEX.clear();SOLID.ver++}});
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(o));bad=true}return o};
 const vs=sh(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 n;attribute vec2 u;uniform mat4 mvp;uniform mat4 rot;uniform vec3 nsc;varying vec3 vn;varying vec2 vu;void main(){vn=(rot*vec4(n*nsc,0.)).xyz;vu=u;gl_Position=mvp*vec4(p,1.);}`);
 const fs=sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 vn;varying vec2 vu;uniform sampler2D tex;uniform float hasTex;uniform vec3 col;uniform float shade;uniform float gloss;
  void main(){vec3 n=normalize(vn);vec3 L=normalize(vec3(-.45,.7,.75));float d=max(dot(n,L),0.);float lit=.34+.78*d;
   vec3 base=hasTex>.5?texture2D(tex,vu).rgb:col;vec3 c=base*mix(1.,lit,shade);
   vec3 H=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,H),0.),48.)*gloss;c+=vec3(sp);
   float rim=pow(1.-max(n.z,0.),3.)*.10*shade;c=mix(c,c*.78,rim*3.);
   gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
 if(bad){gl=null;return false}
 prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){bad=true;gl=null;return false}
 ['p','n','u'].forEach(a=>loc[a]=gl.getAttribLocation(prog,a));['mvp','rot','nsc','tex','hasTex','col','shade','gloss'].forEach(a=>loc[a]=gl.getUniformLocation(prog,a));
 SOLID.ok=true;return true}
function buffers(k){if(BUF[k])return BUF[k];const m=mesh(k),mk=(t,d,Arr)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
 return BUF[k]={p:mk(gl.ARRAY_BUFFER,new Float32Array(m.p)),n:mk(gl.ARRAY_BUFFER,new Float32Array(m.n)),u:mk(gl.ARRAY_BUFFER,new Float32Array(m.u)),i:mk(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.i)),count:m.i.length}}
const pot=v=>{let p=1;while(p<v)p<<=1;return p};
function texFor(src,cb){if(!src)return null;let t=TEX.get(src);if(t)return t.ok?t.tex:null;t={ok:0};TEX.set(src,t);
 const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(!init())return;const s=Math.min(1024,pot(Math.max(im.width,im.height))),c=document.createElement('canvas');c.width=c.height=s;c.getContext('2d').drawImage(im,0,0,s,s);
  const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  t.tex=tx;t.ok=1;SOLID.ver++;if(cb)cb()};im.onerror=()=>{t.bad=1;if(cb)cb()};im.src=src;t.im=im;return null}

/* free the GPU when 3D is not being used: drop buffers, textures and the context itself.
   Finished layers are cached as plain canvases, so nothing re-renders until the solid changes. */
let _idle=0;
function release(){clearTimeout(_idle);if(gl){try{const x=gl.getExtension('WEBGL_lose_context');for(const k in BUF)delete BUF[k];TEX.forEach(t=>{if(t.tex)gl.deleteTexture(t.tex)});if(x)x.loseContext()}catch(e){}}
 TEX.forEach((t,k)=>{if(t.ok)TEX.delete(k)});gl=null;prog=null;loc={};if(GLC){GLC.width=GLC.height=1}GLC=null}
function idleSoon(){clearTimeout(_idle);_idle=setTimeout(release,3000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
SOLID.release=release;SOLID.active=()=>!!gl;
const defaults=o=>({k:o.k3||'cube',rx:o.rx==null?24:o.rx,ry:o.ry==null?34:o.ry,sh:o.sh3==null?.8:o.sh3,gs:o.gs==null?.35:o.gs,sx:o.sx==null?1:o.sx,sy:o.sy==null?1:o.sy,sz:o.sz==null?1:o.sz});
function render(o,w,h){
 if(!init())return null;
 const d=defaults(o),b=buffers(d.k),K=Math.min(1,1280/Math.max(w,h,1)),W=Math.max(2,Math.round(w*K)),H=Math.max(2,Math.round(h*K));idleSoon();
 if(GLC.width!=W||GLC.height!=H){GLC.width=W;GLC.height=H}
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
 const camZ=4.4,asp=W/H,fyBase=2*Math.atan(1.02/(camZ-1)),fy=asp>=1?fyBase:2*Math.atan(Math.tan(fyBase/2)/asp);
 const rot=mul(rotX(d.rx*D2R),rotY(d.ry*D2R)),m=Math.max(d.sx,d.sy,d.sz),sx=d.sx/m,sy=d.sy/m,sz=d.sz/m,mvp=mul(persp(fy,asp,.5,20),mul(trans(0,0,-camZ),mul(rot,scl(sx,sy,sz))));
 gl.useProgram(prog);
 gl.bindBuffer(gl.ARRAY_BUFFER,b.p);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,b.n);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,b.u);gl.enableVertexAttribArray(loc.u);gl.vertexAttribPointer(loc.u,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
 const tx=texFor(o.tex,()=>{RF(render_)});
 const c=hx(o.fill||'#4c8df6');
 gl.uniformMatrix4fv(loc.mvp,false,mvp);gl.uniformMatrix4fv(loc.rot,false,rot);gl.uniform3f(loc.nsc,1/sx,1/sy,1/sz);gl.uniform3f(loc.col,c[0],c[1],c[2]);gl.uniform1f(loc.shade,d.sh);gl.uniform1f(loc.gloss,d.gs);
 if(tx){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(loc.tex,0);gl.uniform1f(loc.hasTex,1)}else gl.uniform1f(loc.hasTex,0);
 gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
 const out=document.createElement('canvas');out.width=W;out.height=H;if(!GLC.width||!GLC.height)return null;try{out.getContext('2d').drawImage(GLC,0,0)}catch(e){return null}return out}
const render_=()=>window.render&&window.render();
SOLID.render=render;
SOLID.ready=o=>new Promise(res=>{if(!init()||!o.tex)return res();const t=texFor(o.tex,()=>res());if(t)res()});
SOLID.thumb=(k)=>{if(!init())return'';const key='th'+k;if(SOLID[key])return SOLID[key];const o={k3:k,rx:24,ry:34,fill:'#7aa7ff',sh3:.85,gs:.4},c=render(o,96,96);return SOLID[key]=c?c.toDataURL('image/png'):''};
window.SOLID=SOLID;

/* ---------- adding / editing ---------- */
function addSolid(k){return add({t:'solid',k3:k,w:320,h:320,rx:24,ry:34,fill:'#4c8df6',sh3:.8,gs:.35,name:'3D '+NAMES[k]})}
window.addSolid=addSolid;

/* Elements tab: a 3D section under the shapes */
{const _lp=lp;lp=function(){_lp();if(tab!='elements'||!init())return;const p=$('#lp');
 p.insertAdjacentHTML('beforeend',`<h4 style="margin-top:14px">3D solids</h4><div class="shg s3">${SOLID.kinds.map(k=>`<button class="shb" data-s3="${k}" title="${NAMES[k]}" aria-label="${NAMES[k]}"><img alt="" src="${SOLID.thumb(k)}"><small>${NAMES[k]}</small></button>`).join('')}</div><p class="mu" style="font-size:11px">Wrap any image around a solid and turn it with the round handle.</p>`);
 p.querySelectorAll('[data-s3]').forEach(b=>b.onclick=()=>addSolid(b.dataset.s3))}}

/* right panel */
{const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp');if(!o||o.t!='solid')return;
 const st=[...p.querySelectorAll('h4')].find(h=>/State/.test(h.textContent));if(!st)return;const d=defaults(o);
 const R=(l,a,min,max,stp,v)=>`<label class="r">${l}<input type="range" min="${min}" max="${max}" step="${stp}" value="${v}" ${a}><span>${Math.round(v*100)/100}</span></label>`;
 const ups=(typeof UP!='undefined'?UP:[]).slice(0,6);
 st.insertAdjacentHTML('beforebegin',`<h4>${ic('box')} 3D solid</h4><div class="shg s3">${SOLID.kinds.map(k=>`<button class="shb ${d.k==k?'on':''}" data-k3="${k}" title="${NAMES[k]}"><img alt="" src="${SOLID.thumb(k)}"></button>`).join('')}</div>`+
  R('Pitch','data-s="rx"',-180,180,1,d.rx)+R('Yaw','data-s="ry"',-180,180,1,d.ry)+R('Roll','data-s="r"',-180,180,1,o.r||0)+R('Width','data-s="sx"',.2,1,.01,d.sx)+R('Height','data-s="sy"',.2,1,.01,d.sy)+R('Depth','data-s="sz"',.2,1,.01,d.sz)+R('Shading','data-s="sh3"',0,1,.01,d.sh)+R('Gloss','data-s="gs"',0,1,.01,d.gs)+
  `<h4>${ic('image')} Texture</h4><div class="seg"><button class="b" data-tx="pick">${ic('image-plus')}Choose image</button><button class="b" data-tx="clr" ${o.tex?'':'disabled'}>${ic('x')}Remove</button></div>`+
  (ups.length?`<div class="g2" style="margin-top:6px">${ups.map((u,i)=>`<div class="card" data-txu="${i}"><img class="ti" src="${u}"></div>`).join('')}</div>`:'')+
  `<button class="b" data-vr style="width:100%;margin-top:8px;justify-content:center">${ic('rotate-ccw')}Reset view</button><p class="mu" style="font-size:11px">Without a texture the solid uses its Fill colour.</p>`);
 ICN();
 p.querySelectorAll('[data-k3]').forEach(b=>b.onclick=()=>{o.k3=b.dataset.k3;o.name='3D '+NAMES[o.k3];push();all()});
 p.querySelectorAll('[data-s]').forEach(i=>{const k=i.dataset.s;i.oninput=()=>{o[k]=+i.value;i.nextElementSibling.textContent=i.value;if(k=='r'){RF(render_)}else live(o)};i.onchange=()=>push()});
 const setTex=u=>{o.tex=u;push();all()};
 p.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>{if(b.dataset.tx=='clr')return setTex('');const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{const file=f.files[0];if(!file)return;try{setTex(await shrinkTex(file))}catch(e){toast('Could not read that image')}};f.click()});
 p.querySelectorAll('[data-txu]').forEach(c=>c.onclick=()=>setTex(UP[+c.dataset.txu]));
 const vr=p.querySelector('[data-vr]');if(vr)vr.onclick=()=>{o.rx=24;o.ry=34;o.r=0;o.sx=o.sy=o.sz=1;push();all()}}}
async function shrinkTex(file){const u=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
 const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u}),k=Math.min(1,1024/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.9)}

/* live repaint: redraw just this solid's canvas, no full editor rebuild */
let _lq=0;
function live(o){cancelAnimationFrame(_lq);_lq=requestAnimationFrame(()=>{
 const e=$(`.o[data-id="${o.id}"]`),c=e&&e.querySelector('canvas.fxl');
 if(!c||typeof renderLayer!='function'){RF(render_);return}
 const L=renderLayer(o);if(!L||L.cv.width!=c.width||L.cv.height!=c.height){RF(render_);return}
 const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(L.cv,0,0)})}
SOLID.live=live;

/* the round rotate handle under a selected solid */
let orb=null;
function orbSync(){const o=get();if(!orb){orb=document.createElement('div');orb.id='orb';orb.title='Drag to rotate in 3D (double-click to reset)';orb.innerHTML=ic('rotate-cw')+'<i></i>';$('#sz').appendChild(orb);
  orb.addEventListener('pointerdown',ev=>{const q=get();if(!q||q.t!='solid'||q.lock)return;ev.preventDefault();ev.stopPropagation();const x0=ev.clientX,y0=ev.clientY,d=defaults(q),ry0=d.ry,rx0=d.rx;let mv=0;
   const m=e=>{mv=1;q.ry=Math.round(ry0+(e.clientX-x0)*.7);q.rx=Math.round(rx0+(e.clientY-y0)*.7);live(q);const s=document.querySelector('#rp [data-s=ry]');if(s){s.value=((q.ry+540)%360)-180;s.nextElementSibling.textContent=s.value}},u=()=>{removeEventListener('pointermove',m);removeEventListener('pointerup',u);if(mv){push();rp()}};
   addEventListener('pointermove',m);addEventListener('pointerup',u)});
  orb.addEventListener('dblclick',()=>{const q=get();if(q&&q.t=='solid'){q.rx=24;q.ry=34;push();all()}})}
 if(!o||o.t!='solid'||o.hide||o.lock||(typeof ms!='undefined'&&ms.length>1)){orb.style.display='none';return}
 const h=o.h,a=(o.r||0)*Math.PI/180,off=o.w/2*zoom+34,cx=(o.x+o.w/2)*zoom,cy=(o.y+h/2)*zoom;
 orb.style.display='grid';orb.style.left=(cx+Math.cos(a)*off)+'px';orb.style.top=(cy+Math.sin(a)*off)+'px'}
{const _b=box;box=function(){_b();orbSync()}}
})();
