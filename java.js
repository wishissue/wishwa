const ic=n=>`<svg class="ms ms-${n}" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="${(window.ICONS||{})[n]||''}"/></svg>`;
window.ICN=function(){document.querySelectorAll('i[data-icon]').forEach(e=>e.outerHTML=ic(e.dataset.icon))};

let W=1280,H=720;const $=s=>document.querySelector(s);let S={o:[],bg:{c:'#0a0a0a',c2:'#0b2a5b',g:1,a:135}},sel=null,zoom=1,snap=true,hist=[],fut=[],tab='templates',uid=1,asset={cat:'All',q:'',items:[],pg:0,tk:0},tool={},cropId=null;
const FONTS=['Inter','Bebas Neue','Anton','Pacifico','Montserrat','Oswald','Bangers','Permanent Marker','Orbitron','Playfair Display','Lobster','Righteous','Georgia','Courier New'];
const MYF={g:[],c:[]};
function fontOpts(cur){const mine=new Set([...MYF.g,...MYF.c].map(x=>x.n)),op=f=>`<option ${f==cur?'selected':''}>${esc(f)}</option>`,my=FONTS.filter(f=>mine.has(f));return(cur&&!FONTS.includes(cur)?op(cur):'')+FONTS.filter(f=>!mine.has(f)).map(op).join('')+(my.length?`<optgroup label="My fonts">${my.map(op).join('')}</optgroup>`:'')}
function fontSec(){const rows=[...MYF.g.map(x=>[x.n,'Google']),...MYF.c.map(x=>[x.n,'Uploaded'])];return `<h4 style="margin-top:16px">${ic('type')} Fonts</h4><button class="b" data-fontlib style="width:100%;justify-content:center;margin-bottom:6px">${ic('search')}Search fonts</button><button class="b" data-fontup style="width:100%;justify-content:center;margin-bottom:8px">${ic('upload')}Upload font file</button>${rows.length?rows.map(([n,k])=>`<div class="fch" data-usefont="${esc(n)}" style="font-family:'${esc(n)}';font-size:15px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n)}</span><small class="mu" style="font-family:Inter,system-ui;font-size:10px">${k}</small><b class="rm" data-delfont="${esc(n)}">×</b></div>`).join(''):''}`}
/* ---- storage: templates + autosave live in IndexedDB (far larger than localStorage) ---- */
const STORE=(()=>{let p;
const open=()=>p||(p=new Promise((ok,no)=>{const r=indexedDB.open('ws_store',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error);setTimeout(()=>no('timeout'),15000)}).catch(e=>{p=null;throw e}));
const run=async(mode,fn)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',mode);let out;t.oncomplete=()=>ok(out);t.onerror=t.onabort=()=>no(t.error);fn(t.objectStore('kv'),v=>out=v)})};
return{get:k=>run('readonly',(s,res)=>{const r=s.get(k);r.onsuccess=()=>res(r.result)}),
put:(k,v)=>run('readwrite',s=>{s.put(v,k)}),
edit:(k,fn)=>run('readwrite',(s,res)=>{const r=s.get(k);r.onsuccess=()=>{const v=fn(r.result);s.put(v,k);res(v)}})}})();
let TPLS=[],IDB=true,READY=false,storeDone;
const STOREP=new Promise(r=>storeDone=r);
const lsJ=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const tplGet=()=>TPLS;
async function tplEdit(fn){if(IDB)TPLS=await STORE.edit('tpl',v=>fn(v||[]));else{const l=fn(lsJ('ws_tpl')||[]);localStorage.setItem('ws_tpl',JSON.stringify(l));TPLS=l}}
const tplKey=t=>t.n+JSON.stringify(t.s);
const tplDel=t=>tplEdit(l=>{const i=l.findIndex(x=>tplKey(x)==tplKey(t));if(i>=0)l.splice(i,1);return l});
const tplAdd=list=>tplEdit(l=>{const have=new Set(l.map(tplKey));list.forEach(t=>{if(t&&t.s&&t.s.o&&t.s.bg&&!have.has(tplKey(t))){have.add(tplKey(t));l.push(t)}});return l});
const TABS=[['templates','layout-template','Templates'],['elements','shapes','Shapes'],['assets','search','Photos','Photos, icons, logos & emoji'],['text','type','Text'],['uploads','upload','Uploads','Images you uploaded'],['background','image','Background'],['effects','sparkles','Effects'],['brand','palette','Brand'],['layers','layers','Layers']];
const sv=()=>JSON.stringify(S);
function push(){hist.push(hsv());if(hist.length>80)hist.shift();fut=[];sched()}
function undo(){if(hist.length>1){fut.push(hist.pop());S=hpar(hist[hist.length-1]);applyHS();sel=null;ms=[];cropId=null;all()}}
function redo(){if(fut.length){const s=fut.pop();hist.push(s);S=hpar(s);applyHS();sel=null;ms=[];cropId=null;all()}}
const get=()=>S.o.find(o=>o.id===sel);
function add(o){const auto=o.x===undefined&&o.y===undefined;o=Object.assign({id:uid++,x:440,y:230,w:400,h:260,r:0,o:1,rad:0,fill:'#1a73e8',c2:'#4c8df6',g:0,stops:null,stroke:'#ffffff',sw:0,fx:'',f:{},fl:1,fv:1,cz:1,cx:0,cy:0,fit:'cover',name:o.t},o);if(auto)place(o);S.o.push(o);sel=o.id;push();all();return o}
function grad(o){const st=o.stops||[[0,o.fill],[1,o.c2]];return `linear-gradient(${o.a||135}deg,${st.map(s=>s[1]+' '+s[0]*100+'%').join(',')})`}
function filt(f){f=f||{};return `brightness(${f.b??1}) contrast(${f.c??1}) saturate(${f.s??1}) hue-rotate(${f.h??0}deg) blur(${f.bl??0}px) grayscale(${f.gr??0}) sepia(${f.se??0}) invert(${f.inv??0})`}
function render(){const cv=$('#cv');cv.classList.toggle('tr',!!S.bg.t);cv.style.background=S.bg.t?'':S.bg.g?`linear-gradient(${S.bg.a}deg,${S.bg.c},${S.bg.c2})`:S.bg.c;cv.innerHTML='';
S.o.forEach(o=>{if(o.hide)return;const e=document.createElement('div');e.className='o';e.dataset.id=o.id;if(o.t=='light')return cv.appendChild(lightDom(e,o));
Object.assign(e.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px',opacity:o.o,transform:`rotate(${o.r}deg) scale(${o.t=='img'?1:(o.fl||1)},${o.t=='img'?1:(o.fv||1)})`,filter:(filt(o.f)+' '+fxf(o)).trim(),borderRadius:o.rad+'px',cursor:o.lock?'default':'move'});
const bg=o.fx=='metal'?MET:o.g?grad(o):o.fill;
if(o.t=='text'){Object.assign(e.style,{font:`${o.fw} ${o.fs}px/${o.lh} '${o.font}'`,letterSpacing:o.ls+'px',textAlign:o.al,color:o.fill,display:'flex',alignItems:'center',justifyContent:o.al=='left'?'flex-start':o.al=='right'?'flex-end':'center',whiteSpace:'pre-wrap'});
e.style.fontFamily=`'${o.font}'`;if(o.g||o.fx=='metal'){e.style.background=bg;e.style.webkitBackgroundClip='text';e.style.color='transparent'}
if(o.sw)e.style.webkitTextStroke=o.sw+'px '+o.stroke;e.style.textShadow=tshadow(o);if(o.fx=='glass'){e.style.color='rgba(255,255,255,.28)';e.style.webkitTextStroke='1.5px rgba(255,255,255,.75)';e.style.textShadow='0 8px 24px rgba(0,0,0,.4)'}e.textContent=o.txt;}
else if(o.t=='img'){if(!o.iw){const t=new Image();t.onload=()=>{o.iw=t.width||1;o.ih=t.height||1;render()};t.src=o.src;e.style.background='rgba(255,255,255,.05)'}else{e.style.overflow='hidden';const i=document.createElement('img'),g=igeo(o);i.src=o.src;i.draggable=false;i.style.cssText=`position:absolute;left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px;max-width:none;transform:scale(${o.fl||1},${o.fv||1})`;e.appendChild(i)}e.style.filter+=' '+imgfx(o);if(o.sw){const bd=document.createElement('div');bd.style.cssText=`position:absolute;inset:0;z-index:1;pointer-events:none;box-sizing:border-box;border-radius:inherit;border:${o.sw}px solid ${o.stroke}`;e.appendChild(bd)}}
else{e.style.background=(o.t=='glass'||o.fx=='glass')?'linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.05))':bg;if(o.t=='glass'||o.fx=='glass'){e.style.backdropFilter='blur(14px)';e.style.border='1px solid rgba(255,255,255,.4)'}
if(o.t=='ellipse')e.style.borderRadius='50%';if(o.t=='line'){e.style.height=(o.sw||6)+'px'}else if(o.sw&&o.t!='poly')e.style.border=o.sw+'px solid '+o.stroke;if(o.t=='poly')polyDom(e,o);else e.style.boxShadow=shadow(o);}
if(o.fx=='scan'){const t=Math.max(2,Math.round(3*fi(o)));e.style.webkitMaskImage=e.style.maskImage=`repeating-linear-gradient(0deg,#000 0 ${t}px,transparent ${t}px ${2*t}px)`}if(o.fx=='grain'){e.style.webkitMaskImage=e.style.maskImage=GRAIN;e.style.webkitMaskSize=e.style.maskSize='200px'}e.onpointerdown=ev=>{ev.preventDefault();const a=document.activeElement;if(a&&a!==document.body)a.blur();down(ev,o)};e.oncontextmenu=ev=>ctx(ev,o);cv.appendChild(e)});
updDefs();box()}
function setZ(z){zoom=Math.max(.15,Math.min(3,z));$('#cv').style.transform=`scale(${zoom})`;$('#sz').style.cssText=`width:${W*zoom}px;height:${H*zoom}px`;$('#zl').textContent=Math.round(zoom*100)+'%';box()}
function fit(){const r=$('#ws').getBoundingClientRect();setZ(Math.min((r.width-128)/W,(r.height-160)/H))}
function pt(ev){const r=$('#cv').getBoundingClientRect();return[(ev.clientX-r.left)/zoom,(ev.clientY-r.top)/zoom]}
function drag(ev,fn,done){const mv=e=>fn(e),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);done&&done()};addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)}
$('#cv').onpointerdown=e=>{if(e.target.id=='cv')startMq(e)};
addEventListener('click',()=>$('#cm').style.display='none');
/* inputs */
function sl(k,l,min,max,st,tgt,sc=1){const o=get(),t=tgt(o);return `<label class="r">${l}<input type="range" min="${min}" max="${max}" step="${st}" value="${(t[k]??(k=='b'||k=='c'||k=='s'?1:0))}" data-k="${k}" data-sc="${sc}"><span>${(t[k]??(k=='b'||k=='c'||k=='s'?1:0))}</span></label>`}
function bindSl(root,tgt){root.querySelectorAll('input[type=range][data-k]').forEach(i=>{i.oninput=()=>{const o=get();tgt(o)[i.dataset.k]=+i.value;i.nextElementSibling.textContent=i.value;render()};i.onchange=()=>push()})}
function seg(arr,cur,a){return `<div class="seg">${arr.map(v=>`<button class="b ${v[0]==cur?'on':''}" data-${a}="${v[0]}">${v[1]||v[0]}</button>`).join('')}</div>`}
const IMGP={Original:{},Vivid:{s:1.5,c:1.15},Dark:{b:.6,c:1.2},Cold:{h:190,s:1.1},Warm:{se:.4,s:1.3,b:1.05},Noir:{gr:1,c:1.5,b:.8},'B&W':{gr:1},Cyber:{h:270,s:1.8,c:1.2},Horror:{b:.55,c:1.5,s:.5,se:.5},Dream:{b:1.1,s:1.3,bl:1.5,h:-20}};
function rp(){const o=get(),p=$('#rp');
if(!o){p.innerHTML=`<h4>${ic('settings')} Document</h4><label class="r">Size<b>${W}×${H}</b><span></span></label><label class="r">Layers<b>${S.o.length}</b><span></span></label><h4 style="margin-top:14px">Quick actions</h4><div class="g2"><button class="b" data-q="fit">${ic('maximize')}Fit</button><button class="b" data-q="snap">${ic('magnet')}Snap</button><button class="b" data-q="clear">${ic('eraser')}Clear</button><button class="b" data-q="up">${ic('upload')}Upload</button><button class="b" data-q="new">${ic('file-plus')}New design</button><button class="b" data-q="store">${ic('storage')}Storage</button></div><details class="sc"><summary>Keyboard shortcuts</summary><p class="mu">Ctrl/Cmd+K command palette · Enter or double-click edit text · Ctrl+Z/Y undo/redo · Ctrl+D duplicate · Ctrl+C/X/V copy, cut, paste (also images) · Ctrl+S save · Ctrl+A select all · drag on empty canvas to box-select · Shift-click multi-select · Alt-click select the layer below · Del delete · arrows nudge · Ctrl+scroll zoom · Esc deselect · right-click for menu.</p></details>`;
p.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;if(q=='fit')fit();if(q=='snap')$('#sn').click();if(q=='clear')clearAll();if(q=='new')newDesign();if(q=='up')$('#fi').click();if(q=='store')openStore()});ICN();return}
let h=`<h4>${ic('sliders-horizontal')} ${o.t}</h4>`;
let P=`<div class="g2"><label class="r" style="grid-template-columns:14px 1fr">X<input type="text" data-p="x" value="${o.x}"></label><label class="r" style="grid-template-columns:14px 1fr">Y<input type="text" data-p="y" value="${o.y}"></label><label class="r" style="grid-template-columns:14px 1fr">W<input type="text" data-p="w" value="${o.w}"></label><label class="r" style="grid-template-columns:14px 1fr">H<input type="text" data-p="h" value="${o.h}"></label></div>`;
P+=`<label class="r">${ic('rotate-cw')}Rotate<input type="range" min="-180" max="180" value="${o.r}" data-p="r"><span>${o.r}</span></label><label class="r">${ic('blend')}Opacity<input type="range" min="0" max="1" step=".01" value="${o.o}" data-p="o"><span>${o.o}</span></label>`;
if(o.t!='text'&&o.t!='line')P+=`<label class="r">${ic('square')}Radius<input type="range" min="0" max="400" value="${o.rad}" data-p="rad"><span>${o.rad}</span></label>`;
if(o.t=='text'){h+=`<h4>${ic('type')} Type</h4><textarea data-p="txt" rows="3" style="margin-bottom:8px">${esc(o.txt)}</textarea><select data-p="font">${fontOpts(o.font)}</select><div style="display:flex;gap:6px;margin-top:6px"><button class="b" data-fontlib style="flex:1;justify-content:center">${ic('search')}Search fonts</button><button class="b" data-fontup title="Upload font file">${ic('upload')}</button></div>`+seg([['left',ic('align-left')],['center',ic('align-center')],['right',ic('align-right')]],o.al,'al')+`<label class="r">Size<input type="range" min="8" max="400" value="${o.fs}" data-p="fs"><span>${o.fs}</span></label><label class="r">Weight<input type="range" min="300" max="900" step="100" value="${o.fw}" data-p="fw"><span>${o.fw}</span></label><label class="r">Spacing<input type="range" min="-5" max="40" value="${o.ls}" data-p="ls"><span>${o.ls}</span></label><label class="r">Line<input type="range" min=".7" max="2" step=".05" value="${o.lh}" data-p="lh"><span>${o.lh}</span></label>`;h+=`<details class="pos"><summary>Position, size &amp; opacity</summary>${P}</details>`}else h+=P;
h+=o.t=='img'?`<h4 style="margin-top:10px">${ic('square')} Border</h4><div style="display:flex;gap:6px;align-items:center"><input type="color" data-p="stroke" value="${o.stroke}" data-t="Border color"><span style="color:var(--mu)">border color</span></div>`:`<h4 style="margin-top:10px">${ic('palette')} Fill</h4><div style="display:flex;gap:6px;align-items:center"><input type="color" data-p="fill" value="${o.fill}"><button class="b ${o.g?'on':''}" data-gt>${ic('blend')}Gradient</button><input type="color" data-p="stroke" value="${o.stroke}" data-t="Stroke color"><span style="color:var(--mu)">stroke</span></div>`;
if(o.g){const st=o.stops||[[0,o.fill],[1,o.c2]];h+=`<div id="ge" style="background:linear-gradient(90deg,${st.map(s=>s[1]+' '+s[0]*100+'%').join(',')})">${st.map((s,i)=>`<div class="stop" data-i="${i}" style="left:${s[0]*100}%;background:${s[1]}"></div>`).join('')}</div><div style="display:flex;gap:5px"><input type="color" data-sc value="${st[st.length-1][1]}"><button class="b" data-as>${ic('plus')}Stop</button></div><label class="r">Angle<input type="range" min="0" max="360" value="${o.a||135}" data-p="a"><span>${o.a||135}</span></label>`}
h+=`<label class="r">Border<input type="range" min="0" max="30" value="${o.sw}" data-p="sw"><span>${o.sw}</span></label>`;
if(o.t=='img'){const pr=Object.keys(IMGP).find(k=>JSON.stringify(IMGP[k])==JSON.stringify(o.f||{}))||'',rs=(k,l,a,b,st,d)=>`<label class="r">${l}<input type="range" min="${a}" max="${b}" step="${st}" value="${o[k]??d}" data-p="${k}"><span>${o[k]??d}</span></label>`;h+=`<button class="b" data-im="replace" style="width:100%;justify-content:center;margin-bottom:8px">${ic('image-up')}Replace image</button><h4>${ic('crop')} Crop & Position</h4><div class="seg"><button class="b ${cropId==o.id?'on':''}" data-im="crop">${ic('crop')}Crop</button><button class="b ${o.fit!='contain'?'on':''}" data-im="fill">${ic('maximize')}Fill</button><button class="b ${o.fit=='contain'?'on':''}" data-im="fit">${ic('minimize')}Fit</button><button class="b" data-im="reset">${ic('rotate-ccw')}Reset</button></div>`+rs('cz','Zoom',.5,4,.01,1)+rs('cx','Pos X',-1,1,.01,0)+rs('cy','Pos Y',-1,1,.01,0)+`<div class="seg"><button class="b" data-im="fh">${ic('flip-horizontal-2')}Flip H</button><button class="b" data-im="fv">${ic('flip-vertical-2')}Flip V</button><button class="b" data-im="r90">${ic('rotate-cw')}90°</button></div><h4>${ic('wand-sparkles')} Filters</h4>`+seg(Object.keys(IMGP).map(k=>[k]),pr,'ip')+['b|Brightness|0|2|.05','c|Contrast|0|2|.05','s|Saturate|0|3|.05','h|Hue|-180|180|1','bl|Blur|0|20|.5','gr|Gray|0|1|.05','se|Sepia|0|1|.05','inv|Invert|0|1|.05'].map(s=>{const[k,l,a,b,c]=s.split('|');return sl(k,l,a,b,c,o=>o.f)}).join('')+`<button class="b" data-bsave style="margin-top:6px">${ic('bookmark-plus')}Save to Brand</button>`+(o.credit?`<p class="mu" style="font-size:10px;margin:8px 0 0">${ic('info')} <a href="${esc(o.link||'#')}" target="_blank" rel="noopener noreferrer">${esc(o.credit)}</a></p>`:'')}
h+=`<h4 style="margin-top:10px">${ic('lock')} State</h4><div class="g2"><button class="b" id="r1">${ic('lock')}${o.lock?'Unlock':'Lock'}</button><button class="b" id="r2">${ic('eye-off')}Hide</button></div>`;
p.innerHTML=h;ICN();
p.querySelectorAll('[data-p]').forEach(i=>{const k=i.dataset.p,ev=i.type=='range'||i.type=='color'?'input':'change';i.addEventListener(ev,()=>{let v=i.value;if(!['txt','font','fill','stroke'].includes(k)){v=+v;if(isNaN(v))return}if(i.type=='range'&&i.nextElementSibling)i.nextElementSibling.textContent=v;o[k]=v;if(o.t=='text'&&['fs','lh','ls','font','txt'].includes(k))fitText(o,true);if(k=='fill'&&o.stops)o.stops[0][1]=v;render()});i.addEventListener('change',()=>{push();if(i.type=='text')rp()});if(i.tagName=='TEXTAREA')i.addEventListener('input',()=>{o.txt=i.value;render()})});
p.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{o.al=b.dataset.al;push();all()});
const gt=p.querySelector('[data-gt]');if(gt)gt.onclick=()=>{o.g=o.g?0:1;push();all()};
p.querySelectorAll('[data-ip]').forEach(b=>b.onclick=()=>{o.f={...IMGP[b.dataset.ip]};push();all()});
p.querySelectorAll('[data-im]').forEach(b=>b.onclick=()=>{const a=b.dataset.im;if(a=='crop')return setCrop(o);if(a=='replace')return replaceImg(o);if(a=='fill'){o.fit='cover';o.cx=o.cy=0;o.cz=1}else if(a=='fit'){o.fit='contain';o.cx=o.cy=0;o.cz=1}else if(a=='reset'){o.fit='cover';o.cx=o.cy=0;o.cz=1;if(o.iw)o.h=Math.round(o.w*o.ih/o.iw)}else if(a=='fh')o.fl=(o.fl||1)*-1;else if(a=='fv')o.fv=(o.fv||1)*-1;else if(a=='r90')rot90(o);push();all()});const bsv=p.querySelector('[data-bsave]');if(bsv)bsv.onclick=()=>brandLogo(o.src);
bindSl(p,o=>o.f);
p.querySelector('#r1').onclick=()=>{o.lock=!o.lock;push();all()};p.querySelector('#r2').onclick=()=>{o.hide=true;sel=null;push();all()};
const sc=p.querySelector('input[type=color][data-sc]');if(sc)sc.oninput=()=>{o.stops=o.stops||[[0,o.fill],[1,o.c2]];o.stops[o.stops.length-1][1]=sc.value;o.c2=sc.value;render()},sc&&(sc.onchange=()=>{push();rp()});
const as=p.querySelector('[data-as]');if(as)as.onclick=()=>{o.stops=o.stops||[[0,o.fill],[1,o.c2]];o.stops.splice(o.stops.length-1,0,[.5,'#ffffff']);o.stops.sort((a,b)=>a[0]-b[0]);push();all()};
p.querySelectorAll('.stop').forEach(s=>s.onpointerdown=ev=>{ev.stopPropagation();ev.preventDefault();const ge=$('#ge'),i=+s.dataset.i;o.stops=o.stops||[[0,o.fill],[1,o.c2]];drag(ev,e=>{const r=ge.getBoundingClientRect();o.stops[i][0]=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));s.style.left=o.stops[i][0]*100+'%';render()},()=>{o.stops.sort((a,b)=>a[0]-b[0]);push();rp()})})}
/* left panel */
const PG=(pts)=>'polygon('+pts.map(p=>(+p[0].toFixed(2))+'% '+(+p[1].toFixed(2))+'%').join(',')+')';
const ngon=(n,rot=-90)=>Array.from({length:n},(_,k)=>{const a=(rot+k*360/n)*Math.PI/180;return[50+50*Math.cos(a),50+50*Math.sin(a)]});
const starPts=(n,inner,rot=-90)=>Array.from({length:n*2},(_,k)=>{const a=(rot+k*180/n)*Math.PI/180,r=k%2?inner:50;return[50+r*Math.cos(a),50+r*Math.sin(a)]});
const heartPts=(()=>{const P=Array.from({length:72},(_,k)=>{const t=k/72*Math.PI*2;return[16*Math.pow(Math.sin(t),3),-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))]});return fitPts(P)})();
function fitPts(P){const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);return P.map(p=>[(p[0]-x0)/(x1-x0)*100,(p[1]-y0)/(y1-y0)*100])}
const moonPts=(()=>{const P=[],n=36;for(let k=0;k<=n;k++){const a=(-90+180*k/n)*Math.PI/180;P.push([Math.cos(a),Math.sin(a)])}for(let k=n;k>=0;k--){const a=(-90+180*k/n)*Math.PI/180;P.push([.45*Math.cos(a)*1,Math.sin(a)])}return fitPts(P)})();
const dropPts=(()=>{const P=[];for(let k=0;k<=60;k++){const t=k/60*Math.PI*2;P.push([Math.sin(t)*(1-Math.cos(t))*.5,-Math.cos(t)*.9])}return fitPts(P)})();
const SH={rect:{t:'rect'},rounded:{t:'rect',rad:50},pill:{t:'rect',rad:999,h:160},circle:{t:'ellipse',w:300,h:300},ellipse:{t:'ellipse',w:420,h:260},glass:{t:'rect',gl:1,rad:30,fill:'#ffffff'},line:{t:'line',w:500,h:6,sw:8},
 triangle:{t:'poly',cp:'polygon(50% 0,100% 100%,0 100%)'},rtriangle:{t:'poly',cp:'polygon(0 0,100% 100%,0 100%)'},diamond:{t:'poly',cp:PG(ngon(4)),w:300,h:360},pentagon:{t:'poly',cp:PG(ngon(5)),w:320,h:310},hex:{t:'poly',cp:'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)'},octagon:{t:'poly',cp:PG(ngon(8,-67.5)),w:320,h:320},
 star:{t:'poly',cp:'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'},star6:{t:'poly',cp:PG(starPts(6,28)),w:320,h:320},sparkle:{t:'poly',cp:PG(starPts(4,16)),w:300,h:300},burst:{t:'poly',cp:PG(starPts(14,40)),w:340,h:340},
 arrow:{t:'poly',cp:'polygon(0 30%,60% 30%,60% 0,100% 50%,60% 100%,60% 70%,0 70%)'},chevron:{t:'poly',cp:'polygon(0 0,70% 0,100% 50%,70% 100%,0 100%,30% 50%)',w:380,h:240},cross:{t:'poly',cp:'polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)',w:300,h:300},
 parallelogram:{t:'poly',cp:'polygon(25% 0,100% 0,75% 100%,0 100%)',w:420,h:220},trapezoid:{t:'poly',cp:'polygon(20% 0,80% 0,100% 100%,0 100%)',w:420,h:240},
 speech:{t:'poly',cp:'polygon(8% 0,92% 0,100% 8%,100% 62%,92% 70%,40% 70%,22% 100%,24% 70%,8% 70%,0 62%,0 8%)',w:420,h:300},heart:{t:'poly',cp:PG(heartPts),w:340,h:320,fill:'#ef476f'},crescent:{t:'poly',cp:PG(moonPts),w:260,h:320},drop:{t:'poly',cp:PG(dropPts),w:260,h:340}};
const SHORDER=Object.keys(SH);
/* ---- built-in guides: each one is made only from the editor's own features ---- */
const G={bg:'#111318',card:'#1d2024',paper:'#e1e2ec',ink:'#284777',tx:'#e2e2e9',mu:'#a9abb4',pri:'#a8c8ff',blue:'#1a73e8',sky:'#4c8df6',deep:'#0b2a5b'};
const PHI=(a,b,k=0)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='400' height='400' fill='url(#g)'/>${k?`<circle cx='200' cy='150' r='64' fill='#fff' opacity='.92'/><path d='M80 400c0-92 54-150 120-150s120 58 120 150z' fill='#fff' opacity='.92'/>`:`<circle cx='286' cy='108' r='44' fill='#fff' opacity='.9'/><path d='M0 330L130 190l90 90 60-56 120 106v70H0z' fill='#fff' opacity='.35'/>`}</svg>`);
const T_=(txt,x,y,w,h,fs,o={})=>({t:'text',txt,x,y,w,h,fs,fw:700,font:'Inter',fill:G.tx,al:'left',name:txt.slice(0,22),...o});
const R_=(t,x,y,w,h,o={})=>({t,x,y,w,h,...o});
const I_=(x,y,w,h,a,b,k,o={})=>({t:'img',src:PHI(a,b,k),iw:400,ih:400,x,y,w,h,name:'Photo',...o});
const CARD=(x,y,w,h,fill=G.card,name='Card')=>R_('rect',x,y,w,h,{fill,rad:28,name});
const LABEL=(txt,x,y,w,fill=G.mu)=>T_(txt,x,y,w,30,19,{fw:600,al:'center',fill,name:txt+' label'});
const HEAD=(title,hint)=>[R_('rect',64,62,10,58,{fill:G.pri,rad:5,name:'Accent'}),T_(title,96,56,900,72,54,{fw:800,name:'Heading'}),T_(hint,816,76,720,34,22,{fw:500,al:'right',fill:G.mu,name:'Hint'})];
const guide=(n,o)=>({n,w:1600,h:1000,bg:{c:G.bg,c2:G.bg,g:0,a:135},o});

/* [effect key, label, light card?, effect colour, text colour] */
const GFX=[['neon','Neon',0,G.sky],['glow','Glow',0,G.sky],['inner','Inner glow',0,G.blue],['glass','Glass',0],['soft','Soft shadow',1],['hard','Hard shadow',1,G.pri],
['long','Long shadow',1,G.pri],['d3','3D',1,G.sky],['echo','Echo',0,G.sky],['lift','Lift',1],['emboss','Emboss',0,null,G.sky],['outline','Outline',0,G.blue],
['sticker','Sticker',0,'#ffffff',G.blue],['hollow','Hollow',0,G.pri,G.pri],['box','Text box',0,G.blue],['splice','Splice',0,G.sky],['metal','Metallic',0],['grain','Grain',0,null,G.pri],
['scan','Scanlines',0,null,G.pri],['rgb','RGB split',0],['chroma','Chromatic',0],['distort','Distortion',0,null,G.pri]];
const GMORE=[['Gradient',{g:1,fill:G.pri,c2:G.blue,a:180}],['Curved',{cv:35}]];
const grid=(i,cols,x,y,w,h,gap)=>[x+(i%cols)*(w+gap),y+Math.floor(i/cols)*(h+gap)];
const MSK=[['Circle',{rad:9999}],['Rounded',{rad:44}],['Star',{cp:'star'}],['Hexagon',{cp:'hex'}],['Triangle',{cp:'triangle'}],['Feather',{fe:.6}],
['Duotone',{duo:[G.deep,G.pri],rad:24}],['Vignette',{vg:.85,rad:24}],['Border',{rad:24,sw:8,stroke:G.pri}],['Glow',{rad:24,fx:'glow',fxc:G.sky}],['Corners',{rc:[80,0,80,0]}],['Noir filter',{f:{...IMGP.Noir},rad:24}]];
const L_=(kind,name,x,y,w,h,fill,li,soft,o={})=>({t:'light',kind,name,x,y,w,h,fill,li,soft,...o});
/* light cards: 3 across, 2 down */
const LC=i=>grid(i,3,64,176,480,368,16);
const SUBJ=(i,o={})=>{const[x,y]=LC(i);return R_('ellipse',x+170,y+90,140,140,{fill:G.blue,name:'Subject',...o})};
const lightCard=(i,label,fill)=>{const[x,y]=LC(i);return[CARD(x,y,480,368,fill,label+' card'),SUBJ(i)]};
const lightName=(i,label,fill)=>{const[x,y]=LC(i);return LABEL(label,x,y+318,480,fill)};

const TPL=[
guide('Text Effects Guide',[...HEAD('Text effects','Select text, then open Effects'),
 ...[...GFX.map(([k,l,lt,c,fill])=>[l,{fx:k,...(c?{fxc:c}:{}),fill:fill||(lt?G.ink:'#ffffff')},lt]),...GMORE.map(([l,o])=>[l,{fill:'#ffffff',...o},0])].flatMap(([l,o,lt],i)=>{const[x,y]=grid(i,6,64,176,232,184,16);return[
  CARD(x,y,232,184,lt?G.paper:G.card,l+' card'),T_('Aa',x+26,y+18,180,112,92,{font:'Anton',fw:400,al:'center',name:l+' sample',...o}),LABEL(l,x,y+140,232,lt?'#44474f':G.mu)]})]),
guide('Shapes Guide',[...HEAD('Shapes & masks','Select a layer to see its settings'),
 ...['rect','rounded','circle','glass','line','triangle','star','hex','arrow'].flatMap((k,i)=>{const x=64+i*165,y=176,l=k[0].toUpperCase()+k.slice(1),s=k=='line'?{x:x+22,y:y+66,w:108,h:8,sw:8}:{x:x+26,y:y+20,w:100,h:100};
  const sh={rect:{t:'rect'},rounded:{t:'rect',rad:28},circle:{t:'ellipse'},glass:{t:'glass',rad:24},line:{t:'line'}}[k]||{t:'poly',cp:SH[k].cp};
  return[CARD(x,y,152,184,G.card,l+' card'),...(k=='glass'?[R_('ellipse',x+62,y+14,70,70,{fill:G.blue,name:'Behind glass'})]:[]),{...sh,...s,fill:G.pri,name:l},LABEL(l,x,y+140,152)]}),
 ...MSK.flatMap(([l,o],i)=>{const[x,y]=grid(i,6,64,376,232,272,16),m=o.cp?{...o,cp:SH[o.cp].cp}:o;return[
  CARD(x,y,232,272,G.card,l+' card'),I_(x+31,y+34,170,170,i%2?G.pri:G.sky,i%3?G.deep:G.blue,i%2,{...m,name:l}),LABEL(l,x,y+226,232)]})]),
guide('Light & Dark Guide',[
 /* Night sits first: it only darkens the layers below it */
 ...lightCard(5,'Night','#33415e'),L_('night','Night',LC(5)[0]+120,LC(5)[1]+40,240,240,'#030814',.86,.6),lightName(5,'Night'),
 ...HEAD('Light & dark','Drag a light by its round handle'),
 ...lightCard(0,'Sun',G.card),L_('sun','Sun',LC(0)[0]+190,LC(0)[1]+10,280,280,'#ffd27a',.9,.8),lightName(0,'Sun'),
 ...lightCard(1,'Glow',G.card),L_('glow','Glow',LC(1)[0]+80,LC(1)[1]+4,320,312,'#7cb4ff',.9,.9),lightName(1,'Glow'),
 ...lightCard(2,'Spotlight',G.card),L_('spot','Spotlight',LC(2)[0]+110,LC(2)[1],260,310,'#fff4d6',.85,.5,{spread:.7}),lightName(2,'Spotlight'),
 ...lightCard(3,'Sun rays',G.card),L_('rays','Sun rays',LC(3)[0]+60,LC(3)[1]-20+24,360,310,'#ffe3a3',.7,.6,{rays:14}),lightName(3,'Sun rays'),
 ...lightCard(4,'Shadow','#c4c9d8'),L_('shadow','Shadow',LC(4)[0]+100,LC(4)[1]+196,280,80,'#000000',.75,.8),lightName(4,'Shadow','#2e3038')])
];
function loadT(t){if(t.w>0&&t.h>0&&(t.w!=W||t.h!=H)){W=t.w;H=t.h;const c=$('#cv');c.style.width=W+'px';c.style.height=H+'px'}S=norm(t);S.nm=t.n||'';delete S.w;delete S.h;S.o.forEach(o=>{if((o.fx=='scan'||o.fx=='grain')&&covers(o))o.lock=true});sel=null;cropId=null;ms=[];push();all();fit();toast(t.n?'“'+t.n+'” loaded':'Template loaded',{label:'Undo',fn:()=>undo()})}
function shapeSvg(k){const d=SH[k],c='currentColor';let g;
 if(d.t=='ellipse')g=`<ellipse cx="50" cy="50" rx="${d.w>d.h?46:44}" ry="${d.w>d.h?30:44}" fill="${c}"/>`;
 else if(d.t=='line')g=`<rect x="6" y="46" width="88" height="8" rx="4" fill="${c}"/>`;
 else if(d.t=='poly'){const p=polyPts(d.cp).map(([a,b])=>(a*88+6).toFixed(1)+','+(b*88+6).toFixed(1)).join(' ');g=`<polygon points="${p}" fill="${c}"/>`}
 else if(d.gl)g=`<rect x="8" y="19" width="84" height="62" rx="10" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="3"/>`;
 else{const pill=d.rad>=999;g=`<rect x="8" y="${pill?32:19}" width="84" height="${pill?36:62}" rx="${pill?18:(d.rad?20:2)}" fill="${c}"/>`}
 return `<svg viewBox="0 0 100 100" width="34" height="34">${g}</svg>`}
function lp(){const p=$('#lp');let h='';
if(tab=='templates'){const mine=tplGet(),bgc=b=>b.g?`linear-gradient(${b.a}deg,${b.c},${b.c2})`:b.c;h=`<h4>Guides</h4><div class="guides">${TPL.map((x,i)=>`<div class="card" data-tpl="${i}"><div class="tp" style="background:${bgc(x.bg)}"></div><span>${esc(x.n)}<small class="mu">${x.w}×${x.h}</small></span></div>`).join('')}</div><h4 style="margin-top:14px">My Templates</h4><div class="g2">${mine.map((m,i)=>`<div class="card" data-my="${i}"><div class="tp" style="background:${bgc(m.s.bg)}"></div><span>${esc(m.n)}</span></div>`).join('')||'<p class="mu" style="grid-column:1/3">None yet</p>'}</div>`}
if(tab=='elements')h=`<h4>Shapes</h4><div class="shg">${SHORDER.map(k=>`<button class="shb" data-sh="${k}" title="${k}" aria-label="${k}">${shapeSvg(k)}</button>`).join('')}</div><h4 style="margin-top:14px">Light &amp; dark</h4><div class="g2">${Object.entries(LIGHTS).map(([k,l])=>`<button class="b" data-lt="${k}">${ic(l.i)}${l.n}</button>`).join('')}</div>`;
if(tab=='assets'){h=`<input type="search" id="aq" placeholder="Search ${asset.cat.toLowerCase()}…" value="${esc(asset.q)}">${seg(AC.map(c=>[c]),asset.cat,'ac')}<div class="g2" id="ag">${asset.items.map(acard).join('')}</div>${asset.busy?'<p class="mu">Loading…</p>':''}${asset.msg?`<p class="mu">${asset.msg}</p>`:''}<br><button class="b" id="more" ${asset.busy?'disabled':''} style="width:100%;justify-content:center">${ic('cloud-download')}Fetch 30 more</button><p class="mu" style="font-size:10px">Licenses vary. Tap a credit to check.</p>`}
if(tab=='text')h=`<h4>Add text</h4>${[['Heading','Add a heading',120,800,'Inter'],['Subheading','Add a subheading',64,700,'Inter'],['Body','Body text goes here',34,400,'Inter'],['Display','BIG TITLE',150,400,'Bebas Neue'],['Script','Script style',90,400,'Pacifico']].map((t,i)=>`<button class="b" style="width:100%;margin-bottom:6px;font:${t[3]} 15px '${t[4]}'" data-tx="${i}">${t[0]}</button>`).join('')}${fontSec()}`;
if(tab=='uploads')h=`<h4>Uploads</h4><button class="b" style="width:100%;justify-content:center;padding:20px" id="upb">${ic('upload')}Choose image / PNG</button><p class="mu">Or drop / paste.</p>${UP.length?`<h4 style="margin-top:12px">This session</h4><div class="g2">${UP.map((u,i)=>`<div class="card" data-up="${i}"><img class="ti" src="${u}"></div>`).join('')}</div>`:''}`;
if(tab=='background')h=`<h4>Background</h4>${seg([['Solid'],['Gradient'],['Transparent']],S.bg.t?'Transparent':S.bg.g?'Gradient':'Solid','bg')}${S.bg.t?'':`<div style="display:flex;gap:8px"><input type="color" id="bc1" value="${S.bg.c}"><input type="color" id="bc2" value="${S.bg.c2}"></div><label class="r">Angle<input type="range" id="ba" min="0" max="360" value="${S.bg.a}"><span></span></label>`}<h4>Presets</h4><div class="g2">${[['#050505','#1a73e8'],['#0a0a0a','#0b2a5b'],['#111','#444'],['#08142b','#0b57d0'],['#0a1c3a','#000'],['#f5f5f5','#d4d4d4']].map((c,i)=>`<div class="card" data-bp="${i}" style="height:44px;background:linear-gradient(135deg,${c[0]},${c[1]})"></div>`).join('')}</div>`;
if(tab=='effects'){const o=get();h=`<h4>Effects</h4><div class="g2">${FXL.map(f=>`<button class="b ${o&&(o.fx||'')==f[0]?'on':''}" data-fx="${f[0]}">${ic(f[1])}${f[2]}</button>`).join('')}</div>`+(o?(o.fx?`<details><summary>Advanced</summary><label class="r">Color<input type="color" data-fp="fxc" value="${fc(o)}"><span></span></label><label class="r">Strength<input type="range" min=".2" max="2.5" step=".05" value="${fi(o)}" data-fp="fxi"><span>${fi(o)}</span></label></details>`:''):`<p class="mu">Select an object, then pick an effect.</p>`)}
if(tab=='brand'){const b=brand();h=`<h4>${ic('palette')} Colors</h4><div class="g5">${b.colors.map((c,i)=>`<div class="sw" data-bc="${i}" style="background:${esc(c)}" data-t="Apply ${esc(c)}"><b class="rm" data-rm="c${i}">×</b></div>`).join('')}</div><div style="display:flex;gap:6px;margin:8px 0"><input type="color" id="bnc" value="#1a73e8"><button class="b" id="bna" style="flex:1">${ic('plus')}Add color</button></div><h4>${ic('blend')} Gradients</h4><div class="g5">${b.grads.map((g,i)=>`<div class="sw" data-bg2="${i}" style="background:linear-gradient(135deg,${esc(g[0])},${esc(g[1])})"><b class="rm" data-rm="g${i}">×</b></div>`).join('')}</div><div style="display:flex;gap:6px;margin:8px 0"><input type="color" id="bg1" value="#1a73e8"><input type="color" id="bg2" value="#4c8df6"><button class="b" id="bga" style="flex:1">${ic('plus')}Save</button></div><h4>${ic('type')} Favorite fonts</h4>${b.fonts.map((f,i)=>`<div class="fch" data-bf="${i}" style="font-family:'${esc(f)}';font-size:15px"><span style="flex:1">${esc(f)}</span><b class="rm" data-rm="f${i}">×</b></div>`).join('')}<div style="display:flex;gap:6px"><select id="bfs">${FONTS.map(f=>`<option>${f}</option>`).join('')}</select><button class="b" id="bfa">${ic('star')}Save</button></div><h4 style="margin-top:12px">${ic('image')} Logos &amp; images</h4><div class="g2">${b.logos.map((l,i)=>`<div class="card" data-bl="${i}"><img class="ti" src="${l}"><b class="rm" data-rm="l${i}">×</b></div>`).join('')}</div><button class="b" id="bla" style="width:100%;margin-top:8px;justify-content:center">${ic('upload')}Add logo / image</button>`}
if(tab=='layers')h=`<h4>Layers</h4><div id="lys">${[...S.o].reverse().map(o=>`<div class="ly ${o.id==sel?'on':''}" draggable="true" data-id="${o.id}">${ic('grip-vertical')}<input value="${esc(o.name)}" data-n="${o.id}" readonly title="Double-click to rename" aria-label="Layer name"><span data-lh="${o.id}" role="button" tabindex="0" title="${o.hide?'Show layer':'Hide layer'}" aria-label="${o.hide?'Show layer':'Hide layer'}">${ic(o.hide?'eye-off':'eye')}</span><span data-ll="${o.id}" role="button" tabindex="0" title="${o.lock?'Unlock layer':'Lock layer'}" aria-label="${o.lock?'Unlock layer':'Lock layer'}">${ic(o.lock?'lock':'lock-open')}</span><span data-ld="${o.id}" role="button" tabindex="0" title="Delete layer" aria-label="Delete layer">${ic('trash-2')}</span></div>`).join('')||'<p style="color:var(--mu)">Empty canvas.</p>'}</div>`;
const st=p.scrollTop;p.innerHTML=h;ICN();bindL(p);p.scrollTop=st;if(tab=='assets'&&!asset.items.length&&!asset.busy&&!asset.tried)more()}
function bindL(p){const q=(s,f)=>p.querySelectorAll(s).forEach(f);
q('[data-tpl]',e=>e.onclick=()=>loadT(TPL[+e.dataset.tpl]));q('[data-my]',e=>e.onclick=()=>{const m=tplGet()[e.dataset.my];loadT({...m.s,w:m.w,h:m.h,n:m.n})});
q('[data-lt]',e=>e.onclick=()=>addLight(e.dataset.lt));
q('[data-sh]',e=>e.onclick=()=>add({...SH[e.dataset.sh],name:e.dataset.sh}));
q('[data-ac]',e=>e.onclick=()=>{asset.cat=e.dataset.ac;resetA();more()});
const aq=p.querySelector('#aq');if(aq)aq.onchange=()=>{asset.q=aq.value;resetA();more()};const mo=p.querySelector('#more');if(mo)mo.onclick=more;
q('[data-ai]',e=>e.onclick=ev=>{if(ev.target.closest('a'))return;addAsset(asset.items[+e.dataset.ai])});
q('[data-fp]',e=>{e.oninput=()=>{const o=get();if(!o)return;o[e.dataset.fp]=e.type=='range'?+e.value:e.value;if(e.type=='range')e.nextElementSibling.textContent=e.value;render()};e.onchange=()=>push()});
q('[data-rm]',e=>e.onclick=ev=>{ev.stopPropagation();const b=brand();b[{c:'colors',g:'grads',f:'fonts',l:'logos'}[e.dataset.rm[0]]].splice(+e.dataset.rm.slice(1),1);bsave(b);lp()});
q('[data-bc]',e=>e.onclick=()=>applyColor(brand().colors[+e.dataset.bc]));q('[data-bg2]',e=>e.onclick=()=>applyGrad(brand().grads[+e.dataset.bg2]));q('[data-bf]',e=>e.onclick=()=>applyFont(brand().fonts[+e.dataset.bf]));q('[data-bl]',e=>e.onclick=()=>addImg(brand().logos[+e.dataset.bl],{name:'Logo'}));
const $p=x=>p.querySelector(x);if($p('#bna'))$p('#bna').onclick=()=>{const b=brand(),c=$p('#bnc').value;if(!b.colors.includes(c)){b.colors.push(c);bsave(b)}lp()};
if($p('#bga'))$p('#bga').onclick=()=>{const b=brand();b.grads.push([$p('#bg1').value,$p('#bg2').value]);bsave(b);lp()};
if($p('#bfa'))$p('#bfa').onclick=()=>{const b=brand(),f=$p('#bfs').value;if(!b.fonts.includes(f)){b.fonts.push(f);bsave(b)}lp()};
if($p('#bla'))$p('#bla').onclick=()=>$('#fb').click();
q('[data-tx]',e=>e.onclick=()=>{const t=[['Heading','Add a heading',120,800,'Inter'],['Subheading','Add a subheading',64,700,'Inter'],['Body','Body text goes here',34,400,'Inter'],['Display','BIG TITLE',150,400,'Bebas Neue'],['Script','Script style',90,400,'Pacifico']][+e.dataset.tx];const o=add({t:'text',txt:t[1],fs:t[2],fw:t[3],font:t[4],fill:'#ffffff',al:'left',ls:0,lh:1.1,w:fitW(t[1],t[2],t[3],t[4]),h:Math.round(t[2]*1.4),name:t[0]});if(o&&o.t=='text')startEdit(o.id,true)});
const ub=p.querySelector('#upb');if(ub)ub.onclick=()=>$('#fi').click();
q('[data-bg]',e=>e.onclick=()=>{const v=e.dataset.bg;S.bg.t=v=='Transparent'?1:0;if(!S.bg.t)S.bg.g=v=='Gradient'?1:0;push();all()});
const b1=p.querySelector('#bc1');if(b1){[['#bc1','c'],['#bc2','c2'],['#ba','a']].forEach(([s,k])=>{const i=p.querySelector(s);i.oninput=()=>{S.bg[k]=k=='a'?+i.value:i.value;render()};i.onchange=push})}
q('[data-bp]',e=>e.onclick=()=>{const c=[['#050505','#1a73e8'],['#0a0a0a','#0b2a5b'],['#111','#444'],['#08142b','#0b57d0'],['#0a1c3a','#000'],['#f5f5f5','#d4d4d4']][e.dataset.bp];S.bg.c=c[0];S.bg.c2=c[1];S.bg.g=1;S.bg.t=0;push();all()});
q('[data-fx]',e=>e.onclick=()=>{const o=get();if(!o)return toast('Select an object first');const f=e.dataset.fx,old=o.fx;if(f=='glass'){o.fx='glass'}else{if(old=='glass'&&o.t=='glass')o.t='rect';if((old=='sticker'||old=='outline')&&f!='sticker'&&f!='outline')o.sw=0;o.fx=f;if(f=='sticker'){o.sw=10;o.stroke='#ffffff'}if(f=='outline'){o.sw=o.t=='text'?3:6;o.stroke='#ffffff'}}push();all()});
q('.ly',e=>{const id=+e.dataset.id;e.onclick=ev=>{const now=Date.now(),dbl=lyT.id==id&&now-lyT.t<450;lyT={id,t:now};sel=id;ms=[];panels();box();lp();if(dbl)renameLayer(id)};
e.ondragstart=ev=>ev.dataTransfer.setData('t',id);e.ondragover=ev=>{ev.preventDefault();e.classList.add('dr')};e.ondragleave=()=>e.classList.remove('dr');
e.ondrop=ev=>{ev.preventDefault();const a=S.o.findIndex(o=>o.id==ev.dataTransfer.getData('t')),b=S.o.findIndex(o=>o.id==id);const[m]=S.o.splice(a,1);S.o.splice(b,0,m);push();all()}});
q('[data-n]',e=>{e.onchange=()=>{const o=S.o.find(o=>o.id==e.dataset.n);if(o){o.name=e.value||o.name;push()}};e.onblur=()=>{e.readOnly=true;const r=e.closest('.ly');if(r)r.draggable=true};e.onkeydown=ev=>{if(ev.key=='Enter')e.blur();else if(ev.key=='Escape'){e.value=(S.o.find(o=>o.id==e.dataset.n)||{}).name||'';e.blur()}}});
q('[data-lh]',e=>e.onclick=ev=>{ev.stopPropagation();const o=S.o.find(o=>o.id==e.dataset.lh);o.hide=!o.hide;push();all()});
q('[data-ll]',e=>e.onclick=ev=>{ev.stopPropagation();const o=S.o.find(o=>o.id==e.dataset.ll);o.lock=!o.lock;push();all()});
q('[data-ld]',e=>e.onclick=ev=>{ev.stopPropagation();S.o=S.o.filter(o=>o.id!=e.dataset.ld);sel=null;push();all();toast('Layer deleted',{label:'Undo',fn:()=>undo()})})}
function toast(m,opt){opt=opt||{};let t=$('#ts');if(!t){t=document.createElement('div');t.id='ts';t.className='glass';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t)}
t.innerHTML='';const s=document.createElement('span');s.textContent=m;t.appendChild(s);
if(opt.label){const b=document.createElement('button');b.className='b';b.textContent=opt.label;b.onclick=ev=>{ev.stopPropagation();t.classList.remove('on');clearTimeout(toast.t);opt.fn&&opt.fn()};t.appendChild(b)}
t.classList.add('on');clearTimeout(toast.t);if(!opt.sticky)toast.t=setTimeout(()=>t.classList.remove('on'),opt.label?6000:2600)}
function panels(){rp();if(tab=='layers'||tab=='effects')lp()}
const LPT=['layers','effects','background','uploads'];
function all(){render();rp();if(LPT.includes(tab))lp();sched()}
$('#rail').innerHTML=TABS.map(t=>`<button class="b ${t[0]==tab?'on':''}" data-tab="${t[0]}" title="${t[3]||t[2]}">${ic(t[1])}${t[2]}</button>`).join('');
$('#rail').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)};
/* actions */
$('#undo').onclick=()=>undo();$('#redo').onclick=()=>redo();$('#kbtn').onclick=()=>openKP();
$('#zi').onclick=()=>setZ(zoom+.1);$('#zo').onclick=()=>setZ(zoom-.1);$('#zf').onclick=fit;$('#zl').onclick=()=>setZ(1);$('#sn').onclick=()=>{snap=!snap;$('#sn').classList.toggle('on',snap)};$('#sn').classList.add('on');
async function keepFull(b){const u=await rd(b);if(/svg/.test(b.type))return u;const i=new Image();i.src=u;await i.decode();const w=i.naturalWidth,h=i.naturalHeight,k=Math.min(1,4096/Math.max(w,h),Math.sqrt(12.6e6/(w*h)));return k==1?u:shrinkURL(u,Math.floor(Math.max(w,h)*k),/png|webp|gif/.test(b.type)?'image/png':'image/jpeg')}
function readF(f){keepFull(f).then(u=>{UP.unshift(u);UP.length=Math.min(UP.length,12);addImg(u)}).catch(()=>toast('Could not read image'))}
$('#fi').onchange=e=>{[...e.target.files].forEach(readF);e.target.value=''};
$('#ws').ondragover=e=>e.preventDefault();$('#ws').ondrop=e=>{e.preventDefault();[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/')).forEach(readF)};
$('#impj').onclick=()=>$('#fj').click();$('#fj').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let p,extra;
try{let j;if(/\.wishwa$/i.test(f.name)){const u=await unpackProject(f);j=u.j;extra=u.addFonts}else j=JSON.parse(await f.text());if(j&&j.wishwaBackup)return restoreBackup(j);p=cleanProject(j)}catch(x){return toast('Import failed, your project is unchanged. '+(x instanceof SyntaxError?'Invalid file.':x.message))}
const old={S,W,H,uid};try{if(editId)endEdit();sel=null;ms=[];cropId=null;uid=Math.max(0,...p.S.o.map(o=>o.id))+1;S={...p.S,W:p.W,H:p.H};applyHS();all();push();toast('Project imported')}catch(x){uid=old.uid;S={...old.S,W:old.W,H:old.H};applyHS();sel=null;all();return toast('Import failed, your project is unchanged.')}
if(extra)await extra()};
function dl(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
async function drawAll(T){const S=T||curS(),CW=T&&T.w||W,CH=T&&T.h||H;const c=document.createElement('canvas');c.width=CW;c.height=CH;let x=c.getContext('2d');const base=x;
const gr=(o,w,h)=>{const a=((o.a||135)-90)*Math.PI/180,cx=w/2,cy=h/2,L=Math.abs(w*Math.cos(a))/2+Math.abs(h*Math.sin(a))/2,g=x.createLinearGradient(cx-Math.cos(a)*L,cy-Math.sin(a)*L,cx+Math.cos(a)*L,cy+Math.sin(a)*L);(o.stops||[[0,o.fill],[1,o.c2]]).forEach(s=>g.addColorStop(s[0],s[1]));return g};
if(!S.bg.t){x.fillStyle=S.bg.g?gr({a:S.bg.a,fill:S.bg.c,c2:S.bg.c2},CW,CH):S.bg.c;x.fillRect(0,0,CW,CH)}
for(const o of S.o){if(o.hide)continue;if(o.t=='light'){lightExport(x,o,CW,CH);continue}let tc=null;if(o.fx=='grain'||o.fx=='scan'||o.fe){tc=document.createElement('canvas');tc.width=CW;tc.height=CH;x=tc.getContext('2d')}x.save();x.translate(o.x+o.w/2,o.y+o.h/2);x.rotate(o.r*Math.PI/180);if(o.t!='img')x.scale(o.fl||1,o.fv||1);x.translate(-o.w/2,-o.h/2);x.globalAlpha=o.o;x.filter=(filt(o.f)+' '+fxf(o)).trim();
const fs=o.fx=='metal'?gr({a:135,stops:[[0,'#f5f5f7'],[.22,'#8d93a1'],[.4,'#fff'],[.62,'#59606e'],[.82,'#d9dce3'],[1,'#7b8190']]},o.w,o.h):o.g?gr(o,o.w,o.h):o.fill;
{const k=o.fx=='sticker'?'soft':o.fx,i=fi(o),gl=['glow','neon','inner'].includes(k);if(gl||['soft','hard','long','d3'].includes(k)){x.shadowColor=gl?fc(o):k=='soft'?'rgba(0,0,0,.6)':'#000';x.shadowBlur=gl?50*i:k=='soft'?30*i:0;x.shadowOffsetX=x.shadowOffsetY=['long','d3','hard'].includes(k)?10*i:0;if(k=='soft')x.shadowOffsetY=10*i}}
if(o.t=='text'){x.fillStyle=o.fx=='glass'?'rgba(255,255,255,.28)':fs;x.font=`${o.it?'italic ':''}${o.fw} ${o.fs}px '${o.font}'`;x.textBaseline='alphabetic';x.textAlign=o.al;x.letterSpacing=o.ls+'px';const mm=x.measureText('Hg'),bo=(mm.fontBoundingBoxAscent-mm.fontBoundingBoxDescent)/2||o.fs*.35;const ls=o.cv?o.txt.split('\n'):wrapT(x,o.txt,o.w),lh=o.fs*o.lh,y0=o.h/2-(ls.length-1)*lh/2+bo,px=o.al=='left'?0:o.al=='right'?o.w:o.w/2;const paint=()=>ls.forEach((l,i)=>{if((o.sw||o.fx=='glass')&&!o.cv){x.lineWidth=o.fx=='glass'?3:o.sw*2;x.strokeStyle=o.fx=='glass'?'rgba(255,255,255,.75)':o.stroke;x.strokeText(l,px,y0+i*lh)}TX(x,o,l,px,y0+i*lh,i,fs)});
 /* same shadow layers as the on-screen text-shadow, drawn back to front */
 const sh=textLayers(o);if(sh.length){const a=o.r*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);sh.reverse().forEach(([dx,dy,blur,col])=>{x.shadowColor=col;x.shadowBlur=blur;x.shadowOffsetX=dx*cs-dy*sn;x.shadowOffsetY=dx*sn+dy*cs;paint()});x.shadowColor='transparent';x.shadowBlur=x.shadowOffsetX=x.shadowOffsetY=0}paint()}
else if(o.t=='img'){const im=await new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=o.src});if(im){const P=Math.ceil(Math.max(80,Math.max(o.w,o.h)*.3)),tk=document.createElement('canvas');tk.width=Math.ceil(o.w)+2*P;tk.height=Math.ceil(o.h)+2*P;const y=tk.getContext('2d');y.translate(P,P);MK(y,o);y.clip();const g=igeo(o,im.width,im.height);y.save();y.translate(g.x+g.w/2,g.y+g.h/2);y.scale(o.fl||1,o.fv||1);y.drawImage(im,-g.w/2,-g.h/2,g.w,g.h);y.restore();VG(y,o);if(o.sw){y.lineWidth=o.sw*2;y.strokeStyle=o.stroke;y.stroke()}x.shadowColor='transparent';x.shadowBlur=0;x.filter=(filt(o.f)+' '+fxf(o)+' '+imgfx(o)).trim();x.drawImage(tk,-P,-P)}}
else{const ins=(o.sw&&o.t!='line'&&o.t!='poly')?o.sw/2:0;x.beginPath();if(o.t=='ellipse')x.ellipse(o.w/2,o.h/2,Math.max(0,o.w/2-ins),Math.max(0,o.h/2-ins),0,0,7);else if(o.t=='poly'&&o.cp){polyPath(x,o)}else x.roundRect(ins,ins,o.w-2*ins,(o.t=='line'?(o.sw||6):o.h)-2*ins,Math.max(0,(o.rc||o.rad||0)-ins));
x.fillStyle=(o.t=='glass'||o.fx=='glass')?'rgba(255,255,255,.2)':fs;x.fill();if(o.sw&&o.t!='line'){x.strokeStyle=o.stroke;if(o.t=='poly'){x.save();x.clip();x.shadowColor='transparent';x.lineWidth=o.sw*2;x.stroke();x.restore()}else{x.lineWidth=o.sw;x.stroke()}}}
fxmask(x,o);x.restore();if(tc){x=base;x.drawImage(tc,0,0)}}return c}
const expRun=async()=>{const f=$('#fmt').value,base=fname();if(f=='Project'){dl(URL.createObjectURL(await packProject()),base+'.wishwa');return toast('Downloaded '+base+'.wishwa')}if(f=='JSON'){dl(URL.createObjectURL(new Blob([JSON.stringify({...JSON.parse(sv()),W,H})],{type:'application/json'})),base+'.json');return toast('Downloaded '+base+'.json')}
toast('Rendering…',{sticky:1});if(document.fonts)await Promise.all(S.o.filter(o=>o.font).map(o=>document.fonts.load(`${o.fw} 40px '${o.font}'`,o.txt||' ').catch(()=>0)));let c=await drawAll();const flat=S.bg.t&&(f=='JPG'||f=='PDF'),done=n=>toast('Downloaded '+n+(flat?' · '+f+' has no transparency, used white':''));if(flat){const w=document.createElement('canvas');w.width=c.width;w.height=c.height;const y=w.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,w.width,w.height);y.drawImage(c,0,0);c=w}
if(f=='PDF'){const j=c.toDataURL('image/jpeg',.95),b=atob(j.split(',')[1]),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);const E=s=>new TextEncoder().encode(s),parts=[],off=[];let len=0;const P=d=>{parts.push(d);len+=d.length};
P(E('%PDF-1.4\n'));const ob=[`<</Type/Catalog/Pages 2 0 R>>`,`<</Type/Pages/Kids[3 0 R]/Count 1>>`,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>`];
ob.forEach((s,i)=>{off.push(len);P(E(`${i+1} 0 obj\n${s}\nendobj\n`))});const ct=`q ${W} 0 0 ${H} 0 0 cm /I Do Q`;off.push(len);P(E(`4 0 obj\n<</Length ${ct.length}>>\nstream\n${ct}\nendstream\nendobj\n`));off.push(len);P(E(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${n}>>\nstream\n`));P(u);P(E('\nendstream\nendobj\n'));const xr=len;P(E(`xref\n0 6\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`));dl(URL.createObjectURL(new Blob(parts,{type:'application/pdf'})),base+'.pdf');return done(base+'.pdf')}
const m={PNG:'image/png',JPG:'image/jpeg',WebP:'image/webp'}[f];await new Promise((ok,no)=>c.toBlob(b=>{if(!b)return no(new Error('image too large'));dl(URL.createObjectURL(b),base+'.'+f.toLowerCase());ok()},m,.95));done(base+'.'+f.toLowerCase())};
$('#exp').onclick=async()=>{try{await expRun()}catch(e){toast('Export failed. '+((e&&e.name=='SecurityError')?'An image blocks export (cross-origin). Re-add it from Uploads.':'Please try again.'))}};
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&(e.target.type!='range'||!(e.ctrlKey||e.metaKey)))return;const k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey,o=get();
if(c&&k=='z'){e.preventDefault();e.shiftKey?redo():undo()}else if(c&&k=='y'){e.preventDefault();redo()}else if(c&&k=='d'){e.preventDefault();dup()}else if(k=='delete'||k=='backspace')del();
else if(o&&!o.lock&&k.startsWith('arrow')){e.preventDefault();const d=e.shiftKey?10:1;if(k=='arrowleft')o.x-=d;if(k=='arrowright')o.x+=d;if(k=='arrowup')o.y-=d;if(k=='arrowdown')o.y+=d;render();rp()}});
/* tooltips */
document.addEventListener('mouseover',e=>{const b=e.target.closest('[data-t]'),t=$('#tt');if(!b){t.style.display='none';return}const r=b.getBoundingClientRect();t.textContent=b.dataset.t;t.style.cssText+=`;display:block;left:${r.left}px;top:${r.bottom+6}px;transform:none`});
addEventListener('resize',fit);

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MET='linear-gradient(135deg,#f5f5f7 0%,#8d93a1 22%,#fff 40%,#59606e 62%,#d9dce3 82%,#7b8190 100%)';
const EMB='<filter id="wse" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feSpecularLighting in="b" surfaceScale="5" specularConstant="1" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="sc"/><feComposite in="SourceGraphic" in2="sc" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter>';
const GRAIN='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 0 0 0 -3.6"/></filter><rect width="200" height="200" filter="url(#n)"/></svg>')+'")';
const fc=o=>o.fxc||o.fill,fi=o=>o.fxi??1,bh=o=>o.t=='line'?(o.sw||6):o.h;
function wrapT(x,s,w){const G=t=>window.Intl&&Intl.Segmenter?[...new Intl.Segmenter().segment(t)].map(g=>g.segment):[...t],fits=t=>x.measureText(t).width<=w;
return s.split('\n').flatMap(p=>{const r=[];let c='';for(const wd of p.split(' ')){const n=c?c+' '+wd:wd;if(fits(n)){c=n;continue}if(c){r.push(c);c=''}if(fits(wd)){c=wd;continue}for(const g of G(wd)){if(c&&!fits(c+g)){r.push(c);c=g}else c+=g}}r.push(c);return r})}
function textLayers(o){if(['hollow','box','echo','lift'].includes(o.fx))return[];return tshadow(o).split(/,(?![^(]*\))/).map(s=>s.trim().match(/^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+([\d.]+)(?:px)?\s+(.+)$/)).filter(Boolean).map(m=>[+m[1],+m[2],+m[3],m[4]])}
function shadow(o){const c=fc(o),i=fi(o);return({soft:`0 ${12*i}px ${40*i}px rgba(0,0,0,.5)`,sticker:'0 6px 12px rgba(0,0,0,.5)',hard:`${8*i}px ${8*i}px 0 #000`,long:Array.from({length:Math.round(40*i)},(_,k)=>`${k+1}px ${k+1}px 0 rgba(0,0,0,.35)`).join(','),glow:`0 0 ${40*i}px ${c},0 0 ${80*i}px ${c}`,neon:`0 0 8px #fff,0 0 ${24*i}px ${c},0 0 ${60*i}px ${c}`,inner:`inset 0 0 ${40*i}px ${c}`,d3:`${6*i}px ${6*i}px 0 #000,${12*i}px ${12*i}px 0 rgba(0,0,0,.5)`})[o.fx]||''}
function tshadow(o){const c=fc(o),i=fi(o);return({glow:`0 0 ${20*i}px ${c},0 0 ${50*i}px ${c}`,neon:`0 0 4px #fff,0 0 ${20*i}px ${c},0 0 ${50*i}px ${c}`,soft:`0 ${6*i}px ${20*i}px rgba(0,0,0,.6)`,sticker:'0 6px 12px rgba(0,0,0,.5)',hard:`${5*i}px ${5*i}px 0 #000`,long:Array.from({length:Math.round(30*i)},(_,k)=>`${k+1}px ${k+1}px 0 rgba(0,0,0,.4)`).join(','),d3:`${4*i}px ${4*i}px 0 #000,${8*i}px ${8*i}px 0 #000`,inner:`0 0 ${12*i}px ${c}`})[o.fx]||''}
function fxf(o){const i=fi(o),x=Math.round(5*i);return({rgb:`drop-shadow(${-x}px 0 rgba(255,0,60,.9)) drop-shadow(${x}px 0 rgba(0,230,255,.9))`,chroma:`drop-shadow(${-x/2}px 0 rgba(255,0,60,.8)) drop-shadow(${x/2}px 0 rgba(0,255,120,.6)) drop-shadow(0 0 ${x/2}px rgba(80,120,255,.8))`,distort:`url(#wsd${o.id})`,emboss:'url(#wse)',metal:'url(#wse) contrast(1.1)'})[o.fx]||''}
function imgfx(o){const c=fc(o),i=fi(o);return({glass:'saturate(1.3) drop-shadow(0 0 1px rgba(255,255,255,.9)) drop-shadow(0 10px 24px rgba(0,0,0,.45))',glow:`drop-shadow(0 0 ${20*i}px ${c}) drop-shadow(0 0 ${40*i}px ${c})`,neon:`drop-shadow(0 0 4px #fff) drop-shadow(0 0 ${24*i}px ${c})`,soft:`drop-shadow(0 ${8*i}px ${20*i}px rgba(0,0,0,.6))`,hard:`drop-shadow(${8*i}px ${8*i}px 0 #000)`,d3:`drop-shadow(${6*i}px ${6*i}px 0 #000) drop-shadow(${12*i}px ${12*i}px 0 rgba(0,0,0,.5))`,sticker:'drop-shadow(0 6px 10px rgba(0,0,0,.5))',long:`drop-shadow(${12*i}px ${12*i}px 0 rgba(0,0,0,.4))`,inner:`drop-shadow(0 0 ${16*i}px ${c})`})[o.fx]||''}
function igeo(o,iw=o.iw,ih=o.ih){const z=o.cz||1;let w,h;if(o.fit=='stretch'){w=o.w*z;h=o.h*z}else{const k=(o.fit=='contain'?Math.min:Math.max)(o.w/iw,o.h/ih)*z;w=iw*k;h=ih*k}return{w,h,x:(o.w-w)/2+(o.cx||0)*o.w,y:(o.h-h)/2+(o.cy||0)*o.h}}
function updDefs(){$('#fxdefs').innerHTML=S.o.filter(o=>o.fx=='distort').map(o=>`<filter id="wsd${o.id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="${o.id}"/><feDisplacementMap in="SourceGraphic" scale="${Math.round(30*fi(o))}"/></filter>`).join('')+EMB}
function fxmask(x,o){if(o.fx!='scan'&&o.fx!='grain')return;x.save();x.filter='none';x.shadowColor='transparent';x.globalAlpha=1;x.globalCompositeOperation='destination-out';x.fillStyle='#000';
if(o.fx=='scan'){const t=Math.max(2,Math.round(3*fi(o)));for(let y=t;y<o.h;y+=2*t)x.fillRect(0,y,o.w,t)}else{const n=Math.min(60000,o.w*o.h/12);for(let i=0;i<n;i++)x.fillRect(Math.random()*o.w,Math.random()*o.h,1.6,1.6)}x.restore()}
const FXL=[['glow','sun','Glow'],['neon','zap','Neon'],['bloom','sparkles','Bloom'],['inner','circle-dot','Inner glow'],['shine','gem','Gloss sweep'],['soft','cloud','Soft shadow'],['hard','copy','Hard shadow'],['long','move-diagonal','Long shadow'],['extrude','box','3D extrude'],['echo','copy-plus','Echo'],['reflect','flip-vertical-2','Reflection'],['bevel','stamp','Bevel'],['outline','square-dashed','Outline'],['rgb','layers','RGB split'],['glitch','split','Glitch slices'],['scan','align-justify','Scanlines'],['grain','grip','Film grain'],['pixel','grid-3x3','Pixelate'],['wave','waves','Wave'],['colorize','droplets','Colorize'],['','ban','None']];
/* selection box + contextual toolbar */
const TB=[['ed','pencil','Edit text (Enter)'],['dup','copy','Duplicate'],['del','trash-2','Delete'],['lk','lock','Lock / unlock'],['hd','eye-off','Hide'],['al','align-center-horizontal','Align'],['ar','layers','Arrange'],['fp','flip-horizontal-2','Flip'],['rp','image-up','Replace image'],['cr','crop','Crop'],['rt','rotate-cw','Rotate 90°']];
function zord(o,k){const a=S.o,i=a.indexOf(o);if(k=='front')a.push(a.splice(i,1)[0]);else if(k=='back')a.unshift(a.splice(i,1)[0]);else if(k=='fwd'&&i<a.length-1)[a[i],a[i+1]]=[a[i+1],a[i]];else if(k=='bwd'&&i>0)[a[i],a[i-1]]=[a[i-1],a[i]]}
const rot90=o=>o.r=((o.r+90+180)%360)-180;
let repId=null;
function replaceImg(o){repId=o.id;$('#fr').click()}
$('#fr').onchange=async e=>{const f=e.target.files[0];e.target.value='';const o=S.o.find(q=>q.id==repId);if(!f||!o)return;
 try{const u=await shrink(f);const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 Object.assign(o,{src:u,iw:im.naturalWidth||im.width||1,ih:im.naturalHeight||im.height||1,cz:1,cx:0,cy:0,fit:'cover',credit:'',link:''});UP.unshift(u);UP.length=Math.min(UP.length,12);push();all();toast('Image replaced')}catch(x){toast('Could not read image')}};
function setCrop(o){cropId=cropId==o.id?null:o.id;cropSnap=cropId?{id:o.id,cx:o.cx||0,cy:o.cy||0,cz:o.cz||1,x:o.x,y:o.y,w:o.w,h:o.h}:null;all()}
$('#ctb').onclick=ev=>{const b=ev.target.closest('[data-tb]');if(!b)return;ev.stopPropagation();const o=get(),a=b.dataset.tb;if(!o)return;if(a=='ed')return startEdit(o.id,true);
if(a=='dup')dup();else if(a=='del')del();else if(a=='lk'){o.lock=!o.lock;push();all()}else if(a=='hd'){o.hide=true;sel=null;push();all();toast('Hidden — show it again in Layers')}else if(a=='rt'){rot90(o);push();all()}else if(a=='cr')setCrop(o);else if(a=='rp')replaceImg(o);
else if(a=='fp')menu(b,[['flip-horizontal-2','Flip horizontal',()=>o.fl=(o.fl||1)*-1],['flip-vertical-2','Flip vertical',()=>o.fv=(o.fv||1)*-1]]);
else if(a=='al')menu(b,[['align-horizontal-justify-start','Left',()=>o.x=0],['align-horizontal-justify-center','Center',()=>o.x=Math.round((W-o.w)/2)],['align-horizontal-justify-end','Right',()=>o.x=W-o.w],['align-vertical-justify-start','Top',()=>o.y=0],['align-vertical-justify-center','Middle',()=>o.y=Math.round((H-bh(o))/2)],['align-vertical-justify-end','Bottom',()=>o.y=H-bh(o)]]);
else if(a=='ar')menu(b,[['arrow-up-to-line','Bring to front',()=>zord(o,'front')],['arrow-up','Bring forward',()=>zord(o,'fwd')],['arrow-down','Send backward',()=>zord(o,'bwd')],['arrow-down-to-line','Send to back',()=>zord(o,'back')]])};
$('#scroll').addEventListener('scroll',()=>box());
/* smart alignment */
function clrG(){document.querySelectorAll('#cv .sg,#cv .sl').forEach(e=>e.remove())}
function gl(t,a,b,c,eq){const d=document.createElement('div');d.className='sg'+(eq?' eq':'');const k=1/zoom;if(t=='v')Object.assign(d.style,{left:a-k/2+'px',top:b+'px',width:k+'px',height:c-b+'px'});else Object.assign(d.style,{top:a-k/2+'px',left:b+'px',height:k+'px',width:c-b+'px'});$('#cv').appendChild(d)}
function lb(x,y,v,eq){const d=document.createElement('div');d.className='sl'+(eq?' eq':'');d.textContent=v;d.style.cssText=`left:${x}px;top:${y}px;font-size:${11/zoom}px;padding:${2/zoom}px ${6/zoom}px;border-radius:${6/zoom}px`;$('#cv').appendChild(d)}
function down(ev,o){if(ev.button)return;sel=o.id;if(cropId&&cropId!=o.id)cropId=null;document.body.classList.add('mp');panels();box();if(o.lock){toast('This layer is locked. Unlock it from the toolbar or the Layers tab.');return}
const[sx,sy]=pt(ev),ox=o.x,oy=o.y,ocx=o.cx||0,ocy=o.cy||0,crop=cropId==o.id&&o.t=='img',oth=S.o.filter(q=>q!==o&&!q.hide&&q.t!='light'),mw=o.w,mh=bh(o);let mv=0;
const nb=(nx,ny)=>{let L=null,R=null,T=null,B=null;oth.forEach(q=>{const qh=bh(q),oy_=q.y<ny+mh&&q.y+qh>ny,ox_=q.x<nx+mw&&q.x+q.w>nx;if(oy_){if(q.x+q.w<=nx&&(!L||q.x+q.w>L.x+L.w))L=q;if(q.x>=nx+mw&&(!R||q.x<R.x))R=q}if(ox_){if(q.y+qh<=ny&&(!T||q.y+qh>T.y+bh(T)))T=q;if(q.y>=ny+mh&&(!B||q.y<B.y))B=q}});return{L,R,T,B}};
drag(ev,e=>{const[x,y]=pt(e);mv=1;
if(crop){o.cx=Math.round((ocx+(x-sx)/o.w)*1000)/1000;o.cy=Math.round((ocy+(y-sy)/o.h)*1000)/1000;render();return}
let nx=ox+x-sx,ny=oy+y-sy;clrG();let eqx=0,eqy=0;const tx=[[0,0],[W/2,0],[W,0]],ty=[[0,0],[H/2,0],[H,0]],th=8/zoom;
if(snap){oth.forEach(q=>{const qh=bh(q);tx.push([q.x,q],[q.x+q.w/2,q],[q.x+q.w,q]);ty.push([q.y,q],[q.y+qh/2,q],[q.y+qh,q])});
const bs=(n,len,tg)=>{let b=null;for(const[t]of tg)for(const d of[0,len/2,len]){const dl=t-(n+d);if(Math.abs(dl)<th&&(b===null||Math.abs(dl)<Math.abs(b)))b=dl}return b};
const dx=bs(nx,mw,tx),dy=bs(ny,mh,ty);if(dx!==null)nx+=dx;if(dy!==null)ny+=dy;
let n=nb(nx,ny);if(n.L&&n.R){const t=(n.L.x+n.L.w+n.R.x-mw)/2;if(Math.abs(t-nx)<th){nx=t;eqx=1}}if(n.T&&n.B){const t=(n.T.y+bh(n.T)+n.B.y-mh)/2;if(Math.abs(t-ny)<th){ny=t;eqy=1}}}
const fx=Math.round(nx),fy=Math.round(ny);
if(snap){tx.forEach(([t,q])=>[0,mw/2,mw].forEach(d=>{if(Math.abs(t-(fx+d))<.6)gl('v',t,q?Math.min(q.y,fy):0,q?Math.max(q.y+bh(q),fy+mh):H)}));ty.forEach(([t,q])=>[0,mh/2,mh].forEach(d=>{if(Math.abs(t-(fy+d))<.6)gl('h',t,q?Math.min(q.x,fx):0,q?Math.max(q.x+q.w,fx+mw):W)}));
const n=nb(fx,fy),mid=(a1,a2,b1,b2)=>(Math.max(a1,b1)+Math.min(a2,b2))/2;
if(n.L){const g=fx-(n.L.x+n.L.w),yy=mid(n.L.y,n.L.y+bh(n.L),fy,fy+mh);if(g>.5){gl('h',yy,n.L.x+n.L.w,fx,eqx);lb(n.L.x+n.L.w+g/2,yy,Math.round(g),eqx)}}
if(n.R){const a=fx+mw,g=n.R.x-a,yy=mid(n.R.y,n.R.y+bh(n.R),fy,fy+mh);if(g>.5){gl('h',yy,a,n.R.x,eqx);lb(a+g/2,yy,Math.round(g),eqx)}}
if(n.T){const a=n.T.y+bh(n.T),g=fy-a,xx=mid(n.T.x,n.T.x+n.T.w,fx,fx+mw);if(g>.5){gl('v',xx,a,fy,eqy);lb(xx,a+g/2,Math.round(g),eqy)}}
if(n.B){const a=fy+mh,g=n.B.y-a,xx=mid(n.B.x,n.B.x+n.B.w,fx,fx+mw);if(g>.5){gl('v',xx,a,n.B.y,eqy);lb(xx,a+g/2,Math.round(g),eqy)}}}
o.x=fx;o.y=fy;const el=$(`.o[data-id="${o.id}"]`);el.style.left=fx+'px';el.style.top=fy+'px';box()},()=>{clrG();if(mv){push();rp()}})}
let wt;$('#cv').addEventListener('wheel',e=>{const o=get();if(cropId&&o&&o.id==cropId){e.preventDefault();o.cz=Math.max(.5,Math.min(4,Math.round((o.cz||1)*(e.deltaY<0?1.06:.94)*100)/100));render();rp();clearTimeout(wt);wt=setTimeout(push,300)}},{passive:false});
/* images */
function addImg(src,m={}){const i=new Image();i.onload=()=>{const iw=i.naturalWidth||256,ih=i.naturalHeight||256,k=Math.max(iw,ih)<200?260/Math.max(iw,ih):Math.min(1,600/iw,400/ih),w=Math.round(iw*k),h=Math.round(ih*k);add({t:'img',src,iw,ih,w,h,x:Math.round((W-w)/2),y:Math.round((H-h)/2),name:m.name||'Image',credit:m.credit||'',link:m.link||''})};i.onerror=()=>toast('Could not read image');i.src=src}
const rd=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
const shrinkURL=(src,max,type)=>new Promise(r=>{const i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height));if(k==1&&src.length<1.5e6)return r(src);const c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*k));c.height=Math.max(1,Math.round(i.height*k));c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL(type||'image/png',.9))};i.onerror=()=>r(src);i.src=src});
async function shrink(b){const u=await rd(b);return /svg/.test(b.type)?u:shrinkURL(u,1600,/png|webp|gif/.test(b.type)?'image/png':'image/jpeg')}
/* assets */
const AC=['All','Wikipedia','PNGs','Icons','Logos','Photos','People','Objects','Textures','Art','Emoji','Avatars'],DEF={All:'star',Wikipedia:'nature',PNGs:'sticker',Icons:'star',Logos:'google',Photos:'nature',People:'portrait',Objects:'object',Textures:'texture',Art:'painting',Emoji:'smile',Avatars:'avatar'};
const tmo=(p,ms=9000)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r('timeout'),ms))]);
const LIC={'material-symbols':'Apache-2.0',bi:'MIT',heroicons:'MIT',carbon:'Apache-2.0',devicon:'MIT',lucide:'ISC',tabler:'MIT',ph:'MIT',mdi:'Apache-2.0',logos:'CC0','simple-icons':'CC0',noto:'Apache-2.0','fluent-emoji':'MIT',twemoji:'CC BY 4.0'};
const ICO=(q,off,n,pre,col)=>tmo(fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=32&start=${off}&prefixes=${pre}`)).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(j=>(j.icons||[]).slice(0,n).map(id=>{const[p,nm]=id.split(':'),u=`https://api.iconify.design/${p}/${nm}.svg`;return{id,thumb:`${u}?${col?'color=%23dddddd&':''}height=96`,full:`${u}?${col?'color=%23ffffff&':''}height=512`,title:nm.replace(/-/g,' '),credit:`${p} · ${LIC[p]||'open source'}`,link:`https://icon-sets.iconify.design/${p}/${nm}/`}}));
const OV=async(q,off,n,ex='')=>{const ps=n>20?Math.ceil(n/2):n,np=Math.ceil(n/ps),p0=Math.floor(off/ps)+1;const rs=await Promise.all(Array.from({length:np},(_,k)=>tmo(fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${ps}&page=${p0+k}&license=cc0,pdm,by,by-sa${ex}`)).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(()=>null)));if(rs.every(r=>!r))throw 0;return rs.flatMap(j=>((j&&j.results)||[]).map(i=>({id:i.id,thumb:i.thumbnail||i.url,full:i.url,thumb2:i.thumbnail,title:i.title||'Untitled',credit:`${i.creator||'Unknown'} · ${(i.license||'').toUpperCase()}${i.license_version?' '+i.license_version:''}`,link:i.foreign_landing_url||i.url})))};
const WM=(q,off,n)=>tmo(fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent('filetype:bitmap '+q)}&gsrlimit=${n}&gsroffset=${off}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200`)).then(r=>r.json()).then(j=>Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>{const ii=p.imageinfo?.[0]||{},m=ii.extmetadata||{};return{id:'wm'+p.pageid,thumb:ii.thumburl,full:ii.thumburl,title:p.title.replace(/^File:/,''),credit:`${(m.Artist?.value||'Wikimedia Commons').replace(/<[^>]+>/g,'').slice(0,40)} · ${m.LicenseShortName?.value||'see source'}`,link:ii.descriptionurl}}).filter(a=>a.thumb));
const DS=['lorelei','notionists','thumbs','shapes'];
const DB=(q,off,n)=>tmo(fetch(`https://api.dicebear.com/9.x/${DS[0]}/svg?seed=x`)).then(r=>{if(!r.ok)throw 0;const s=DS[Math.floor(off/n)%DS.length];return Array.from({length:n},(_,i)=>{const u=`https://api.dicebear.com/9.x/${s}/svg?seed=${encodeURIComponent(q+'-'+(off+i))}`;return{id:'db'+s+(off+i),thumb:u,full:u,title:s,credit:`DiceBear ${s} · CC0`,link:'https://www.dicebear.com/styles/'+s}})});
const ph=(c,s='')=>[(q,o,n)=>OV(q+s,o,n,c),(q,o,n)=>WM(q+s,o,n)];
const SRC={Icons:[(q,o,n)=>ICO(q,o,n,'lucide,tabler,ph,mdi',1)],Logos:[(q,o,n)=>ICO(q,o,n,'logos,simple-icons')],Emoji:[(q,o,n)=>ICO(q,o,n,'noto,fluent-emoji,twemoji')],Photos:ph('&category=photograph'),People:ph('&category=photograph',' people'),Objects:ph('&category=photograph',' object'),Textures:ph('',' texture'),Art:ph('&category=illustration'),PNGs:[(q,o,n)=>OV(q,o,n,'&extension=png'),(q,o,n)=>WM(q+' png',o,n)],Avatars:[DB,(q,o,n)=>ICO('user '+q,o,n,'ph,lucide',1)]};
async function run(c,q,o,n){for(const f of SRC[c]){try{const r=await f(q,o,n);if(r&&r.length)return r.slice(0,n)}catch(e){}}return[]}
SRC.All=[async(q,o,n)=>{const h=Math.ceil(n/2),oo=o/n*h,[a,b]=await Promise.all([run('Photos',q,oo,h),run('Icons',q,oo,n-h)]),r=[];for(let i=0;i<n;i++){if(a[i])r.push(a[i]);if(b[i])r.push(b[i])}return r}];
function resetA(){asset.items=[];asset.pg=0;asset.msg='';asset.busy=0;asset.tk++;asset.tried=0}
async function more(){if(asset.busy)return;const tk=++asset.tk;asset.busy=1;asset.tried=1;asset.msg='';lp();const q=asset.q.trim()||DEF[asset.cat];let r=[];try{r=await run(asset.cat,q,asset.pg*30,30)}catch(e){}
if(tk!=asset.tk)return;const seen=new Set(asset.items.map(a=>a.id));r=r.filter(a=>!seen.has(a.id)).slice(0,30);asset.items.push(...r);if(r.length)asset.pg++;asset.busy=0;if(!r.length)asset.msg=asset.items.length?'No more results.':'No results — try another search or category, or check your connection.';lp()}
const acard=(a,i)=>`<div class="card" data-ai="${i}" title="${esc(a.title)}"><img class="ti" loading="lazy" referrerpolicy="no-referrer" src="${esc(a.thumb)}" onerror="this.style.opacity=.15"><a class="cr" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.credit)}</a></div>`;
async function addAsset(a){if(!a)return;toast('Adding…');for(const u of[a.full,a.thumb2,a.thumb]){if(!u)continue;try{const r=await tmo(fetch(u),15000);if(!r.ok)throw 0;addImg(await shrink(await r.blob()),{name:a.title.slice(0,24),credit:a.credit,link:a.link});return}catch(e){}}toast('Could not load this asset — try another')}
/* brand */
const BK='ws_brand',brand=()=>{try{return Object.assign({colors:['#1a73e8','#a8c7fa','#0842a0','#ffffff','#8b8b90'],grads:[['#1a73e8','#a8c7fa'],['#0a0a0a','#1a73e8']],fonts:[],logos:[]},JSON.parse(localStorage.getItem(BK)||'{}'))}catch(e){return{colors:[],grads:[],fonts:[],logos:[]}}};
const bsave=b=>{try{localStorage.setItem(BK,JSON.stringify(b))}catch(e){toast('Storage is full.',{label:'Free space',fn:openStore})}};
function applyColor(c){const o=get();if(o){o.fill=c;if(o.stops)o.stops[0][1]=c}else{S.bg.c=c;S.bg.g=0}push();all()}
function applyGrad(g){const o=get();if(o){o.g=1;o.fill=g[0];o.c2=g[1];o.stops=null}else{S.bg.c=g[0];S.bg.c2=g[1];S.bg.g=1}push();all()}
function addText(f){const o=add({t:'text',txt:'Add a heading',fs:120,fw:800,font:f||'Inter',fill:'#ffffff',al:'left',ls:0,lh:1.1,w:fitW('Add a heading',120,800,f||'Inter'),h:168,name:'Heading'});if(o&&o.t=='text')startEdit(o.id,true);return o}
function applyFont(f){const o=get();if(o&&o.t=='text'){o.font=f;push();all()}else addText(f)}
async function brandLogo(src){const b=brand();b.logos.push(await shrinkURL(src,600));bsave(b);toast('Saved to Brand');if(tab=='brand')lp()}
$('#fb').onchange=async e=>{for(const f of e.target.files)await brandLogo(await rd(f));e.target.value=''};
/* tabs & palette */
function setTab(t){tab=t;document.body.classList.remove('mp');$('#rail').querySelectorAll('.b').forEach(x=>x.classList.toggle('on',x.dataset.tab==t));lp()}
function cmds(){const need=f=>()=>{const o=get();o?f(o):toast('Select an object first')},P=f=>need(o=>{f(o);push();all()});return[
['Add text','type',()=>addText(),'heading title'],['Add image','image-plus',()=>$('#fi').click(),'upload photo'],
...Object.keys(SH).map(k=>['Add shape: '+k,'shapes',()=>add({...SH[k],name:k}),'shape']),
...Object.entries(LIGHTS).map(([k,l])=>['Add light: '+l.n,l.i,()=>addLight(k),'light dark shadow sun lighting']),
['Open templates','layout-template',()=>setTab('templates')],['Open photos','search',()=>setTab('assets'),'assets search icons logos emoji photos'],['Open effects','sparkles',()=>setTab('effects')],['Open brand','palette',()=>setTab('brand'),'colors fonts logos'],['Open layers','layers',()=>setTab('layers')],['Open shapes','shapes',()=>setTab('elements'),'elements'],['Open text','type',()=>setTab('text')],['Open background','image',()=>setTab('background'),'backdrop color gradient'],
['Export','download',()=>$('#exp').click(),'download png jpg pdf'],['Save as template','bookmark-plus',()=>$('#savetpl').click()],['Import project JSON','folder-input',()=>$('#impj').click()],
['Duplicate','copy',need(()=>dup())],['Delete','trash-2',need(()=>del())],
['Bring forward','arrow-up',P(o=>zord(o,'fwd'))],['Send backward','arrow-down',P(o=>zord(o,'bwd'))],['Bring to front','arrow-up-to-line',P(o=>zord(o,'front'))],['Send to back','arrow-down-to-line',P(o=>zord(o,'back'))],
['Lock / unlock','lock',P(o=>o.lock=!o.lock)],['Hide','eye-off',need(o=>{o.hide=true;sel=null;push();all()})],['Flip horizontal','flip-horizontal-2',P(o=>o.fl=(o.fl||1)*-1)],['Flip vertical','flip-vertical-2',P(o=>o.fv=(o.fv||1)*-1)],['Rotate 90°','rotate-cw',P(rot90)],
['Replace image','image-up',need(o=>o.t=='img'?replaceImg(o):toast('Select an image first'))],['Crop image','crop',need(o=>o.t=='img'?setCrop(o):toast('Select an image first'))],
['Zoom in','zoom-in',()=>setZ(zoom+.1)],['Zoom out','zoom-out',()=>setZ(zoom-.1)],['Zoom 100%','scan',()=>setZ(1)],['Fit canvas','maximize',fit,'zoom'],['Toggle snapping','magnet',()=>$('#sn').click()],['Undo','undo-2',undo],['Redo','redo-2',redo],['Clear canvas','eraser',clearAll],['Select all','square-dashed-mouse-pointer',selAll,'multi group'],['Align & distribute selection','align-center-horizontal',()=>{if(ms.length<2)return toast('Shift-click or Ctrl+A to select several objects');menu($('#ws'),groupItems(ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean)))},'align distribute space'],['Copy','clipboard-copy',copyO],['Paste','clipboard-paste',pasteO],['Group selection','group',grp,'combine'],['Ungroup','ungroup',ungrp,'split'],['Edit text','pencil',()=>{const o=get();o&&o.t=='text'?startEdit(o.id,true):toast('Select a text layer first')},'type rename words'],['New design','file-plus',newDesign,'blank reset start over'],['Storage','storage',openStore,'free space clear cache backup full']]}
let kpI=0,kpL=[];const kpOpen=()=>$('#kp').style.display=='flex';
function openKP(){$('#kp').style.display='flex';$('#kq').value='';kpF();$('#kq').focus()}
function closeKP(){$('#kp').style.display='none'}
function kpF(){const q=$('#kq').value.toLowerCase().split(/\s+/).filter(Boolean);kpL=cmds().filter(c=>q.every(w=>(c[0]+' '+(c[3]||'')).toLowerCase().includes(w)));kpI=0;kpR()}
function kpR(){const l=$('#kl');l.innerHTML=kpL.map((c,i)=>`<div class="ki ${i==kpI?'on':''}" data-ki="${i}">${ic(c[1])}<span>${c[0]}</span></div>`).join('')||'<p class="mu" style="padding:10px">No matches</p>';ICN();const on=l.querySelector('.on');on&&on.scrollIntoView({block:'nearest'});l.querySelectorAll('.ki').forEach(e=>{e.onmouseenter=()=>{kpI=+e.dataset.ki;l.querySelectorAll('.ki').forEach(x=>x.classList.toggle('on',x==e))};e.onclick=()=>kpRun(+e.dataset.ki)})}
function kpRun(i){const c=kpL[i];if(!c)return;closeKP();c[2]()}
$('#kq').oninput=kpF;$('#kq').onkeydown=e=>{if(e.key=='ArrowDown'){e.preventDefault();kpI=Math.min(kpL.length-1,kpI+1);kpR()}else if(e.key=='ArrowUp'){e.preventDefault();kpI=Math.max(0,kpI-1);kpR()}else if(e.key=='Enter'){e.preventDefault();kpRun(kpI)}else if(e.key=='Escape')closeKP()};
$('#kp').onpointerdown=e=>{if(e.target.id=='kp')closeKP()};
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();kpOpen()?closeKP():openKP()}else if(e.key=='Escape'&&!kpOpen()&&cropId){cropId=null;all()}});

let ms=[];
function box(){const o=get(),s=$('#sel');document.querySelectorAll('#sz .msel').forEach(e=>e.remove());ms=ms.filter(id=>S.o.some(q=>q.id==id&&!q.hide));if(!o||o.hide||!ms.includes(o.id)||ms.length<2)ms=[];
if(!o||o.hide){s.style.display='none';ctb();return}
Object.assign(s.style,{display:'block',left:o.x*zoom+'px',top:o.y*zoom+'px',width:o.w*zoom+'px',height:bh(o)*zoom+'px',transform:`rotate(${o.r}deg)`,borderStyle:cropId==o.id?'dashed':'solid'});
s.querySelectorAll('.h').forEach(h=>h.style.display=(o.lock||ms.length>1)?'none':'block');
if(ms.length>1)ms.forEach(id=>{const q=S.o.find(z=>z.id==id);if(!q||q.id==o.id)return;const d=document.createElement('div');d.className='msel';Object.assign(d.style,{left:q.x*zoom+'px',top:q.y*zoom+'px',width:q.w*zoom+'px',height:bh(q)*zoom+'px',transform:`rotate(${q.r}deg)`});$('#sz').appendChild(d)});
ctb()};
let ctbS='';
function ctb(){const o=get(),t=$('#ctb');if(!o||o.hide){t.style.display='none';ctbS='';return}const multi=ms.length>1;
const list=multi?[['dup','copy','Duplicate all'],['del','trash-2','Delete all'],['lk','lock','Lock / unlock all'],['al','align-center-horizontal','Align & distribute']]:TB.filter(b=>b[0]=='ed'?o.t=='text':((b[0]!='cr'&&b[0]!='rp')||o.t=='img'));
const sg=[multi,o.id,o.lock,o.t,cropId==o.id].join();if(sg!=ctbS){ctbS=sg;t.innerHTML=list.map(b=>`<button class="b ${(b[0]=='lk'&&o.lock&&!multi)||(b[0]=='cr'&&cropId==o.id)?'on':''}" data-tb="${b[0]}" data-t="${b[2]}" aria-label="${b[2]}">${ic(b[0]=='lk'&&o.lock&&!multi?'lock-open':b[1])}</button>`).join('');ICN()}
t.style.display='flex';let L,T,R,B;const w=$('#ws').getBoundingClientRect();
if(multi){const g=ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean),c=$('#cv').getBoundingClientRect();L=c.left+Math.min(...g.map(q=>q.x))*zoom;R=c.left+Math.max(...g.map(q=>q.x+q.w))*zoom;T=c.top+Math.min(...g.map(q=>q.y))*zoom;B=c.top+Math.max(...g.map(q=>q.y+bh(q)))*zoom}else{const r=$('#sel').getBoundingClientRect();L=r.left;R=r.right;T=r.top;B=r.bottom}
const tw=t.offsetWidth,th=t.offsetHeight;let x=(L+R)/2-tw/2,y=T-th-(multi?10:42);if(y<w.top+6)y=B+70;x=Math.max(w.left+6,Math.min(x,w.right-tw-6));y=Math.max(w.top+6,Math.min(y,w.bottom-th-60));t.style.left=x+'px';t.style.top=y+'px'};
function groupItems(g){const b=()=>({x1:Math.min(...g.map(q=>q.x)),x2:Math.max(...g.map(q=>q.x+q.w)),y1:Math.min(...g.map(q=>q.y)),y2:Math.max(...g.map(q=>q.y+bh(q)))});
const dist=h=>{if(g.length<3)return toast('Select 3+ objects to distribute');const B=b(),s=[...g].sort((p,q)=>h?p.x-q.x:p.y-q.y),sum=s.reduce((a,q)=>a+(h?q.w:bh(q)),0),gap=((h?B.x2-B.x1:B.y2-B.y1)-sum)/(s.length-1);let p=h?B.x1:B.y1;s.forEach(q=>{if(h)q.x=Math.round(p);else q.y=Math.round(p);p+=(h?q.w:bh(q))+gap})};
return[['align-horizontal-justify-start','Left',()=>{const B=b();g.forEach(q=>q.x=B.x1)}],['align-horizontal-justify-center','Center',()=>{const B=b();g.forEach(q=>q.x=Math.round((B.x1+B.x2)/2-q.w/2))}],['align-horizontal-justify-end','Right',()=>{const B=b();g.forEach(q=>q.x=B.x2-q.w)}],['align-vertical-justify-start','Top',()=>{const B=b();g.forEach(q=>q.y=B.y1)}],['align-vertical-justify-center','Middle',()=>{const B=b();g.forEach(q=>q.y=Math.round((B.y1+B.y2)/2-bh(q)/2))}],['align-vertical-justify-end','Bottom',()=>{const B=b();g.forEach(q=>q.y=B.y2-bh(q))}],['align-horizontal-space-between','Distribute horizontally',()=>dist(1)],['align-vertical-space-between','Distribute vertically',()=>dist(0)]]}
{const _h=$('#ctb').onclick;$('#ctb').onclick=ev=>{const b=ev.target.closest('[data-tb]');if(b&&ms.length>1){ev.stopPropagation();const a=b.dataset.tb,g=ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean);if(a=='dup')dup();else if(a=='del')del();else if(a=='lk'){const v=!g[0].lock;g.forEach(q=>q.lock=v);push();all()}else if(a=='al')menu(b,groupItems(g));return}_h(ev)}}
function dup(){const o=get();if(!o)return;const nw=[];(ms.length>1?[...ms]:[o.id]).forEach(id=>{const q=S.o.find(z=>z.id==id);if(!q)return;const c=JSON.parse(JSON.stringify(q));c.id=uid++;c.x+=30;c.y+=30;c.name+=' copy';S.o.push(c);nw.push(c.id)});sel=nw[nw.length-1];ms=nw.length>1?nw:[];push();all()};
function del(){const o=get();if(!o)return;const ids=ms.length>1?[...ms]:[o.id];S.o=S.o.filter(q=>!ids.includes(q.id));sel=null;ms=[];push();all();toast(ids.length>1?ids.length+' layers deleted':'Layer deleted',{label:'Undo',fn:()=>undo()})};
{const _d=down;down=function(ev,o){if(ev.button)return;
if(ev.shiftKey){let m=ms.length?[...ms]:(sel?[sel]:[]);if(m.includes(o.id))m=m.filter(i=>i!=o.id);else m.push(o.id);ms=m.length>1?m:[];sel=m.length?m[m.length-1]:null;document.body.classList.add('mp');panels();box();return}
if(ms.length>1&&ms.includes(o.id)){sel=o.id;panels();box();const[sx,sy]=pt(ev),st=ms.map(id=>S.o.find(q=>q.id==id)).filter(q=>q&&!q.lock).map(q=>[q,q.x,q.y]);let mv=0;const gb=grpBox(st.map(([q,a,b])=>({...q,x:a,y:b})));drag(ev,e=>{const[x,y]=pt(e);mv=1;let dx=x-sx,dy=y-sy;clrG();if(snap){const r=grpSnap(gb,dx,dy);dx=r[0];dy=r[1]}st.forEach(([q,a,b])=>{q.x=Math.round(a+dx);q.y=Math.round(b+dy);const el=$(`.o[data-id="${q.id}"]`);el&&(el.style.left=q.x+'px',el.style.top=q.y+'px')});box()},()=>{clrG();if(mv){push();rp()}});return}
ms=[];_d(ev,o)}}
function selAll(){const v=S.o.filter(o=>!o.hide);ms=v.length>1?v.map(o=>o.id):[];sel=v.length?v[v.length-1].id:null;panels();box();if(v.length>1)toast(v.length+' objects selected · shift-click to add/remove')}
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='a'&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!kpOpen()){e.preventDefault();selAll()}});

const UP=[],THC={},curS=()=>S;
document.body.insertAdjacentHTML('beforeend','<div id="dlg"><div class="glass"><h4 id="dt"></h4><input type="text" id="dv" autocomplete="off"><div style="display:flex;gap:6px;justify-content:flex-end;margin-top:10px"><button class="b" id="dn">Cancel</button><button class="b pri" id="dk">Save</button></div></div></div>');
function ask(t,d){return new Promise(res=>{const D=$('#dlg'),v=$('#dv');$('#dt').textContent=t;v.value=d;D.style.display='flex';v.focus();v.select();const end=r=>{D.style.display='none';$('#dk').onclick=$('#dn').onclick=v.onkeydown=null;res(r)};$('#dk').onclick=()=>end(v.value.trim()||null);$('#dn').onclick=()=>end(null);v.onkeydown=e=>{if(e.key=='Enter')end(v.value.trim()||null);else if(e.key=='Escape')end(null)}})}
/* history without duplicating image data */
const IMG={},IMR=new Map();let imgN=0;
const hsv=()=>JSON.stringify(Object.assign({},S,{W,H}),(k,v)=>{if((k=='src'||k=='orig')&&typeof v=='string'&&v.length>300&&v.startsWith('data:')){let r=IMR.get(v);if(!r){r='@img:'+(++imgN);IMR.set(v,r);IMG[r]=v}return r}return v});
const hpar=t=>JSON.parse(t,(k,v)=>typeof v=='string'&&v.startsWith('@img:')?IMG[v]:v);
/* menus */
function menuAt(x,y,items){const m=$('#cm');m.innerHTML=items.map((a,i)=>`<button class="b" data-mi="${i}">${ic(a[0])}${a[1]}</button>`).join('');m.style.display='block';ICN();const mw=m.offsetWidth,mh=m.offsetHeight;m.style.left=Math.max(4,Math.min(x,innerWidth-mw-4))+'px';m.style.top=Math.max(4,Math.min(y,innerHeight-mh-4))+'px';m.querySelectorAll('button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const it=items[+b.dataset.mi];m.style.display='none';it[2]();if(!it[3]){push();all()}})}
function menu(b,items){const r=b.getBoundingClientRect();menuAt(r.left,r.bottom+6,items)}
let CB=null;
function copyO(){const o=get();if(!o)return toast('Select an object first');CB=(ms.length>1?ms:[o.id]).map(id=>JSON.parse(JSON.stringify(S.o.find(q=>q.id==id))));toast('Copied')}
function pasteO(){if(!CB)return toast('Nothing copied yet');const ids=[];CB.forEach(c=>{const n={...JSON.parse(JSON.stringify(c)),id:uid++};n.x+=30;n.y+=30;S.o.push(n);ids.push(n.id)});CB=CB.map(c=>({...c,x:c.x+30,y:c.y+30}));sel=ids[ids.length-1];ms=ids.length>1?ids:[];push();all()}
function ctx(ev,o){ev.preventDefault();sel=o.id;if(!ms.includes(o.id))ms=[];panels();box();const g=()=>ms.length>1?ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean):[o];
menuAt(ev.clientX,ev.clientY,[['copy','Duplicate',dup,1],['clipboard-copy','Copy',copyO,1],['clipboard-paste','Paste',pasteO,1],['arrow-up-to-line','Bring to front',()=>g().forEach(q=>zord(q,'front'))],['arrow-up','Bring forward',()=>g().forEach(q=>zord(q,'fwd'))],['arrow-down','Send backward',()=>g().forEach(q=>zord(q,'bwd'))],['arrow-down-to-line','Send to back',()=>g().forEach(q=>zord(q,'back'))],['flip-horizontal-2','Flip horizontal',()=>g().forEach(q=>q.fl=(q.fl||1)*-1)],['lock','Lock / unlock',()=>g().forEach(q=>q.lock=!q.lock)],['eye-off','Hide',()=>{g().forEach(q=>q.hide=true);sel=null;toast('Hidden — show it again in Layers')}],['trash-2','Delete',del,1]])};
/* brand fixes */
applyColor=function(c){const o=get();if(o&&o.t=='img')return toast('Images: use Border color, or pick a text/shape');(ms.length>1?ms.map(id=>S.o.find(q=>q.id==id)):o?[o]:[]).forEach(q=>{q.fill=c;if(q.stops)q.stops[0][1]=c});if(!o){S.bg.c=c;S.bg.g=0;S.bg.t=0}push();all()};
applyGrad=function(g){const o=get();if(o&&o.t=='img')return toast('Gradients apply to text, shapes and the backdrop');(ms.length>1?ms.map(id=>S.o.find(q=>q.id==id)):o?[o]:[]).forEach(q=>{q.g=1;q.fill=g[0];q.c2=g[1];q.stops=null});if(!o){S.bg.c=g[0];S.bg.c2=g[1];S.bg.g=1;S.bg.t=0}push();all()};
/* templates: previews, delete, dialog naming */
const norm=t=>({w:t.w,h:t.h,bg:{...t.bg},o:t.o.map(o=>({id:uid++,x:440,y:230,w:400,h:260,r:0,o:1,rad:0,fill:'#1a73e8',c2:'#4c8df6',g:0,stroke:'#fff',sw:0,fx:'',f:{},fl:1,txt:'',fs:60,fw:700,font:'Inter',ls:0,lh:1.1,al:'left',name:o.t,...o}))});
async function thumb(st){const T=norm(st);await Promise.all(T.o.filter(o=>o.font).map(o=>(document.fonts?document.fonts.load(`${o.fw} 40px '${o.font}'`).catch(()=>0):0)));const c=await drawAll(T),s=document.createElement('canvas');const k=Math.min(1,360/c.width,360/c.height);s.width=Math.round(c.width*k);s.height=Math.round(c.height*k);const y=s.getContext('2d');if(T.bg.t){for(let a=0;a<s.width;a+=12)for(let b=0;b<s.height;b+=12){y.fillStyle=(a+b)/12%2?'#d5d7dc':'#fff';y.fillRect(a,b,12,12)}}y.drawImage(c,0,0,s.width,s.height);return s.toDataURL('image/jpeg',.8)}
const sty=(d,u)=>{if(d)d.style.background=`url(${u}) center/contain no-repeat #000`};
{const _b=bindL;bindL=function(p){_b(p);
p.querySelectorAll('[data-up]').forEach(e=>e.onclick=()=>addImg(UP[+e.dataset.up],{name:'Upload'}));
p.querySelectorAll('[data-tpl]').forEach(async e=>{try{await STOREP;const k=e.dataset.tpl;sty(e.firstElementChild,THC[k]||(THC[k]=await thumb(TPL[k])))}catch(x){}});
p.querySelectorAll('[data-my]').forEach(async e=>{const i=+e.dataset.my;e.insertAdjacentHTML('beforeend',`<b class="rm" title="Delete template">×</b>`);e.querySelector('.rm').onclick=ev=>{ev.stopPropagation();tplDel(tplGet()[i]).then(lp,()=>toast('Could not delete'))};try{const m=tplGet()[i];sty(e.firstElementChild,m.th||await thumb({...m.s,w:m.w||1280,h:m.h||720}))}catch(x){}})}}
$('#savetpl').onclick=async()=>{const n=await ask('Save as template','My Template');if(!n)return;const st=JSON.parse(sv());let th='';try{th=await thumb({...st,w:W,h:H})}catch(e){}try{await tplEdit(l=>(l.push({n,s:st,th,w:W,h:H}),l));toast('Saved to My Templates');navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>0)}catch(e){toast('Storage full. Template not saved.',{label:'Free space',fn:openStore})}setTab('templates')};
/* shortcuts: copy/paste, multi nudge, undoable nudge, gutter deselect, ctrl+wheel zoom */
const inField=e=>/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&(e.target.type!='range'||!(e.ctrlKey||e.metaKey));
addEventListener('keydown',e=>{if(inField(e))return;const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();if(c&&k=='c'){if(get()){e.preventDefault();copyO()}}else if(k=='escape'){$('#cm').style.display='none'}
else if(k.startsWith('arrow')&&ms.length>1){e.preventDefault();const d=e.shiftKey?10:1;ms.forEach(id=>{const q=S.o.find(z=>z.id==id);if(q&&!q.lock&&q.id!=sel){if(k=='arrowleft')q.x-=d;if(k=='arrowright')q.x+=d;if(k=='arrowup')q.y-=d;if(k=='arrowdown')q.y+=d}});render()}});
addEventListener('keyup',e=>{if(!inField(e)&&e.key.startsWith('Arrow')&&get())push()});
addEventListener('paste',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it){e.preventDefault();readF(it.getAsFile())}else if(CB){e.preventDefault();pasteO()}});
$('#scroll').addEventListener('pointerdown',e=>{if(e.target.id=='scroll'||e.target.id=='sz')startMq(e)});
$('#ws').addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZ(zoom*(e.deltaY<0?1.1:.9))}},{passive:false});
ICN();

(()=>{const s=$('#sel'),D=['nw','n','ne','e','se','s','sw','w'],CUR={nw:'nwse',se:'nwse',ne:'nesw',sw:'nesw',n:'ns',s:'ns',e:'ew',w:'ew'};
s.innerHTML=D.map(d=>`<div class="h ${d.length>1?'cn':'ed'}" data-d="${d}" style="cursor:${CUR[d]}-resize"></div>`).join('')+`<div class="h rot" data-t="Rotate (Shift = 15° steps)">${ic('rotate-cw')}</div>`;
function rs(ev,d){ev.preventDefault();ev.stopPropagation();const o=get();if(!o||o.lock)return;const oh=bh(o),rd=o.r*Math.PI/180,c=Math.cos(rd),sn=Math.sin(rd),cx=o.x+o.w/2,cy=o.y+oh/2,ratio=o.w/Math.max(1,oh),ow=o.w,fs0=o.fs,y0=o.y,oth=S.o.filter(q=>q!==o&&!q.hide&&q.t!='light'),ln=o.t=='line';
drag(ev,e=>{const[px,py]=pt(e),dx=px-cx,dy=py-cy,lx=dx*c+dy*sn,ly=-dx*sn+dy*c;let L=-ow/2,R=ow/2,T=-oh/2,B=oh/2;
if(d.includes('e'))R=lx;if(d.includes('w'))L=lx;if(!ln){if(d.includes('s'))B=ly;if(d.includes('n'))T=ly}
const gs=[];if(snap&&!o.r){const th=8/zoom,tx=[0,W/2,W],ty=[0,H/2,H];oth.forEach(q=>{tx.push(q.x,q.x+q.w/2,q.x+q.w);ty.push(q.y,q.y+bh(q)/2,q.y+bh(q))});const f=(v,tg)=>{for(const t of tg)if(Math.abs(t-v)<th)return t;return null};let t;
if(d.includes('e')&&(t=f(cx+R,tx))!==null){R=t-cx;gs.push(['v',t])}if(d.includes('w')&&(t=f(cx+L,tx))!==null){L=t-cx;gs.push(['v',t])}
if(!ln){if(d.includes('s')&&(t=f(cy+B,ty))!==null){B=t-cy;gs.push(['h',t])}if(d.includes('n')&&(t=f(cy+T,ty))!==null){T=t-cy;gs.push(['h',t])}}}
if(R-L<20){if(d.includes('e'))R=L+20;else L=R-20}if(!ln&&B-T<20){if(d.includes('s'))B=T+20;else T=B-20}
if(((o.t=='img'&&cropId!=o.id)||o.t=='text'?!e.shiftKey:e.shiftKey)&&!ln&&d.length==2){const h=(R-L)/ratio;if(d.includes('n'))T=B-h;else B=T+h}
const w=R-L,mx=(L+R)/2,my=ln?0:(T+B)/2,wx=cx+mx*c-my*sn,wy=cy+mx*sn+my*c;o.w=Math.round(w);if(!ln)o.h=Math.round(B-T);o.x=Math.round(wx-o.w/2);o.y=Math.round(wy-bh(o)/2);
if(o.t=='text'){if(d.length==1&&(d=='n'||d=='s')&&!o.cv)o.fixed=1;if(d.length==2&&!o.fixed)o.fs=Math.max(8,Math.round(fs0*o.h/oh));if(!o.cv){const t0=o.y,h0=o.h;if(fitText(o,true)){if(!o.r&&d.length==1&&(d=='e'||d=='w'))o.y=y0;else if(!o.r&&d.includes('n'))o.y=t0+h0-o.h}}}
RF(()=>{render();clrG();gs.forEach(g=>g[0]=='v'?gl('v',g[1],0,H):gl('h',g[1],0,W))})},()=>{cancelAnimationFrame(_rq);render();clrG();push();rp()})}
s.querySelectorAll('.h:not(.rot)').forEach(h=>h.onpointerdown=ev=>rs(ev,h.dataset.d));
s.querySelector('.rot').onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const o=get();if(!o||o.lock)return;drag(ev,e=>{const[x,y]=pt(e);let a=Math.atan2(y-(o.y+bh(o)/2),x-(o.x+o.w/2))*180/Math.PI-90;a=((a+540)%360)-180;const st=e.shiftKey?15:45,m=((a%st)+st)%st;if(m<4||m>st-4)a=Math.round(a/st)*st;o.r=Math.round(a);RF(render)},()=>{cancelAnimationFrame(_rq);render();push();rp()})};
const _bx=box;box=function(){_bx();const o=get();if(!o||o.hide)return;s.classList.toggle('sm-w',o.w*zoom<90);s.classList.toggle('sm-h',bh(o)*zoom<90);s.classList.toggle('ln',o.t=='line')};
})();
document.addEventListener('mouseover',()=>{const t=$('#tt');if(t.style.display=='block'){t.style.left=Math.max(6,Math.min(parseFloat(t.style.left)||0,innerWidth-t.offsetWidth-6))+'px'}});
setTimeout(()=>{fit();box()},80);

let _rq=0;const RF=f=>{cancelAnimationFrame(_rq);_rq=requestAnimationFrame(f)};
const hx=c=>{let h=String(c||'').replace('#','');if(h.length==3)h=h.replace(/./g,'$&$&');if(!/^[0-9a-f]{6}$/i.test(h))return[0,0,0];const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255].map(v=>+(v/255).toFixed(3))};
const rga=(c,a)=>`rgba(${hx(c).map(v=>Math.round(v*255))},${a})`;
const bgc=o=>o.fxc&&o.fxc!=o.fill?o.fxc:(String(o.fill).toLowerCase()=='#1a73e8'?'#111111':'#1a73e8');
const TXF=[];
{const _ts=tshadow;tshadow=function(o){const t=fi(o),c=fc(o);if(o.fx=='echo')return`${12*t}px ${12*t}px 0 ${rga(c,.5)},${24*t}px ${24*t}px 0 ${rga(c,.25)}`;if(o.fx=='lift')return`0 ${5*t}px ${14*t}px rgba(0,0,0,.45)`;return _ts(o)}}
{const _f=fxf;fxf=function(o){const r=_f(o);return o.duo?(r+' url(#wsduo'+o.id+')').trim():r}}
{const _u=updDefs;updDefs=function(){_u();const d=S.o.filter(o=>o.duo&&!o.hide).map(o=>{const a=hx(o.duo[0]),b=hx(o.duo[1]);return`<filter id="wsduo${o.id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${a[0]} ${b[0]}"/><feFuncG type="table" tableValues="${a[1]} ${b[1]}"/><feFuncB type="table" tableValues="${a[2]} ${b[2]}"/></feComponentTransfer></filter>`}).join('');if(d)$('#fxdefs').insertAdjacentHTML('beforeend',d)}}
{const _r=render;render=function(){_r();S.o.forEach(o=>{if(o.hide)return;const e=$(`.o[data-id="${o.id}"]`);if(!e)return;
if(o.t=='text'){if(o.it)e.style.fontStyle='italic';if(o.fx=='hollow'){e.style.background='none';e.style.color='transparent';e.style.webkitTextStroke=3*fi(o)+'px '+o.fill}
else if(o.fx=='box'){e.style.background=bgc(o);e.style.webkitBackgroundClip='border-box';e.style.color=o.fill;e.style.borderRadius='14px'}}
else if(o.t=='img'){if(o.cp)e.style.clipPath=o.cp;if(o.vg&&o.iw){const v=document.createElement('div');v.style.cssText=`position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,${o.vg}) 100%)`;e.appendChild(v)}}})}}
function polyPts(cp){const m=String(cp||'').match(/polygon\((.*)\)/);return m?m[1].split(',').map(p=>p.trim().split(/\s+/).map(v=>parseFloat(v)/100)).filter(p=>p.length==2&&p.every(isFinite)):[]}
function polyPath(x,o){polyPts(o.cp).forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*o.w,b*o.h));x.closePath()}
function MK(x,o){x.beginPath();if(o.cp){polyPath(x,o)}else x.roundRect(0,0,o.w,o.h,o.rc||o.rad)}
function VG(x,o){if(!o.vg)return;x.save();x.filter='none';x.shadowColor='transparent';x.translate(o.w/2,o.h/2);x.scale(1,o.h/o.w);const r=o.w/2*Math.SQRT2,g=x.createRadialGradient(0,0,r*.45,0,0,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${o.vg})`);x.fillStyle=g;x.fillRect(-o.w/2,-o.w/2,o.w,o.w);x.restore()}
function polyDom(e,o){const k=document.createElement('div'),glass=o.fx=='glass';
 k.style.cssText=`position:absolute;inset:0;clip-path:${o.cp};pointer-events:auto`;k.style.background=e.style.background;
 if(glass){k.style.backdropFilter='blur(14px)';e.style.backdropFilter='';e.style.border=''}e.style.background='none';e.style.pointerEvents='none';
 if(o.sw){const p=polyPts(o.cp).map(([a,b])=>a*o.w+','+b*o.h).join(' ');k.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${o.w} ${o.h}" preserveAspectRatio="none" style="display:block"><polygon points="${p}" fill="none" stroke="${esc(o.stroke)}" stroke-width="${o.sw*2}"/></svg>`}
 e.appendChild(k);e.style.filter=(e.style.filter+' '+imgfx(o)).trim()}
/* canvas sizes */
const PRE=[['YouTube',1280,720],['Full HD',1920,1080],['Square',1080,1080],['Story',1080,1920],['Facebook',1200,630],['Banner',1500,500]];
function setCanvas(w,h){W=w;H=h;const c=$('#cv');c.style.width=w+'px';c.style.height=h+'px';fit();push();all();toast(w+' × '+h,{label:'Undo',fn:()=>undo()})}
/* custom aspect ratio: "16:9", "2.35", "800x600", or taken from an image */
function parseSize(t){const m=String(t).trim().match(/^(\d+(?:\.\d+)?)(?:\s*([:\/x×*])\s*(\d+(?:\.\d+)?))?$/i);if(!m)return null;const a=+m[1],b=m[3]?+m[3]:1;if(!(a>0&&b>0))return null;
 let w,h;if(m[2]&&!/[:\/]/.test(m[2])&&a>=100&&b>=100){w=a;h=b}else{const long=Math.max(W,H),r=a/b;w=r>=1?long:long*r;h=r>=1?long/r:long}
 w=Math.round(w);h=Math.round(h);return w>=16&&h>=16&&w<=8000&&h<=8000?[w,h]:null}
function applySize(t){if(!String(t).trim())return;const s=parseSize(t);if(!s)return toast('Try 16:9 or 800×600 (16 to 8000 px)');if(s[0]!=W||s[1]!=H)setCanvas(...s)}
function sizeFromImage(f){if(!f)return;const u=URL.createObjectURL(f),i=new Image(),bad=()=>{URL.revokeObjectURL(u);toast('Could not read that image')};
 i.onload=()=>{let w=i.naturalWidth,h=i.naturalHeight;if(!w||!h)return bad();const long=Math.max(w,h),k=long>4096?4096/long:long<600?1080/long:1;w=Math.round(w*k);h=Math.round(h*k);URL.revokeObjectURL(u);if(w<16||h<16)return toast('That image is too narrow');setCanvas(w,h)};i.onerror=bad;i.src=u}
/* panels: sizes, italic, masks, duotone, vignette */
{const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp');
if(!o){p.insertAdjacentHTML('afterbegin',`<h4 style="margin-top:0">${ic('ruler')} Canvas size</h4><div class="g2">${PRE.map((s,i)=>`<button class="b ${s[1]==W&&s[2]==H?'on':''}" data-pre="${i}" style="flex-direction:column;gap:2px"><b>${s[0]}</b><span class="mu">${s[1]}×${s[2]}</span></button>`).join('')}</div><div class="cz"><input type="text" id="cz" placeholder="16:9 or 800×600" aria-label="Aspect ratio or size" autocomplete="off"><button class="b" id="czi" data-t="Match an image" aria-label="Match an image">${ic('image-up')}</button><input type="file" id="czf" accept="image/*" hidden></div>`);ICN();const z=p.querySelector('#cz'),zf=p.querySelector('#czf');z.onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();applySize(z.value)}};z.onchange=()=>applySize(z.value);p.querySelector('#czi').onclick=()=>zf.click();zf.onchange=()=>sizeFromImage(zf.files[0]);p.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{const s=PRE[+b.dataset.pre];setCanvas(s[1],s[2])});return}
const st=[...p.querySelectorAll('h4')].find(h=>/State/.test(h.textContent));if(!st)return;let h='';
if(o.t=='text')h=`<div class="seg"><button class="b ${o.it?'on':''}" data-it>${ic('italic')}Italic</button></div>`;
if(o.t=='img'){const M=['none','circle','rounded','star','hex','triangle'],cur=o.cp?(M.find(k=>SH[k]&&SH[k].cp==o.cp)||''):o.rad>=999?'circle':o.rad==48?'rounded':!o.rad?'none':'';
h=`<h4>${ic('shapes')} Mask</h4><div class="seg">${M.map(k=>`<button class="b ${k==cur?'on':''}" data-mk="${k}">${k}</button>`).join('')}</div><h4>${ic('contrast')} Duotone &amp; vignette</h4><div style="display:flex;gap:8px;align-items:center"><button class="b ${o.duo?'on':''}" data-du>${ic('droplets')}Duotone</button>${o.duo?`<input type="color" data-dc="0" value="${o.duo[0]}"><input type="color" data-dc="1" value="${o.duo[1]}">`:''}</div><label class="r">Vignette<input type="range" min="0" max="1" step=".05" value="${o.vg||0}" data-vg><span>${o.vg||0}</span></label>`}
st.insertAdjacentHTML('beforebegin',h);ICN();
p.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>{o.it=!o.it;push();all()});
p.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{const k=b.dataset.mk;o.cp=null;o.rc=null;o.rad=0;if(k=='circle')o.rad=9999;else if(k=='rounded')o.rad=48;else if(k!='none')o.cp=SH[k].cp;push();all()});
const du=p.querySelector('[data-du]');if(du)du.onclick=()=>{o.duo=o.duo?null:['#0a0a0a','#4c8df6'];push();all()};
p.querySelectorAll('[data-dc]').forEach(i=>{i.oninput=()=>{o.duo[+i.dataset.dc]=i.value;render()};i.onchange=()=>push()});
const vg=p.querySelector('[data-vg]');if(vg){vg.oninput=()=>{o.vg=+vg.value;vg.nextElementSibling.textContent=vg.value;render()};vg.onchange=()=>push()}}}
/* live size/angle readout */
{const s=$('#sel');s.insertAdjacentHTML('beforeend','<div class="rdo"></div>');s.addEventListener('pointerdown',e=>{if(e.target.closest('.h'))document.body.classList.add('dr')},true);addEventListener('pointerup',()=>document.body.classList.remove('dr'));addEventListener('pointercancel',()=>document.body.classList.remove('dr'));
const _b=box;box=function(){_b();const o=get(),r=s.querySelector('.rdo');if(!o||o.hide||!r)return;r.textContent=`${o.w} × ${bh(o)}  ·  ${o.r}°`;r.style.transform=`translateX(-50%) rotate(${-o.r}deg)`}}
/* autosave */
let _st=0,_wn=0;
const writeAuto=()=>{const a={S,W,H,t:Date.now()};return IDB?STORE.put('auto',a):new Promise(r=>{localStorage.setItem('ws_auto',JSON.stringify(a));r()})};
const autoFail=()=>{svs('Not saved');if(!_wn){_wn=1;toast('Autosave paused: storage is full.',{label:'Free space',fn:openStore})}};
const sched=()=>{if(!READY)return;clearTimeout(_st);svs('Saving…');_st=setTimeout(()=>writeAuto().then(()=>{_wn=0;svs('Saved')},autoFail),900)};
/* init + restore last session */
S={o:[],bg:{c:'#0a0a0a',c2:'#0a0a0a',g:0,a:135}};hist=[hsv()];
async function loadStore(){
 const old=lsJ('ws_tpl'),oa=lsJ('ws_auto');let a=null;
 try{await tplAdd(Array.isArray(old)?old:[]);if(old)localStorage.removeItem('ws_tpl');
  a=await STORE.get('auto');if(oa&&(!a||(oa.t||0)>(a.t||0))){a=oa;await STORE.put('auto',oa)}if(oa)localStorage.removeItem('ws_auto')}
 catch(e){IDB=false;TPLS=Array.isArray(old)?old:[];a=a||oa}
 const untouched=!S.o.length&&hist.length<2;READY=true;setTimeout(storeDone,0);
 if(untouched&&a&&a.S&&a.S.o&&a.S.o.length){W=a.W||W;H=a.H||H;const c=$('#cv');c.style.width=W+'px';c.style.height=H+'px';S=a.S;uid=Math.max(0,...S.o.map(o=>o.id||0))+1;hist=[hsv()];fut=[];sel=null;all();fit();toast('Restored your last session',{label:'New design',fn:newDesign})}
 else if(!untouched)sched();
 if(tab=='templates')lp()}
rp();

let CELL=12;
const MC=document.createElement('canvas').getContext('2d');
function arc(o){MC.font=`${o.it?'italic ':''}${o.fw} ${o.fs}px '${o.font}'`;try{MC.letterSpacing=o.ls+'px'}catch(e){}const ch=[...o.txt.replace(/\n/g,' ')],ws=ch.map(c=>MC.measureText(c).width),L=ws.reduce((a,b)=>a+b,0)||1,th=Math.max(.05,Math.abs(o.cv)/100*Math.PI),R=L/th,sg=o.cv>0?1:-1,cx=o.w/2,cy=o.h/2+sg*R;let s=0;return ch.map((c,i)=>{const m=s+ws[i]/2;s+=ws[i];const p=(m-L/2)/R;return{ch:c,x:cx+R*Math.sin(p),y:cy-sg*R*Math.cos(p),a:sg*p}})}
const TD=(x,o,l,px,y,fs)=>{const k=o.fx,t=fi(o),c=o.fxc||o.fill;
if(k=='hollow'){x.save();x.lineWidth=3*t;x.lineJoin='round';x.strokeStyle=fs;x.strokeText(l,px,y);x.restore();return}
if(k=='splice'&&!o.cv){x.save();x.lineWidth=3;x.lineJoin='round';x.strokeStyle=c;x.strokeText(l,px+10*t,y+10*t);x.restore()}
if(k=='echo')[[24,.25],[12,.5]].forEach(([d,a])=>{x.save();x.globalAlpha*=a;x.fillStyle=c;x.fillText(l,px+d*t,y+d*t);x.restore()});
if(k=='lift'){x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=14*t;x.shadowOffsetY=5*t;x.fillText(l,px,y);x.restore();return}
x.fillText(l,px,y)};
function TX(x,o,l,px,y,i,fs){if(o.fx=='box'&&i==0){x.save();x.shadowColor='transparent';x.fillStyle=bgc(o);x.beginPath();x.roundRect(0,0,o.w,o.h,14);x.fill();x.restore()}
if(!o.cv){TD(x,o,l,px,y,fs);return}if(i)return;x.save();x.textAlign='center';x.textBaseline='middle';try{x.letterSpacing='0px'}catch(e){}x.fillStyle=o.fill;arc(o).forEach(q=>{x.save();x.translate(q.x,q.y);x.rotate(q.a);TD(x,o,q.ch,0,0,o.fill);x.restore()});x.restore()};
{const _fm=fxmask;fxmask=function(x,o){_fm(x,o);if(o.fe&&o.t=='img'){x.save();x.filter='none';x.shadowColor='transparent';x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.translate(o.w/2,o.h/2);x.scale(1,o.h/o.w);const r=o.w/2,g=x.createRadialGradient(0,0,r*(1-o.fe),0,0,r);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-o.w/2,-o.w/2,o.w,o.w);x.restore()}}}
{const _r=render;render=function(){_r();S.o.forEach(o=>{if(o.hide)return;const e=$(`.o[data-id="${o.id}"]`);if(!e)return;
if(o.t=='text'){if(o.fx=='splice'&&!o.cv){e.classList.add('sp');e.dataset.txt=o.txt;e.style.setProperty('--sc',fc(o));e.style.setProperty('--so',10*fi(o)+'px')}
if(o.cv){e.textContent='';e.style.webkitBackgroundClip='border-box';e.style.background=o.fx=='box'?bgc(o):'none';if(o.fx!='hollow')e.style.color=o.fill;arc(o).forEach(q=>{const s=document.createElement('span');s.textContent=q.ch;s.style.cssText=`position:absolute;left:${q.x}px;top:${q.y}px;letter-spacing:0;white-space:pre;transform:translate(-50%,-50%) rotate(${q.a}rad)`;e.appendChild(s)})}}
if(o.rc&&['rect','glass','img'].includes(o.t))e.style.borderRadius=o.rc.map(v=>v+'px').join(' ');
if(o.t=='img'&&o.fe&&o.fx!='scan'&&o.fx!='grain')e.style.webkitMaskImage=e.style.maskImage=`radial-gradient(ellipse closest-side at 50% 50%,#000 ${(1-o.fe)*100}%,transparent 100%)`})}}
if(document.fonts)document.fonts.addEventListener('loadingdone',()=>RF(render));
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.p=='rad'){const o=get();if(o)o.rc=null}},true);
/* pixelate / halftone (baked into the image, undoable) */
async function bake(o,kind,n){const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=o.src});if(!im)return toast('Could not read image');
const k=Math.min(1,1600/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');let png=1;
if(kind=='px'){const s=document.createElement('canvas');s.width=Math.max(1,Math.round(w/n));s.height=Math.max(1,Math.round(h/n));s.getContext('2d').drawImage(im,0,0,s.width,s.height);x.imageSmoothingEnabled=false;x.drawImage(s,0,0,w,h)}
else{png=0;x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data;x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';for(let y=0;y<h;y+=n)for(let a=0;a<w;a+=n){let L=0,m=0;for(let yy=y;yy<Math.min(h,y+n);yy+=2)for(let xx=a;xx<Math.min(w,a+n);xx+=2){const i=(yy*w+xx)*4,al=d[i+3]/255;L+=(.299*d[i]+.587*d[i+1]+.114*d[i+2])*al+255*(1-al);m++}L/=m*255;const r=n*.55*Math.sqrt(1-L);if(r>.3){x.beginPath();x.arc(a+n/2,y+n/2,r,0,7);x.fill()}}}
o.src=c.toDataURL(png?'image/png':'image/jpeg',.92);o.iw=w;o.ih=h;push();all();toast(kind=='px'?'Pixelated':'Halftone applied')}
/* grouping */
function grp(){if(ms.length<2)return toast('Select 2+ objects first (Shift-click or Ctrl+A)');const g=uid++;ms.forEach(id=>{const q=S.o.find(z=>z.id==id);if(q)q.gid=g});push();all();toast('Grouped')}
function ungrp(){const o=get();if(!o||!o.gid)return toast('Not a group');const g=o.gid;S.o.forEach(q=>{if(q.gid==g)delete q.gid});ms=[];push();all();toast('Ungrouped')}
{const _d=down;down=function(ev,o){if(o.gid&&!ev.shiftKey&&!ev.button){const g=S.o.filter(q=>q.gid==o.gid&&!q.hide);if(g.length>1){ms=g.map(q=>q.id);sel=o.id;document.body.classList.add('mp')}}_d(ev,o)}}
const regid=n=>{const m={};let ch=0;S.o.slice(n).forEach(q=>{if(q.gid){m[q.gid]=m[q.gid]||uid++;q.gid=m[q.gid];ch=1}});if(ch)push()};
{const _u=dup;dup=function(){const n=S.o.length;_u();regid(n)};const _p=pasteO;pasteO=function(){const n=S.o.length;_p();regid(n)}}
{const _c=ctb;ctb=function(){_c();const t=$('#ctb'),o=get();if(!o||o.hide)return;const ids=ms.length>1?ms:[o.id],gs=ids.map(id=>(S.o.find(q=>q.id==id)||{}).gid),same=gs[0]&&gs.every(g=>g==gs[0]),need=ids.length>1?(same?'ug':'gp'):(o.gid?'ug':'');
t.querySelectorAll('[data-tb=gp],[data-tb=ug]').forEach(b=>{if(b.dataset.tb!=need)b.remove()});if(need&&!t.querySelector(`[data-tb=${need}]`)){t.insertAdjacentHTML('beforeend',`<button class="b" data-tb="${need}" data-t="${need=='gp'?'Group (Ctrl+G)':'Ungroup (Ctrl+Shift+G)'}">${ic(need=='gp'?'group':'ungroup')}</button>`);ICN()}}}
$('#ctb').addEventListener('click',e=>{const b=e.target.closest('[data-tb=gp],[data-tb=ug]');if(!b)return;e.stopImmediatePropagation();e.stopPropagation();b.dataset.tb=='gp'?grp():ungrp()},true);
addEventListener('keydown',e=>{if(inField(e)||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!='g')return;e.preventDefault();e.shiftKey?ungrp():grp()});
/* panels */
{const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp');if(!o)return;const st=[...p.querySelectorAll('h4')].find(h=>/State/.test(h.textContent));if(!st)return;let h='';
const R=(l,a,min,max,stp,v)=>`<label class="r">${l}<input type="range" min="${min}" max="${max}" step="${stp}" value="${v}" ${a}><span>${v}</span></label>`;
if(o.t=='text')h+=R('Curve','data-cv',-100,100,1,o.cv||0);
if(o.t=='img')h+=`<h4>${ic('sparkles')} Edge &amp; pixel</h4>`+R('Feather','data-fe',0,1,.05,o.fe||0)+R('Cell size','data-cs',4,40,1,CELL)+`<div class="seg"><button class="b" data-bk="px">${ic('grid-3x3')}Pixelate</button><button class="b" data-bk="ht">${ic('circle-dot')}Halftone</button></div>`;
if(['rect','glass','img'].includes(o.t)){const rc=o.rc||[0,1,2,3].map(()=>Math.min(300,o.rad||0));h+=`<h4>${ic('square')} Corners</h4>`+['TL','TR','BR','BL'].map((l,i)=>R(l,`data-rc="${i}"`,0,300,1,rc[i])).join('')+`<button class="b" data-rcx>${ic('rotate-ccw')}Reset corners</button>`}
if(o.gid)h+=`<button class="b" data-ug style="margin:8px 0">${ic('ungroup')}Ungroup</button>`;
st.insertAdjacentHTML('beforebegin',h);ICN();const q=(s,f)=>p.querySelectorAll(s).forEach(f);
q('[data-cv]',i=>{i.oninput=()=>{o.cv=+i.value;i.nextElementSibling.textContent=i.value;RF(render)};i.onchange=()=>push()});
q('[data-fe]',i=>{i.oninput=()=>{o.fe=+i.value;i.nextElementSibling.textContent=i.value;RF(render)};i.onchange=()=>push()});
q('[data-cs]',i=>i.oninput=()=>{CELL=+i.value;i.nextElementSibling.textContent=i.value});q('[data-bk]',b=>b.onclick=()=>bake(o,b.dataset.bk,CELL));
q('[data-rc]',i=>{i.oninput=()=>{o.rc=o.rc||[0,1,2,3].map(()=>Math.min(300,o.rad||0));o.rc[+i.dataset.rc]=+i.value;i.nextElementSibling.textContent=i.value;RF(render)};i.onchange=()=>push()});
q('[data-rcx]',b=>b.onclick=()=>{o.rc=null;push();all()});q('[data-ug]',b=>b.onclick=ungrp)}}
all();lp();fit();

{const T=['blue','classic'],N={blue:'Blue theme',classic:'Classic theme'},C={blue:'#111318',classic:'#060606'};let t=null;try{t=localStorage.getItem('ws_theme2')}catch(e){}if(!T.includes(t))t='blue';
const use=()=>{document.documentElement.dataset.theme=t;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=C[t]};use();
$('#exp').insertAdjacentHTML('beforebegin',`<button class="b" id="thm" data-t="Switch theme" aria-label="Switch theme">${ic('palette')}</button>`);
$('#thm').onclick=()=>{t=T[(T.indexOf(t)+1)%T.length];use();try{localStorage.setItem('ws_theme2',t)}catch(e){}toast(N[t])}};

/* === Live Replace + Effects Studio + Command Palette (patch) === */
(()=>{
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const css=document.createElement('style');css.textContent=`
#swb{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--gl);border:1px solid var(--gb);color:var(--tx);font-size:12px;line-height:1.4;position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:9000;max-width:92vw;box-shadow:0 8px 30px rgba(0,0,0,.5)}
#swb a{color:var(--ac3);text-decoration:underline;cursor:pointer}
/* effects studio */
#fxb{position:sticky;top:-8px;z-index:4;display:flex;align-items:center;gap:6px;padding:7px 9px;margin:-2px 0 8px;border-radius:10px;background:var(--gl);border:1px solid var(--gb);font-size:11.5px;box-shadow:0 6px 18px rgba(0,0,0,.4)}
#fxb span{flex:1}#fxb .b{padding:4px 10px}
.fxh{display:flex;align-items:baseline;gap:8px;margin:0 0 8px}.fxh b{font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fxh small{opacity:.55;font-size:11px}
.fxt{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:8px}.fxt .b{flex-direction:column;justify-content:center;gap:2px;padding:6px 2px;font-size:10px;text-align:center}.fxt .b svg{width:15px;height:15px}.fxt .b[disabled]{opacity:.35;pointer-events:none}
.fxsv{display:flex;gap:6px;margin-bottom:8px}.fxsv input{flex:1;min-width:0}
.fxs,.fxsv input{padding:7px 10px;border-radius:9px;border:1px solid var(--gb);background:rgba(255,255,255,.05);color:inherit;font:inherit;font-size:12px}.fxs{width:100%;margin:8px 0 2px}
.fxsec2{margin:12px 0 5px;font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;opacity:.65;display:flex;gap:6px;align-items:baseline}.fxsec2 small{text-transform:none;letter-spacing:0;opacity:.7}
.fxg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.fxk{position:relative;border-radius:10px;border:1px solid var(--gb);background:var(--bg);cursor:pointer;padding:0;overflow:hidden;color:inherit;display:flex;flex-direction:column;align-items:center;transition:.14s;font:inherit}
.fxk:hover{border-color:var(--ac2);transform:translateY(-1px)}.fxk.on{border-color:var(--ac);box-shadow:0 0 0 1px var(--ac) inset}.fxk.dis{opacity:.3}
.fxk .sm{height:52px;width:100%;display:grid;place-items:center;background:#16161b}.fxk .sm span{font:800 25px/1.1 Inter,system-ui,sans-serif;color:#fff}
.fxk em{font-style:normal;font-size:10px;padding:4px 3px;opacity:.85;width:100%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxk i.n{position:absolute;top:3px;right:3px;background:var(--ac);color:var(--onac);border-radius:8px;font:700 9px/1 Inter,sans-serif;padding:2px 5px;font-style:normal}
.fxlk{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:thin}.fxlk .fxk{flex:0 0 84px}
.fxk .x{position:absolute;top:2px;left:4px;font-size:10px;opacity:.7;display:none;z-index:2;padding:1px 3px;background:rgba(0,0,0,.6);border-radius:5px}.fxk:hover .x{display:block}
.fxr{display:grid;grid-template-columns:minmax(60px,1fr) 26px minmax(70px,1.3fr) 20px;gap:7px;align-items:center;font-size:12px;margin:4px 0;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.05)}
.fxr input[type=color]{width:26px;height:22px;padding:0;border:0;background:none;cursor:pointer}.fxr input[type=range]{width:100%}.fxr button{background:none;border:0;color:var(--ac3);cursor:pointer;font-size:13px}
.fxm{display:flex;align-items:center;gap:8px;font-size:11px;opacity:.85;margin-top:6px}.fxm input{flex:1}
.fxe{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:30px 12px;opacity:.7;font-size:12px}.fxe svg{width:28px;height:28px}.fxe b{font-size:14px}
/* command palette */
#kpb{width:min(640px,94vw)!important;max-height:70vh!important}
#kctx{font-size:11px;opacity:.6;padding:7px 4px 0}
.ki{gap:11px!important}.ki .ico{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.07);flex:none}.ki .ico svg{width:15px;height:15px}
.ki .kl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ki mark{background:none;color:var(--ac3);font-weight:700}
.ki.dis{opacity:.42}.ki .kb{font-size:10px;opacity:.55;padding:2px 7px;border-radius:6px;background:rgba(255,255,255,.07);white-space:nowrap}
.ki kbd{font:600 10px Inter,sans-serif;opacity:.7;padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12)}
.kh{font-size:10px;letter-spacing:.09em;text-transform:uppercase;opacity:.5;padding:9px 10px 3px}
#kfoot{display:flex;gap:14px;flex-wrap:wrap;font-size:10.5px;opacity:.55;padding:8px 6px 0;border-top:1px solid var(--gb);margin-top:6px}
/* v3: clickable, gap-free, icon-based */
#swb[hidden],#fxb[hidden]{display:none!important}
#swb{top:64px;gap:12px;padding:10px 12px 10px 14px;border-radius:14px;font-size:13px;background:var(--gl);align-items:center}
#swb>span,#fxb>span{flex:1}
#swb svg,#fxb svg{width:17px;height:17px;flex:none}
#swb .b,#fxb .b{min-height:38px;padding:8px 14px;font-weight:600}
.btn-ok{background:var(--ac)!important;border-color:var(--ac)!important;color:var(--onac)!important}
#fxb{padding:8px 10px;gap:8px;font-size:12.5px}
.fxh b{font-size:15px}
.fxt{gap:6px}.fxt .b{min-height:54px;font-size:11px;border-radius:12px}.fxt .b svg{width:18px;height:18px}
.fxg,.fxlk{display:flex;flex-wrap:wrap;gap:6px;overflow:visible;padding:0}
.fxg .fxk{flex:1 1 90px}.fxlk .fxk{flex:1 1 72px}
.fxk{min-height:78px;border-radius:12px}.fxk .sm{height:56px}.fxlk .sm{height:46px}.fxk em{font-size:11px;padding:5px 3px}.fxk em svg{width:11px;height:11px;vertical-align:-1px;margin-right:3px}
.fxk i.n{width:18px;height:18px;display:grid;place-items:center;padding:0;border-radius:50%}.fxk i.n svg{width:11px;height:11px;stroke-width:3}
.fxk .x{width:22px;height:22px;display:none;place-items:center;top:3px;left:3px;padding:0;border-radius:50%;background:rgba(0,0,0,.7)}.fxk:hover .x{display:grid}.fxk .x svg{width:12px;height:12px}
.fxr{min-height:42px;grid-template-columns:minmax(64px,1fr) 30px minmax(80px,1.4fr) 28px;gap:8px;padding:6px 8px}
.fxr input[type=color]{width:30px;height:26px;border-radius:6px}
.fxr button{width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:rgba(255,255,255,.07);color:var(--ac3)}.fxr button:hover{background:var(--acs)}.fxr button svg{width:14px;height:14px}
.fxsw{position:relative;margin:10px 0 2px}.fxsw>svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);width:15px;height:15px;opacity:.55;pointer-events:none}.fxsw .fxs{margin:0;padding:10px 12px 10px 34px}
.fxsec2{margin:14px 0 6px;font-size:11px}
.ki{padding:11px 12px!important}
#kfoot span{display:inline-flex;align-items:center;gap:5px}#kfoot svg{width:12px;height:12px}
`;
document.head.append(css);

/* ================= EFFECTS ENGINE ================= */
const dcol=k=>(window.FXD&&FXD[k]&&FXD[k].dc)||'#ffffff',
dflt=k=>(window.FXD&&FXD[k])?FXD[k].rng[3]:1,
rngOf=k=>(window.FXD&&FXD[k])?FXD[k].rng:[.2,4,.05,1],
hasCol=k=>!(window.FXD&&FXD[k])||FXD[k].dc!==null,
NAMES=Object.fromEntries(FXL.filter(f=>f[0]).map(f=>[f[0],f[2]])),
CATS=[['Glow & Light',['glow','neon','bloom','inner','shine']],['Shadow & Depth',['soft','hard','long','extrude','echo','reflect','bevel']],['Outline',['outline']],['Texture & Glitch',['rgb','glitch','scan','grain','pixel','wave','colorize']]],
B=(n,f)=>({n,list:f.map(([k,c,i])=>({k,c,i}))}),
BUILT=[
 B('Neon Sign',[['neon','#ff2bd6',1.4],['soft','#000000',1]]),
 B('Comic Pop',[['outline','#ffffff',9],['hard','#000000',1.3]]),
 B('Retro 3D',[['extrude','#b3002d',1.4],['outline','#ffffff',3]]),
 B('Glitch',[['rgb',,1.5],['glitch',,1],['scan',,.7]]),
 B('Gold',[['colorize','#ffb000',1],['shine','#ffffff',1.1],['bevel','#fff4c2',1],['soft','#000000',1]]),
 B('Fire',[['neon','#ff5a00',1.8],['glow','#ffd000',.8]]),
 B('Ice',[['colorize','#9fe0ff',1],['shine','#ffffff',1],['glow','#7fd8ff',.9]]),
 B('Vintage',[['colorize','#d4b483',.7],['grain',,1.2],['soft','#000000',.9]]),
 B('Hologram',[['rgb',,1.2],['scan',,.7],['glow','#8a5cff',1]]),
 B('Toxic',[['neon','#7cff00',1.5],['glow','#7cff00',.8]]),
 B('Cutout',[['outline','#ffffff',10],['soft','#000000',1.2]]),
 B('Stone',[['bevel',,1.3],['grain',,.8],['soft','#000000',.9]]),
 B('8-bit',[['pixel',,1.1],['hard','#000000',.8]]),
 B('Mirror floor',[['reflect',,1],['soft','#000000',.7]]),
 B('Dream',[['bloom',,1.4],['glow','#ff9de6',.6]])];
let CUS=LS.get('ws_fxlooks',[]),FXCLIP=null,saveOpen=false,fq='',sess=null,hv=null;
window.setLooks=l=>{CUS=l;LS.set('ws_fxlooks',l)};


const KF=['fx','fxc','fxi','fxs','sw','stroke','t','gl','_fx2'],
snap=o=>JSON.stringify(KF.reduce((a,k)=>(a[k]=o[k],a),{})),
restore=(o,s)=>{const j=JSON.parse(s);KF.forEach(k=>{if(j[k]===undefined)delete o[k];else o[k]=j[k]})},
has=(o,k)=>o.fx==k||(o.fxs||[]).some(e=>e.k==k),
canUse=(o,k)=>o.t!='light'&&!!(window.FXD&&FXD[k]),
hex6=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#ffffff',
msKey=()=>{try{return ms.join(',')}catch(e){return''}},
T=()=>{let l=[];try{if(ms&&ms.length>1)l=ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean)}catch(e){}if(!l.length){const o=get();if(o)l=[o]}return l},
snapAll=l=>{const m={};l.forEach(o=>m[o.id]=snap(o));return m},
restAll=m=>{for(const id in m){const o=S.o.find(q=>q.id==id);if(o)restore(o,m[id])}},
rawList=o=>[...(o.fx?[{k:o.fx,c:o.fxc,i:o.fxi}]:[]),...(o.fxs||[]).map(e=>({...e}))],
ent=(o,k,c,i)=>({k,sz:0,c:c||dcol(k),i:i??dflt(k)}),
stk=o=>{window.fixO&&fixO(o);return rawList(o).map(e=>ent(o,e.k,e.c,e.i))};

function clearFx(o){o.fx='';o.fxs=[];o.fxc=undefined;o.fxi=1;o._fx2=1}
/* outline picks a colour that actually shows against the layer's own fill */
function pickCol(o,k){if(k!='outline')return dcol(k);const c=String(o.fill||'#fff').replace('#','');const h=c.length==3?c.replace(/./g,'$&$&'):c;if(!/^[0-9a-f]{6}$/i.test(h)||o.t=='img')return '#ffffff';const n=parseInt(h,16),L=(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255;return L>.62?'#111111':'#ffffff'}
function toggle(o,k,mode){
 if(window.fixO)fixO(o);o._fx2=1;
 if(!k)return clearFx(o);if(!canUse(o,k))return;
 const h=has(o,k);if(h&&mode=='add')return;if(!h&&mode=='rm')return;
 if(h){
  if(o.fx==k){o.fx='';o.fxc=undefined;o.fxi=1;const e=(o.fxs||[]).shift();if(e){o.fx=e.k;o.fxc=e.c;o.fxi=e.i}}
  else o.fxs=o.fxs.filter(e=>e.k!=k);return}
 if(!o.fx){o.fx=k;o.fxc=pickCol(o,k);o.fxi=dflt(k)}
 else(o.fxs=o.fxs||[]).push({k,c:pickCol(o,k),i:dflt(k)})}
function setByKey(o,k,a,v){
 if(o.fx==k){if(a=='c')o.fxc=v;else o.fxi=v;return}
 const e=(o.fxs||[]).find(q=>q.k==k);if(e){if(a=='c')e.c=v;else e.i=v}}
function applyList(o,list){
 clearFx(o);list=list.filter(e=>canUse(o,e.k));
 list.forEach((e,n)=>{const c=e.c||pickCol(o,e.k),i=e.i??dflt(e.k);if(n==0){o.fx=e.k;o.fxc=c;o.fxi=i}else(o.fxs=o.fxs||[]).push({k:e.k,c,i})})}
function randList(){const pal=['#ff2bd6','#00e5ff','#ffb300','#ff2d55','#7cff00','#8a5cff','#ff5a00','#ffffff'],pk=a=>a[Math.random()*a.length|0],L=[],used=new Set();
 const groups=[['neon','glow','bloom','inner'],['soft','hard','long','extrude','echo'],['bevel','shine','outline'],['rgb','glitch','scan','grain','pixel','wave','colorize']];
 const n=2+(Math.random()*2|0);while(L.length<n){const g=pk(groups),k=pk(g);if(used.has(k))continue;used.add(k);const r=rngOf(k);L.push({k,c:hasCol(k)?pk(pal):undefined,i:k=='outline'?4+(Math.random()*8|0):+(r[3]*(.7+Math.random()*.8)).toFixed(2)})}return L}

/* tiny live samples for tiles */
const nm=x=>String(x.n).replace(/^[^A-Za-z0-9]+/,''),lookList=x=>x.list.map(e=>({k:e.k,c:e.c||dcol(e.k),i:e.i??dflt(e.k)}));

/* ---- session (live preview until Apply) ---- */
const BAR=`${ic('eye')}<span>Preview</span><button class="b btn-ok" id="fxa">${ic('check')}Apply</button><button class="b" id="fxv">${ic('undo-2')}Revert</button>`;
function ensure(l){if(!sess)sess={s:snapAll(l),sel,mk:msKey()}}
function commit(){if(!sess)return;sess=null;push()}
function revert(){if(!sess)return;restAll(sess.s);sess=null;all()}
function wireBar(){const a=$('#fxa'),v=$('#fxv');if(a)a.onclick=()=>{commit();draw();toast('Effects applied')};if(v)v.onclick=()=>{revert();toast('Reverted')}}
function touch(l){ensure(l)}
function act(fn,now){const l=T();if(!l.length)return toast('Select an object first');if(hv){restAll(hv);hv=null}ensure(l);l.forEach(fn);commit();all()}
const _undo=undo;undo=function(){if(sess){revert();return toast('Reverted pending effects')}_undo()};

const _lp=lp;lp=function(){
 if(sess&&(sess.sel!=sel||tab!='effects'||sess.mk!=msKey()))commit();
 const st=$('#lp').scrollTop;_lp();if(tab=='effects'){draw();$('#lp').scrollTop=st}};

function draw(){
 const p=$('#lp'),l=T(),o=l[0];
 if(!o){p.innerHTML=`<h4>${ic('sparkles')} Effects</h4><div class="fxe">${ic('mouse-pointer-click')}<b>Select a layer</b></div>`;ICN();return}
 const L=stk(o),LK=[...CUS.map((c,i)=>({n:c.n,list:c.list,sw:c.sw,stroke:c.stroke,ci:i})),...BUILT];
 let h='';
 if(sess)h+=`<div id="fxb">${BAR}</div>`;
 h+=`<div class="fxh"><b>${esc(String(o.name||o.t))}</b><small>${l.length>1?l.length+' layers selected':L.length+' active'}</small></div>
 <div class="fxt"><button class="b" data-a="rnd" title="Random combination">${ic('dices')}Surprise</button><button class="b" data-a="cp" title="Copy this stack">${ic('copy')}Copy</button><button class="b" data-a="ps" ${FXCLIP?'':'disabled'} title="Paste copied stack">${ic('clipboard-paste')}Paste</button><button class="b" data-a="sv" title="Save as your own look">${ic('bookmark-plus')}Save</button><button class="b" data-a="clr" title="Remove all effects">${ic('ban')}Clear</button></div>`;
 if(saveOpen)h+=`<div class="fxsv"><input id="fxn" maxlength="24" value="My look ${CUS.length+1}"><button class="b on" data-a="svok">Save</button></div>`;
 if(L.length){
  h+=`<div class="fxsec2">Active · ${L.length}</div>`+L.map(e=>`<div class="fxr" data-k="${e.k}"><b>${NAMES[e.k]||e.k}</b>${!hasCol(e.k)?'<span></span>':`<input type="color" data-a="c" value="${hex6(e.c)}" title="Colour">`}<input type="range" data-a="i" min="${rngOf(e.k)[0]}" max="${rngOf(e.k)[1]}" step="${rngOf(e.k)[2]}" value="${e.i}" title="${rngOf(e.k)[4]||FXD[e.k]&&FXD[e.k].unit=='px'?'Size (px)':'Strength'}"><button data-del title="Remove">${ic('x')}</button></div>`).join('')
  +`<label class="fxm">Overall<input type="range" id="fxm" min=".3" max="2.5" step=".05" value="1"><span>strength</span></label>`}
 h+=`<div class="fxsw">${ic('search')}<input class="fxs" id="fxq" placeholder="Search effects" value="${esc(fq)}" autocomplete="off"></div>`;
 h+=`<div class="fxsec2">Looks</div><div class="fxlk">${LK.map((x,i)=>`<button class="fxk" data-lk="${i}" title="${esc(nm(x))}"><div class="sm"><img alt="" src="${fxThumb(lookList(x))}"></div><em>${x.ci!=null?ic('bookmark'):''}${esc(nm(x))}</em>${x.ci!=null?`<span class="x" data-x="${x.ci}" title="Delete look">${ic('x')}</span>`:''}</button>`).join('')}</div>`;
 CATS.forEach(([nm,ks])=>{h+=`<div class="fxsec2">${nm}</div><div class="fxg">`+ks.map(k=>{const on=has(o,k),dis=!l.some(x=>canUse(x,k));return`<button class="fxk ${on?'on':''} ${dis?'dis':''}" data-k="${k}" title="${NAMES[k]}"><div class="sm"><img alt="" src="${fxThumb([{k}])}"></div><em>${NAMES[k]}</em>${on?`<i class="n">${ic('check')}</i>`:''}</button>`}).join('')+'</div>'});
 p.innerHTML=h;ICN();wireBar();

 const pv=fn=>{hv=snapAll(l);try{fn()}catch(e){}render()},unpv=()=>{if(hv){restAll(hv);hv=null;render()}};
 p.querySelectorAll('.fxk[data-k]').forEach(b=>{const k=b.dataset.k,on=has(o,k),m=on?'rm':'add';
  if(!on)b.onmouseenter=()=>{if(l.some(x=>canUse(x,k)))pv(()=>l.forEach(x=>toggle(x,k,'add')))};
  b.onmouseleave=unpv;
  b.onclick=()=>{if(!l.some(x=>canUse(x,k)))return toast('This effect is not available here');act(x=>toggle(x,k,m))}});
 p.querySelectorAll('.fxk[data-lk]').forEach(b=>{const x=LK[+b.dataset.lk],ap=t=>applyList(t,x.list,x.sw,x.stroke);
  b.onmouseenter=()=>pv(()=>l.forEach(ap));b.onmouseleave=unpv;b.onclick=()=>act(ap);
  const d=b.querySelector('[data-x]');if(d)d.onclick=e=>{e.stopPropagation();CUS.splice(+d.dataset.x,1);LS.set('ws_fxlooks',CUS);hv=null;draw();toast('Look deleted')}});
 p.querySelectorAll('.fxr').forEach(r=>{const k=r.dataset.k;
  r.querySelectorAll('input').forEach(inp=>{inp.oninput=()=>{touch(l);l.forEach(x=>setByKey(x,k,inp.dataset.a,inp.dataset.a=='i'?+inp.value:inp.value));render()};inp.onchange=()=>commit()});
  r.querySelector('[data-del]').onclick=()=>act(x=>toggle(x,k,'rm'))});
 let mb=null;const mm=$('#fxm');
 if(mm)mm.oninput=()=>{touch(l);if(!mb)mb=snapAll(l);restAll(mb);const f=+mm.value,cl=(v,k)=>{const r=rngOf(k);return Math.max(r[0],Math.min(r[1],+(v*f).toFixed(2)))};
  l.forEach(x=>{if(x.fx)x.fxi=cl(x.fxi??dflt(x.fx),x.fx);(x.fxs||[]).forEach(e=>e.i=cl(e.i??dflt(e.k),e.k))});render()};
 if(mm)mm.onchange=()=>{commit();draw()};
 const A={
  rnd:()=>{const r=randList();act(x=>applyList(x,r))},
  cp:()=>{const s=rawList(o);if(!s.length)return toast('Nothing to copy yet');FXCLIP={list:s,sw:o.sw,stroke:o.stroke};toast('Effects copied — select another layer and Paste');draw()},
  ps:()=>{if(FXCLIP)act(x=>applyList(x,FXCLIP.list.map(e=>({...e})),FXCLIP.sw,FXCLIP.stroke))},
  sv:()=>{if(!rawList(o).length)return toast('Add an effect first');saveOpen=!saveOpen;draw();const n=$('#fxn');n&&(n.focus(),n.select())},
  svok:()=>{const n=($('#fxn').value||'My look').trim();CUS.unshift({n:n,list:rawList(o).map(e=>({...e})),sw:(o.fx=='outline'||o.fx=='sticker')?o.sw:0,stroke:o.stroke});CUS=CUS.slice(0,24);LS.set('ws_fxlooks',CUS);saveOpen=false;draw();toast('Look saved')},
  clr:()=>act(x=>toggle(x,''))};
 p.querySelectorAll('.fxt [data-a],.fxsv [data-a]').forEach(b=>b.onclick=A[b.dataset.a]);
 const sn=$('#fxn');if(sn)sn.onkeydown=e=>{if(e.key=='Enter')A.svok()};
 const q=$('#fxq'),filt=()=>{const v=q.value.trim().toLowerCase();fq=q.value;
  p.querySelectorAll('.fxk[data-k]').forEach(b=>b.style.display=!v||b.title.toLowerCase().includes(v)?'':'none');
  p.querySelectorAll('.fxg').forEach(g=>{const any=[...g.children].some(c=>c.style.display!='none');g.style.display=any?'':'none';g.previousElementSibling.style.display=any?'':'none'})};
 q.oninput=filt;if(fq)filt()}

/* ================= COMMAND PALETTE ================= */
const _cmds=cmds,CATMAP=[[/^Add /,'Add'],[/^Open /,'Panels'],[/^(Export|Save as template|Import|New design)/,'File'],[/^(Zoom|Fit canvas|Toggle snapping)/,'View'],[/^(Undo|Redo|Clear canvas|Select all)/,'Edit']],
SC={Undo:'Ctrl Z',Redo:'Ctrl Shift Z',Duplicate:'Ctrl D',Delete:'Del','Select all':'Ctrl A'},
NEEDSEL=/^(Edit text|Duplicate|Delete|Bring|Send|Lock|Hide|Flip|Rotate|Crop|Replace|Effect:|Look:|Clear all effects|Randomize|Copy effects|Group)/;
const mode1=k=>has(T()[0],k)?'rm':'add';
function build(){
 const out=_cmds().filter(c=>c[0]!='Replace image').map(c=>({l:c[0],i:c[1],f:c[2],k:c[3]||'',c:(CATMAP.find(m=>m[0].test(c[0]))||[0,'Object'])[1],sc:SC[c[0]]}));
 out.push({l:'Replace selected (live preview)',i:'image-up',k:'swap change image icon shape text',c:'Object',f:()=>{const o=get();o?startSwap(o):toast('Select an object first')}});
 FXL.filter(f=>f[0]).forEach(f=>{const k=f[0];out.push({l:'Effect: '+f[2],i:f[1],k:'fx style add toggle stack '+k,c:'Effects',hide0:1,
  f:()=>{const l=T();if(!l.length)return toast('Select an object first');const m=mode1(k);act(o=>toggle(o,k,m),true)},
  pv:l=>{const m=has(l[0],k)?'rm':'add';l.forEach(o=>toggle(o,k,m))}})});
 BUILT.concat(CUS.map(c=>({n:c.n,list:c.list,sw:c.sw,stroke:c.stroke}))).forEach(x=>out.push({l:'Look: '+nm(x),i:'wand-sparkles',k:'preset combo style fx effect '+x.n,c:'Effects',
  f:()=>act(o=>applyList(o,x.list,x.sw,x.stroke),true),pv:l=>l.forEach(o=>applyList(o,x.list,x.sw,x.stroke))}));
 out.push({l:'Clear all effects',i:'ban',k:'remove reset fx',c:'Effects',f:()=>act(o=>toggle(o,''),true),pv:l=>l.forEach(o=>toggle(o,''))},
  {l:'Randomize effects',i:'dices',k:'surprise random fx',c:'Effects',f:()=>{const r=randList();act(o=>applyList(o,r),true)}},
  {l:'Copy effects',i:'copy',k:'fx style',c:'Effects',f:()=>{const o=get();if(!o||!rawList(o).length)return toast('Nothing to copy');FXCLIP={list:rawList(o),sw:o.sw,stroke:o.stroke};toast('Effects copied')}},
  {l:'Paste effects',i:'clipboard-paste',k:'fx style',c:'Effects',f:()=>FXCLIP?act(o=>applyList(o,FXCLIP.list.map(e=>({...e})),FXCLIP.sw,FXCLIP.stroke),true):toast('Copy effects first')});
 out.forEach(c=>{c.sel=NEEDSEL.test(c.l)||c.l=='Copy effects'||c.l=='Paste effects'});return out}
function dyn(q){const r=[],hexc=v=>'#'+(v.length==3?v.replace(/./g,'$&$&'):v),sel1=f=>()=>{const o=get();o?f(o):toast('Select an object first')};let m;
 if(m=q.match(/^rot(?:ate)?\s*(-?\d{1,3})\b/i)){const v=+m[1];r.push({l:`Rotate to ${v}°`,i:'rotate-cw',c:'Quick',sel:1,f:sel1(o=>{o.r=v;push();all()})})}
 if(m=q.match(/^op(?:acity)?\s*(\d{1,3})\b/i)){const v=Math.min(100,+m[1]);r.push({l:`Opacity ${v}%`,i:'blend',c:'Quick',sel:1,f:sel1(o=>{o.o=v/100;push();all()})})}
 if(m=q.match(/^(?:round|radius)\s*(\d{1,3})\b/i)){const v=+m[1];r.push({l:`Corner radius ${v}px`,i:'square',c:'Quick',sel:1,f:sel1(o=>{o.rad=v;push();all()})})}
 if(m=q.match(/^(?:size|resize)\s*(\d{2,4})\s*[x×*]\s*(\d{2,4})\b/i)){const w=+m[1],h=+m[2];r.push({l:`Resize to ${w} × ${h}`,i:'scaling',c:'Quick',sel:1,f:sel1(o=>{o.w=w;o.h=h;push();all()})})}
 if(m=q.match(/^zoom\s*(\d{2,3})\b/i)){const v=+m[1];r.push({l:`Zoom ${v}%`,i:'zoom-in',c:'Quick',f:()=>setZ(v/100)})}
 if(m=q.match(/^(?:fill|color|colour)\s*#?([0-9a-f]{6}|[0-9a-f]{3})\b/i)){const v=hexc(m[1]);r.push({l:`Fill ${v}`,i:'paint-bucket',c:'Quick',sel:1,f:sel1(o=>{o.fill=v;o.g=0;push();all()})})}
 if(m=q.match(/^(?:bg|background)\s*#?([0-9a-f]{6}|[0-9a-f]{3})\b/i)){const v=hexc(m[1]);r.push({l:`Background ${v}`,i:'image',c:'Quick',f:()=>{S.bg.c=v;S.bg.g=0;S.bg.t=0;push();all()}})}
 return r}
function score(c,q){const L=c.l.toLowerCase(),K=(c.k||'').toLowerCase();let s=0;
 for(const w of q.split(/\s+/).filter(Boolean)){let x=0;const i=L.indexOf(w);
  if(i==0)x=100;else if(i>0&&/[\s:]/.test(L[i-1]))x=80;else if(i>0)x=55;else if(K.includes(w))x=35;
  else if(w.length>1){let j=0;for(const ch of L)if(ch==w[j])j++;if(j==w.length)x=15}
  if(!x)return 0;s+=x}
 return s-L.length/100}
function hl(label,q){const L=label.toLowerCase(),m=new Array(label.length).fill(0);
 q.split(/\s+/).filter(Boolean).forEach(w=>{const i=L.indexOf(w);if(i>=0)for(let j=i;j<i+w.length;j++)m[j]=1;else if(w.length>1){let j=0;for(let n=0;n<L.length&&j<w.length;n++)if(L[n]==w[j]){m[n]=1;j++}}});
 let o='',on=0;[...label].forEach((ch,n)=>{if(m[n]&&!on){o+='<mark>';on=1}if(!m[n]&&on){o+='</mark>';on=0}o+=esc(ch)});return o+(on?'</mark>':'')}
let kpL=[],kpI=0,kpv=null,kpt=null,kQ='';
const recent=()=>LS.get('ws_kp_recent',[]);
function kpUn(){clearTimeout(kpt);if(kpv){restAll(kpv);kpv=null;render()}}
function kpPrev(){clearTimeout(kpt);kpt=setTimeout(()=>{kpUn();const c=kpL[kpI],l=T();if(!c||!c.pv||!l.length)return;kpv=snapAll(l);try{c.pv(l)}catch(e){}render()},90)}
kpF=function(){const q=$('#kq').value.trim().toLowerCase();kQ=q;const all_=build(),hs=!!get();let L;
 if(!q){const rc=recent().map(n=>all_.find(c=>c.l==n)).filter(Boolean).map(c=>({...c,g:'Recent'}));
  const order=hs?['Effects','Object','Add','Panels','Edit','View','File']:['Add','Panels','Edit','View','File','Effects','Object'];
  L=[...rc];order.forEach(g=>all_.filter(c=>c.c==g&&!c.hide0&&!rc.some(r=>r.l==c.l)).sort((a,b)=>(!hs&&a.sel)-(!hs&&b.sel)).forEach(c=>L.push({...c,g})))}
 else L=[...dyn(q),...all_.map(c=>({c0:c,s:score(c,q)})).filter(x=>x.s>0).sort((a,b)=>(b.s-(!hs&&b.c0.sel?60:0))-(a.s-(!hs&&a.c0.sel?60:0))).map(x=>x.c0)].slice(0,40);
 kpL=L;kpI=0;kpR();kpPrev()};
kpR=function(){const l=$('#kl'),hs=!!get();let h='',last='';
 kpL.forEach((c,i)=>{if(!kQ&&c.g!=last){last=c.g;h+=`<div class="kh">${c.g}</div>`}
  const dis=c.sel&&!hs;
  h+=`<div class="ki ${i==kpI?'on':''} ${dis?'dis':''}" data-ki="${i}"><span class="ico">${ic(c.i)}</span><span class="kl">${kQ?hl(c.l,kQ):esc(c.l)}</span>${dis?'<span class="kb">select an object</span>':(kQ&&c.c?`<span class="kb">${c.c}</span>`:'')}${c.sc?`<kbd>${c.sc}</kbd>`:''}</div>`});
 l.innerHTML=h||'<p class="mu" style="padding:12px">No matches. Try “neon”, “export”, “rotate 15”, “opacity 60”, “bg #111111”.</p>';ICN();
 const on=l.querySelector('.on');on&&on.scrollIntoView({block:'nearest'});
 l.querySelectorAll('.ki').forEach(e=>{e.onmousemove=()=>{if(kpI==+e.dataset.ki)return;kpI=+e.dataset.ki;l.querySelectorAll('.ki').forEach(x=>x.classList.toggle('on',x==e));kpPrev()};e.onclick=()=>kpRun(+e.dataset.ki)});
 const o=get();$('#kctx').textContent=o?`${o.name||o.t}${T().length>1?' + '+(T().length-1)+' more':''}`:''};
kpRun=function(i){const c=kpL[i];if(!c)return;kpUn();closeKP();
 if(c.sel&&!get())return toast('Select an object first');
 if(!c.g||c.g!='Recent'){const r=recent().filter(n=>n!=c.l);r.unshift(c.l);LS.set('ws_kp_recent',r.slice(0,6))}
 c.f()};
const _close=closeKP;closeKP=function(){kpUn();_close()};
openKP=function(){const k=$('#kp');k.style.display='flex';const kb=$('#kpb');
 if(!$('#kctx')){$('#kq').insertAdjacentHTML('afterend','<div id="kctx"></div>');kb.insertAdjacentHTML('beforeend',`<div id="kfoot"><span>${ic('arrow-up-down')}Navigate</span><span>${ic('corner-down-left')}Run</span><span>Esc Close</span></div>`)}
 $('#kq').placeholder='Search commands, effects, looks…';$('#kq').value='';kpF();$('#kq').focus()};
$('#kq').oninput=kpF;
$('#kq').onkeydown=e=>{const n=kpL.length,mv=d=>{e.preventDefault();kpI=Math.max(0,Math.min(n-1,kpI+d));kpR();kpPrev()};
 if(e.key=='ArrowDown')mv(1);else if(e.key=='ArrowUp')mv(-1);else if(e.key=='PageDown')mv(6);else if(e.key=='PageUp')mv(-6);
 else if(e.key=='Enter'){e.preventDefault();kpRun(kpI)}else if(e.key=='Escape'){e.preventDefault();closeKP()}};

/* ===== Live Replace (swap) ===== */
let SW=null;
const bar=()=>{let b=$('#swb');if(!b){b=document.createElement('div');b.id='swb';b.hidden=true;
 b.innerHTML=`${ic('replace')}<span>Replacing <b id="swn"></b>. Pick anything or <a id="swu">upload</a></span><button class="b btn-ok" id="swa">${ic('check')}Apply</button><button class="b" id="swc">${ic('x')}Cancel</button>`;ICN();
 document.body.append(b);$('#swa').onclick=applySwap;$('#swc').onclick=cancelSwap;$('#swu').onclick=()=>$('#fi').click()}return b};
function startSwap(o){if(!o)return toast('Select something first');if(o.t=='light')return toast('Lights cannot be replaced');if(SW&&SW.id!=o.id)applySwap();commit();
 SW={id:o.id,snap:JSON.parse(JSON.stringify(o)),dirty:0,prev:tab};const b=bar();b.hidden=false;b.style.display='';$('#swn').textContent=o.name||o.t;setTab('assets');toast('Pick anything to replace it live')}
function endSw(msg){const pt=SW.prev;SW=null;const b=bar();b.hidden=true;b.style.display='none';if(pt&&pt!=tab)setTab(pt);all();toast(msg)}
function applySwap(){if(!SW)return;if(SW.dirty)push();endSw('Replacement applied')}
function cancelSwap(){if(!SW)return;const i=S.o.findIndex(q=>q.id==SW.id);if(i>=0)S.o[i]=SW.snap;sel=SW.id;endSw('Replace cancelled')}
replaceImg=startSwap;
const _add=add;add=function(n){
 if(!SW)return _add(n);
 const i=S.o.findIndex(q=>q.id==SW.id);if(i<0){SW=null;bar().hidden=true;return _add(n)}
 const b=SW.snap,cx=b.x+b.w/2,cy=b.y+b.h/2;let w=n.w??400,h=n.h??260;
 const boxy=['rect','ellipse','glass','poly'];
 if(n.t=='img'||(n.t!='text'&&!boxy.includes(n.t))){const k=Math.min(b.w/w,b.h/h);w*=k;h*=k}
 else if(boxy.includes(n.t)&&boxy.includes(b.t)){w=b.w;h=b.h}
 const keep={r:b.r,o:b.o,fl:b.fl,fv:b.fv,fx:b.fx,fxc:b.fxc,fxi:b.fxi,fxs:b.fxs};
 if(n.t=='img'&&b.t=='img')keep.f=b.f;
 if(n.t!='text'&&TXF.includes(keep.fx)){keep.fx='';keep.fxs=(b.fxs||[])}
 const full=Object.assign({x:0,y:0,r:0,o:1,rad:0,fill:'#1a73e8',c2:'#4c8df6',g:0,stops:null,stroke:'#ffffff',sw:0,fx:'',f:{},fl:1,fv:1,cz:1,cx:0,cy:0,fit:'cover',name:n.t},n,{id:b.id,x:cx-w/2,y:cy-h/2,w,h},keep);
 S.o[i]=full;sel=b.id;SW.dirty=1;all();toast('Preview — try another, or press Apply');return full};
const _rp=rp;rp=function(){_rp();const o=get(),p=$('#rp');
 if(o&&o.t!='img'&&o.t!='light'&&p&&!p.querySelector('[data-rpl]')){const b=document.createElement('button');b.className='b';b.dataset.rpl=1;b.style.cssText='width:100%;justify-content:center;margin-bottom:8px';b.innerHTML=ic('replace')+'Replace';b.onclick=()=>startSwap(o);p.insertBefore(b,p.children[1]||null)}};
document.addEventListener('keydown',e=>{const t=document.activeElement.tagName,typing=/INPUT|TEXTAREA|SELECT/.test(t);
 if(e.key=='Escape'&&SW&&!typing)cancelSwap();
 else if(e.key=='Enter'&&!typing&&t!='BUTTON'&&!kpOpen()){if(SW){e.preventDefault();applySwap()}else if(sess){e.preventDefault();commit();draw();toast('Effects applied')}}});
})();

/* === Asset quality patch: verified thumbnails, junk/watermark filtering, proxy fallback === */
(()=>{
const css=document.createElement('style');
css.textContent=`.card .ti{background:repeating-conic-gradient(#5b5b63 0 25%,#7a7a83 0 50%) 0 0/14px 14px!important;opacity:1!important}`;
document.head.append(css);

const enc=encodeURIComponent,
JUNK=/watermark|shutterstock|alamy|istock|getty|dreamstime|depositphotos|123rf|adobe\s*stock|bigstock|stock\s*photo|\bsample\b|\bpreview\b|screenshot|\bscan(ned)?\b|placeholder|no\s*image|thumbnail/i,
prox=(u,w)=>`https://wsrv.nl/?url=${enc(u)}&w=${w}&output=png&we=1`,
loadI=(u,cors)=>new Promise(r=>{const i=new Image();i.referrerPolicy='no-referrer';if(cors)i.crossOrigin='anonymous';
 const t=setTimeout(()=>{i.onload=i.onerror=null;i.src='';r(null)},7000);
 i.onload=()=>{clearTimeout(t);r(i.naturalWidth>1?i:null)};i.onerror=()=>{clearTimeout(t);r(null)};i.src=u});

/* look at the real pixels: reject fully transparent / solid-colour images */
function probe(i){try{
 if(i.naturalWidth<40||i.naturalHeight<40)return{ok:false};
 const N=48,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(i,0,0,N,N);const d=x.getImageData(0,0,N,N).data;let n=0,r=0,g=0,b=0;
 for(let k=0;k<d.length;k+=4)if(d[k+3]>24){n++;r+=d[k];g+=d[k+1];b+=d[k+2]}
 const op=n/(N*N);if(op<.02)return{ok:false};
 r/=n;g/=n;b/=n;let v=0;
 for(let k=0;k<d.length;k+=4)if(d[k+3]>24)v+=Math.abs(d[k]-r)+Math.abs(d[k+1]-g)+Math.abs(d[k+2]-b);
 if(v/n<14&&op>.95)return{ok:false};
 return{ok:true,tr:op<.92}}catch(e){return null}}   /* null = canvas tainted, can't inspect */

async function vetA(a){
 if(!a.thumb)return null;
 let i=await loadI(a.thumb,1),p;
 if(i){p=probe(i);if(p&&!p.ok)return null;if(p)return{...a,tr:p.tr};return a}
 i=await loadI(prox(a.thumb,320),1);                      /* hot-link blocked? go through proxy */
 if(i){p=probe(i);if(p&&!p.ok)return null;return{...a,thumb:prox(a.thumb,320),tr:p?p.tr:0}}
 i=await loadI(a.thumb,0);return i?a:null}                 /* displays fine, just can't inspect */
const vet=async(l,pngFirst)=>{const r=(await Promise.all(l.map(vetA))).filter(Boolean);
 return pngFirst?[...r.filter(a=>a.tr),...r.filter(a=>!a.tr)]:r};

/* cleaner sources */
const okMeta=(t,w,h)=>!JUNK.test(t||'')&&!(w&&h&&Math.max(w,h)<200);
async function OV2(q,off,n,ex=''){
 const ps=Math.min(20,n),np=Math.ceil(n/ps)+1,p0=Math.floor(off/ps)+1,
 one=async(p,x)=>{const r=await tmo(fetch(`https://api.openverse.org/v1/images/?q=${enc(q)}&page_size=${ps}&page=${p}&license=cc0,pdm,by,by-sa&mature=false${ex}${x}`));if(!r.ok)throw r.status;return r.json()};
 const rs=await Promise.all(Array.from({length:np},(_,k)=>one(p0+k,'&excluded_source=thingiverse').catch(()=>one(p0+k,'').catch(()=>null))));
 if(rs.every(r=>!r))throw 0;
 return rs.flatMap(j=>(j&&j.results)||[]).filter(i=>okMeta(i.title+' '+(i.creator||'')+' '+(i.tags||[]).map(t=>t.name).join(' '),i.width,i.height)&&(!ex.includes('png')||!i.filetype||/png/i.test(i.filetype)))
 .map(i=>({id:i.id,thumb:i.thumbnail||i.url,full:i.url,thumb2:i.thumbnail,title:i.title||'Untitled',credit:`${i.creator||'Unknown'} · ${(i.license||'').toUpperCase()}${i.license_version?' '+i.license_version:''}`,link:i.foreign_landing_url||i.url}))}
const WM2=(q,off,n,mimes=/^image\/(png|jpeg|webp)$/)=>tmo(fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=${enc('filetype:bitmap '+q)}&gsrlimit=${n}&gsroffset=${off}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=800`)).then(r=>r.json())
 .then(j=>Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>{const ii=p.imageinfo?.[0]||{},m=ii.extmetadata||{};
  return{ok:ii.thumburl&&mimes.test(ii.mime||'')&&okMeta(p.title,ii.width,ii.height),a:{id:'wm'+p.pageid,thumb:ii.thumburl,full:ii.thumburl,title:p.title.replace(/^File:/,''),credit:`${(m.Artist?.value||'Wikimedia Commons').replace(/<[^>]+>/g,'').slice(0,40)} · ${m.LicenseShortName?.value||'see source'}`,link:ii.descriptionurl}}}).filter(x=>x.ok).map(x=>x.a));
const ph2=(c,s='')=>[(q,o,n)=>OV2(q+s,o,n,c),(q,o,n)=>WM2(q+s,o,n)];
Object.assign(SRC,{
 Photos:ph2('&category=photograph'),People:ph2('&category=photograph',' people'),Objects:ph2('&category=photograph',' object'),
 Textures:ph2('',' texture'),Art:ph2('&category=illustration'),
 PNGs:[(q,o,n)=>OV2(q+' transparent',o,n,'&extension=png'),(q,o,n)=>OV2(q,o,n,'&extension=png'),(q,o,n)=>WM2(q+' transparent png',o,n,/^image\/png$/),(q,o,n)=>ICO(q,o,n,'fluent-emoji-flat,noto,twemoji',0)]});

/* Wikipedia: pictures used by matching articles (free licences only) */
const api=(host,p)=>tmo(fetch(`https://${host}/w/api.php?action=query&format=json&origin=*&${p}`)).then(r=>{if(!r.ok)throw r.status;return r.json()});
async function WIKI(q,off,n){
 const s=await api('en.wikipedia.org',`generator=search&gsrsearch=${enc(q)}&gsrlimit=${n}&gsroffset=${off}&prop=pageimages&piprop=name&pilimit=${n}&pilicense=free`);
 const arts=Object.values(s.query?.pages||{}).filter(p=>p.pageimage).sort((a,b)=>a.index-b.index);if(!arts.length)return[];
 const f=await api('en.wikipedia.org',`titles=${enc(arts.slice(0,50).map(p=>'File:'+p.pageimage).join('|'))}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960`);
 const byName=new Map(Object.values(f.query?.pages||{}).map(p=>[p.title.replace(/^[^:]+:/,'').replace(/_/g,' '),p.imageinfo?.[0]]));
 return arts.map(p=>{const ii=byName.get(p.pageimage.replace(/_/g,' '));if(!ii||!ii.thumburl||!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(ii.mime||''))return null;const m=ii.extmetadata||{};
  return{id:'wp'+p.pageid,thumb:ii.thumburl,full:ii.thumburl,title:p.title,credit:`${(m.Artist?.value||'Wikipedia').replace(/<[^>]+>/g,'').slice(0,40)} · ${m.LicenseShortName?.value||'see source'}`,link:ii.descriptionurl}}).filter(Boolean)}
/* Wikimedia vector icons and logos */
const WSVG=(q,off,n)=>api('commons.wikimedia.org',`generator=search&gsrnamespace=6&gsrsearch=${enc('filetype:drawing '+q)}&gsrlimit=${n}&gsroffset=${off}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500`)
 .then(j=>Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>{const ii=p.imageinfo?.[0]||{},m=ii.extmetadata||{};return{id:'wm'+p.pageid,thumb:ii.thumburl,full:ii.thumburl,title:p.title.replace(/^File:|\.svg$/gi,''),credit:`Wikimedia · ${m.LicenseShortName?.value||'see source'}`,link:ii.descriptionurl}}).filter(a=>a.thumb));
/* two thirds Iconify, one third Wikimedia; either one may fail */
const iconMix=(sets,mono,word)=>async(q,off,n)=>{const w=Math.round(n/3),i=n-w,pg=off/n;const[a,b]=await Promise.all([ICO(q,pg*i,i,sets,mono).catch(()=>[]),WSVG(q+' '+word,pg*w,w).catch(()=>[])]);const r=[];let x=0,y=0;while(x<a.length||y<b.length){r.push(...a.slice(x,x+=2));if(y<b.length)r.push(b[y++])}return r};
Object.assign(SRC,{Icons:[iconMix('material-symbols,lucide,tabler,ph,mdi,bi,heroicons,carbon',1,'icon')],Logos:[iconMix('logos,simple-icons,devicon',0,'logo')],Wikipedia:[WIKI,(q,o,n)=>WM2(q,o,n)]});
/* collect from sources until we have enough GOOD results */
run=async function(c,q,o,n){
 const safe=['Icons','Logos','Emoji','Avatars'].includes(c);let acc=[];const seen=new Set();
 for(const f of SRC[c]){
  try{let r=await f(q,o,n);if(!r||!r.length)continue;
   r=r.filter(a=>{const k=a.thumb;if(seen.has(k))return false;seen.add(k);return true});
   if(!safe)r=await vet(r,c=='PNGs');acc.push(...r);
   if(acc.length>=Math.min(n,12))break}catch(e){}}
 return acc.slice(0,n)};

/* broken thumbnails vanish instead of leaving blank ghosts */
document.addEventListener('error',e=>{const t=e.target;if(t&&t.matches&&t.matches('.card .ti')){const c=t.closest('.card');c&&c.remove()}},true);

/* adding an asset: try full → proxied full → thumbnails (handles hot-link/CORS blocks) */
addAsset=async function(a){if(!a)return;toast('Adding…');
 const L=[a.full,a.full&&prox(a.full,1600),a.thumb2,a.thumb,a.thumb2&&prox(a.thumb2,1200)].filter(Boolean);
 for(const u of[...new Set(L)]){try{const r=await tmo(fetch(u),15000);if(!r.ok)throw 0;const b=await r.blob();if(!/^image\//.test(b.type))throw 0;addImg(await shrink(b),{name:a.title.slice(0,24),credit:a.credit,link:a.link});return}catch(e){}}
 toast('Could not load this asset — try another')};
})();

/* ===== Font manager: search Google Fonts, upload your own, remember them ===== */
(function(){
const GK='ws_gf',GC='ws_gcat',GCSS='https://fonts.googleapis.com/css2?family=';
const CATL={'sans-serif':'Sans','serif':'Serif','display':'Display','handwriting':'Script','monospace':'Mono'};
const CHIPS=[['All',''],['Sans','sans-serif'],['Serif','serif'],['Display','display'],['Script','handwriting'],['Mono','monospace']];
/* Popular-first list. Also the offline fallback when the full catalog can't be fetched. */
const POP='Roboto:s|Open Sans:s|Lato:s|Montserrat:s|Poppins:s|Inter:s|Oswald:s|Raleway:s|Nunito:s|Playfair Display:r|Merriweather:r|Ubuntu:s|Rubik:s|Work Sans:s|Mulish:s|Bebas Neue:d|Anton:d|Lobster:d|Pacifico:h|Dancing Script:h|Caveat:h|Permanent Marker:h|Shadows Into Light:h|Amatic SC:h|Satisfy:h|Great Vibes:h|Sacramento:h|Kaushan Script:h|Bangers:d|Righteous:d|Orbitron:d|Press Start 2P:d|Abril Fatface:d|Alfa Slab One:d|Archivo Black:s|Black Ops One:d|Bungee:d|Cinzel:r|Comfortaa:d|Fredoka:s|Josefin Sans:s|Kanit:s|Barlow:s|Barlow Condensed:s|Fjalla One:s|Teko:s|Titillium Web:s|Quicksand:s|Cabin:s|Karla:s|DM Sans:s|DM Serif Display:r|Space Grotesk:s|Manrope:s|Outfit:s|Sora:s|Lexend:s|Urbanist:s|Plus Jakarta Sans:s|Noto Sans:s|Noto Serif:r|PT Sans:s|PT Serif:r|Source Sans 3:s|Source Serif 4:r|Libre Baskerville:r|Cormorant Garamond:r|Lora:r|Crimson Text:r|EB Garamond:r|Bitter:r|Arvo:r|Zilla Slab:r|Roboto Slab:r|Roboto Condensed:s|Roboto Mono:m|Fira Sans:s|Fira Code:m|JetBrains Mono:m|Source Code Pro:m|Space Mono:m|IBM Plex Sans:s|IBM Plex Serif:r|IBM Plex Mono:m|Exo 2:s|Chakra Petch:s|Saira:s|Russo One:s|Passion One:d|Staatliches:d|Squada One:d|Monoton:d|Rubik Mono One:s|Bowlby One:d|Luckiest Guy:d|Creepster:d|Special Elite:d|Rock Salt:h|Gloria Hallelujah:h|Indie Flower:h|Patrick Hand:h|Courgette:h|Yellowtail:h|Parisienne:h|Allura:h|Tangerine:h|Merienda:h|Handlee:h|Cookie:h|Marck Script:h|Lilita One:d|Chewy:d|Fugaz One:d|Titan One:d|Paytone One:s|Baloo 2:d|Secular One:s|Changa One:d|Acme:s|Concert One:d|Fredericka the Great:d|Unbounded:d|Syne:s|Big Shoulders Display:d|League Spartan:s|Epilogue:s|Figtree:s|Albert Sans:s|Red Hat Display:s|Be Vietnam Pro:s|Hind:s|Mukta:s|Heebo:s|Tajawal:s|Cairo:s|Noto Sans JP:s|Noto Sans KR:s|Noto Sans Devanagari:s|Noto Sans Arabic:s|Noto Naskh Arabic:r';
const MAP={s:'sans-serif',r:'serif',d:'display',h:'handwriting',m:'monospace'};
const POPL=POP.split('|').map(x=>{const[n,c]=x.split(':');return[n,MAP[c]||'',[]]}),RANK=new Map(POPL.map((f,i)=>[f[0],i]));
let CAT=null,catP=null,offline=false,q='',cat='',shown=40,box=null;
const prev=new Map(),CFF=new Map();
const clean=n=>String(n).replace(/['"\\<>&`]/g,'').replace(/\s+/g,' ').trim().slice(0,60);
const have=n=>FONTS.includes(n);
const saveG=()=>{try{localStorage.setItem(GK,JSON.stringify(MYF.g))}catch(e){}};
const refresh=()=>{try{rp()}catch(e){}if(tab=='text')lp()};
/* ---- IndexedDB for uploaded font files (too big for localStorage) ---- */
const idb=()=>new Promise((res,rej)=>{try{const r=indexedDB.open('ws_fonts',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'n'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});
const tx=async(mode,fn)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>{d.close();res(r&&r.result)};t.onerror=t.onabort=()=>rej(t.error)})};
/* ---- Google Fonts ---- */
const gurl=(n,w,text)=>GCSS+encodeURIComponent(n).replace(/%20/g,'+')+(w&&w.length?':wght@'+w.join(';'):'')+(text?'&text='+encodeURIComponent(text):'')+'&display=swap';
function addLink(href,name){return new Promise(res=>{const l=document.createElement('link');l.rel='stylesheet';l.href=href;if(name)l.dataset.gf=name;l.onload=()=>res(l);l.onerror=()=>{l.remove();res(null)};document.head.appendChild(l)})}
async function loadG(n,w){
  const tries=w&&w.length?[w]:[[400,700],null];
  for(const t of tries){
    const l=await addLink(gurl(n,t),n);if(!l)continue;
    const ws=t||[400],f=await Promise.all(ws.map(x=>document.fonts.load(`${x} 40px '${n}'`).catch(()=>[])));
    if(f.some(a=>a.length))return{w:t||[]};
    l.remove();
  }
  return null}
async function catalog(){
  if(CAT)return CAT;if(catP)return catP;
  catP=(async()=>{
    try{const c=JSON.parse(localStorage.getItem(GC)||'null');if(c&&Date.now()-c.t<6048e5&&c.d.length>200)return CAT=c.d}catch(e){}
    try{
      const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),12000);
      const r=await fetch('https://api.fontsource.org/v1/fonts',{signal:ctl.signal});clearTimeout(to);
      if(!r.ok)throw 0;const j=await r.json();if(!Array.isArray(j))throw 0;
      const d=j.filter(f=>f&&f.family&&(!f.type||f.type=='google')).map(f=>[f.family,f.category||'',(f.weights||[]).map(Number).filter(w=>w>=100&&w<=900).sort((a,b)=>a-b)]);
      if(d.length<100)throw 0;
      try{localStorage.setItem(GC,JSON.stringify({t:Date.now(),d}))}catch(e){}
      return CAT=d;
    }catch(e){offline=true;return CAT=POPL}
  })();
  return catP}
/* ---- search window ---- */
function build(){
  if(box)return;
  box=document.createElement('div');box.id='fl';
  box.innerHTML=`<div class="glass fbx"><div class="fh"><b>Fonts</b><button class="b" id="flx" aria-label="Close">×</button></div><div class="fsr"><input type="search" id="flq" placeholder="Search Google Fonts…" autocomplete="off"><button class="b" id="flu" title="Upload font file">${ic('upload')}Upload</button></div><div class="seg" id="flc">${CHIPS.map(c=>`<button class="b" data-fc="${c[1]}">${c[0]}</button>`).join('')}</div><div id="fll"></div><button class="b" id="flm" style="justify-content:center;display:none">Show more</button><p class="mu" id="fln" style="font-size:11px;margin:0"></p></div><input type="file" id="ffu" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" multiple hidden>`;
  document.body.appendChild(box);
  const ql=$('#flq');let tm=0;
  ql.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{q=ql.value;shown=40;draw()},150)};
  $('#flx').onclick=close;box.onmousedown=e=>{if(e.target===box)close()};
  box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Escape')close()});
  $('#flu').onclick=()=>$('#ffu').click();
  $('#ffu').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
  $('#flm').onclick=()=>{shown+=40;draw()};
  $('#flc').onclick=e=>{const b=e.target.closest('[data-fc]');if(b){cat=b.dataset.fc;shown=40;draw()}};
  $('#fll').onclick=e=>{const r=e.target.closest('[data-fam]');if(r)use(r.dataset.fam,r.dataset.try)};
}
async function open(){build();box.classList.add('on');const ql=$('#flq');ql.value=q;ql.focus();$('#fll').innerHTML='<p class="mu" style="padding:10px">Loading fonts…</p>';await catalog();if(box.classList.contains('on'))draw()}
function close(){if(!box)return;box.classList.remove('on');prev.forEach(l=>l.remove());prev.clear()}
function results(){
  const s=q.trim().toLowerCase();
  let r=CAT.filter(f=>(!cat||f[1]==cat)&&(!s||f[0].toLowerCase().includes(s)||(CATL[f[1]]||'').toLowerCase().includes(s)));
  if(s)r.sort((a,b)=>(b[0].toLowerCase().startsWith(s)-a[0].toLowerCase().startsWith(s))||a[0].localeCompare(b[0]));
  else r.sort((a,b)=>(RANK.has(a[0])?RANK.get(a[0]):1e5)-(RANK.has(b[0])?RANK.get(b[0]):1e5)||a[0].localeCompare(b[0]));
  return r}
function preview(f){const n=f[0];if(have(n)||prev.has(n))return;const w=f[2];const l=document.createElement('link');l.rel='stylesheet';l.href=gurl(n,w.length?[w.includes(400)?400:w[0]]:null,n);document.head.appendChild(l);prev.set(n,l)}
function draw(){
  if(!box||!CAT)return;
  $('#flc').querySelectorAll('[data-fc]').forEach(b=>b.classList.toggle('on',b.dataset.fc==cat));
  const r=results(),part=r.slice(0,shown),L=$('#fll'),t=q.trim();
  L.innerHTML=part.map(f=>`<div class="fr" data-fam="${esc(f[0])}"><span class="fp" style="font-family:'${esc(f[0])}',system-ui,sans-serif">${esc(f[0])}</span><small>${CATL[f[1]]||''}${f[2].length>1?' · '+f[2].length+' weights':''}</small>${have(f[0])?'<i class="ok">Added</i>':''}</div>`).join('')
    +(!r.length&&t?`<div class="fr" data-fam="${esc(clean(t).replace(/\b\w/g,c=>c.toUpperCase()))}" data-try="1"><span class="fp">Try “${esc(clean(t))}” on Google Fonts</span><small>exact name</small></div>`:'');
  part.forEach(preview);
  $('#flm').style.display=r.length>shown?'flex':'none';
  $('#fln').textContent=offline?'Could not reach the full Google Fonts catalog, so this shows popular fonts. You can still type any exact Google Fonts name to try it.':`${r.length} font${r.length==1?'':'s'}${t||cat?' found':''}. Click one to use it.`}
async function use(n,tryit){
  n=clean(n);if(!n)return;
  const f=CAT&&CAT.find(x=>x[0]==n),pl=prev.get(n);if(pl){pl.remove();prev.delete(n)}
  if(!have(n)){
    toast('Loading '+n+'…');
    const r=await loadG(n,f&&f[2].length?f[2]:null);
    if(!r){toast(tryit?'No Google font called “'+n+'”':'Could not load '+n+' — check your connection');if(box&&box.classList.contains('on'))draw();return}
    MYF.g.push({n,w:r.w,c:f?f[1]:''});FONTS.push(n);saveG();
  }
  close();applyFont(n);refresh();toast(n+' ready')}
/* ---- uploads ---- */
const isFont=f=>/\.(ttf|otf|woff2?)$/i.test(f.name)||/^font\//.test(f.type);
async function addFiles(files){
  let last=null;
  for(const f of files){
    if(!isFont(f)){toast('Not a font file: '+f.name);continue}
    if(f.size>15e6){toast(f.name+' is too large (max 15 MB)');continue}
    let n=clean(f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2'))||'Custom font';
    const mineC=MYF.c.some(x=>x.n==n);
    if(!mineC&&have(n))n+=' (uploaded)';
    const buf=await f.arrayBuffer();let ff;
    try{ff=new FontFace(n,buf.slice(0),{weight:'100 900'});await ff.load()}
    catch(e){try{ff=new FontFace(n,buf.slice(0));await ff.load()}catch(e2){toast('Could not read '+f.name+'. Is it a valid font?');continue}}
    const old=CFF.get(n);if(old)document.fonts.delete(old);
    document.fonts.add(ff);CFF.set(n,ff);
    try{await tx('readwrite',s=>s.put({n,buf,type:f.type||''}))}catch(e){toast('Added for this session only (browser storage unavailable)')}
    if(!mineC)MYF.c.push({n});if(!have(n))FONTS.push(n);last=n;
  }
  if(last){close();applyFont(last);refresh();toast(last+' added')}}
async function del(n){
  const gi=MYF.g.findIndex(x=>x.n==n);
  if(gi>-1){MYF.g.splice(gi,1);saveG();document.querySelectorAll('link[data-gf]').forEach(l=>{if(l.dataset.gf==n)l.remove()})}
  else{const i=MYF.c.findIndex(x=>x.n==n);if(i<0)return;MYF.c.splice(i,1);const ff=CFF.get(n);if(ff)document.fonts.delete(ff);CFF.delete(n);try{await tx('readwrite',s=>s.delete(n))}catch(e){}}
  const i=FONTS.indexOf(n);if(i>-1)FONTS.splice(i,1);
  toast(S.o.some(o=>o.font==n)?'Removed. Text using it now shows a fallback font':'Font removed');
  render();refresh()}
/* ---- wiring ---- */
document.addEventListener('click',e=>{
  const t=e.target;let b;
  if(b=t.closest('[data-delfont]')){e.stopPropagation();del(b.dataset.delfont);return}
  if(b=t.closest('[data-usefont]')){applyFont(b.dataset.usefont);refresh();return}
  if(t.closest('[data-fontlib]')){open();return}
  if(t.closest('[data-fontup]')){build();$('#ffu').click()}
},true);
{const ws=$('#ws');if(ws){
  ws.addEventListener('drop',e=>{const fs=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(fs.length&&fs.every(isFont)){e.preventDefault();e.stopPropagation();addFiles(fs)}},true)}}
/* ---- restore saved fonts on startup ---- */
(async function init(){
  try{const g=JSON.parse(localStorage.getItem(GK)||'[]');if(Array.isArray(g))g.forEach(x=>{if(x&&x.n&&!have(x.n)){MYF.g.push(x);FONTS.push(x.n);addLink(gurl(x.n,x.w),x.n)}})}catch(e){}
  try{
    const rows=await tx('readonly',s=>s.getAll())||[];
    for(const r of rows){try{let ff;try{ff=new FontFace(r.n,r.buf,{weight:'100 900'});await ff.load()}catch(e){ff=new FontFace(r.n,r.buf);await ff.load()}document.fonts.add(ff);CFF.set(r.n,ff);MYF.c.push({n:r.n});if(!have(r.n))FONTS.push(r.n)}catch(e){}}
  }catch(e){}
  try{render()}catch(e){}refresh();
})();
})();

/* ===== UX patch: on-canvas text editing, smart placement, box-select, crop bar, quick numeric input ===== */
var editId=null,editEl=null,editStart='',cropSnap=null,lyT={id:0,t:0},lastTap={id:0,t:0};
const swapOn=()=>{const b=$('#swb');return !!b&&!b.hidden&&b.style.display!='none'};

/* geometry helpers */
function covers(o){return o.w>=W*.9&&bh(o)>=H*.9&&o.x<=W*.1&&o.y<=H*.1}
function clickThru(o){return !!o.lock&&o.t!='img'&&o.t!='text'&&covers(o)}
function corners(o){const w=o.w,h=bh(o),cx=o.x+w/2,cy=o.y+h/2,a=(o.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[cx+x*c-y*s,cy+x*s+y*c])}
function hitRect(o,x1,y1,x2,y2){const p=corners(o),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return Math.min(...xs)<x2&&Math.max(...xs)>x1&&Math.min(...ys)<y2&&Math.max(...ys)>y1}
function hitPt(o,x,y){const h=bh(o),cx=o.x+o.w/2,cy=o.y+h/2,a=-(o.r||0)*Math.PI/180,dx=x-cx,dy=y-cy,lx=dx*Math.cos(a)-dy*Math.sin(a),ly=dx*Math.sin(a)+dy*Math.cos(a);return Math.abs(lx)<=o.w/2&&Math.abs(ly)<=h/2}

/* new things land in the middle of what you can see, never exactly on top of each other */
function visCenter(){const ws=$('#ws').getBoundingClientRect(),c=$('#cv').getBoundingClientRect(),l=Math.max(ws.left,c.left),r=Math.min(ws.right,c.right),t=Math.max(ws.top,c.top),b=Math.min(ws.bottom,c.bottom);if(r-l<40||b-t<40)return[W/2,H/2];return[((l+r)/2-c.left)/zoom,((t+b)/2-c.top)/zoom]}
function place(o){const h=o.t=='line'?(o.sw||6):o.h;if(o.t=='text')o.w=Math.min(o.w,Math.max(120,W-80));const w=o.w,[cx,cy]=visCenter();let x=Math.round(cx-w/2),y=Math.round(cy-h/2);
 x=Math.max(0,Math.min(x,W-w));y=Math.max(0,Math.min(y,H-h));let n=0;while(n++<30&&S.o.some(q=>!q.hide&&Math.abs(q.x-x)<10&&Math.abs(q.y-y)<10)){x+=30;y+=30}
 o.x=Math.max(0,Math.min(x,W-w));o.y=Math.max(0,Math.min(y,H-h))}
function fitW(txt,fs,fw,font){try{const c=document.createElement('canvas').getContext('2d');c.font=`${fw} ${fs}px '${font}'`;const w=Math.max(...String(txt).split('\n').map(l=>c.measureText(l).width));return Math.min(Math.max(120,W-80),Math.max(160,Math.ceil(w*1.08+Math.max(24,fs*.3))))}catch(e){return Math.min(900,W-80)}}

/* history carries the canvas size, so undo brings the old size back too */
function applyHS(){if(S&&S.W>0&&S.H>0&&(S.W!=W||S.H!=H)){W=S.W;H=S.H;const c=$('#cv');c.style.width=W+'px';c.style.height=H+'px';fit()}if(S){delete S.W;delete S.H}}

/* file name, save status, new design */
function fname(){const n=String(S.nm||((S.o.find(o=>o.t=='text'&&o.txt&&o.txt.trim())||{}).txt)||'design').trim().slice(0,40);return n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'')||'design'}
function svs(t){const s=$('#svs');if(s)s.textContent=t}
function saveNow(){clearTimeout(_st);writeAuto().then(()=>{svs('Saved');toast('Saved')},()=>{svs('Not saved');toast('Storage is full.',{label:'Free space',fn:openStore})})}
function clearAll(){if(!S.o.length)return toast('The canvas is already empty');S.o=[];sel=null;ms=[];cropId=null;push();all();toast('Canvas cleared',{label:'Undo',fn:()=>undo()})}
function newDesign(){if(editId)endEdit();const empty=!S.o.length;S={o:[],bg:{c:'#0a0a0a',c2:'#0a0a0a',g:0,a:135}};sel=null;ms=[];cropId=null;push();all();toast(empty?'Started a new blank design':'New blank design',empty?{}:{label:'Undo',fn:()=>undo()})}
function renameLayer(id){const i=document.querySelector('#lp [data-n="'+id+'"]');if(!i)return;const r=i.closest('.ly');if(r)r.draggable=false;i.readOnly=false;i.focus();i.select()}

/* ---- type directly on the canvas ---- */
function startEdit(id,all_){if(document.querySelector('#swb:not([hidden])'))return;const o=S.o.find(q=>q.id==id);
 if(!o||o.t!='text')return toast('Select a text layer to edit it');if(o.lock)return toast('This layer is locked. Unlock it to edit the text.');
 if(editId)endEdit();sel=o.id;ms=[];cropId=null;editId=id;editStart=o.txt;
 const ta=document.createElement('textarea');ta.id='ted';ta.value=o.txt;ta.spellcheck=false;ta.setAttribute('aria-label','Edit text');
 const lay=()=>{const s=zoom,solid=!(o.g||o.fx=='metal'||o.fx=='hollow'||o.fx=='glass')&&/^#/.test(o.fill||'');
  Object.assign(ta.style,{left:o.x*s+'px',top:o.y*s+'px',width:o.w*s+'px',height:'0px',transform:`rotate(${o.r||0}deg)`,font:`${o.it?'italic ':''}${o.fw} ${o.fs*s}px/${o.lh} '${o.font}'`,letterSpacing:(o.ls||0)*s+'px',textAlign:o.al,color:solid?o.fill:'#ffffff',caretColor:solid?o.fill:'#ffffff',paddingTop:'0px'});
  const c=ta.scrollHeight;ta.style.height=o.h*s+'px';ta.style.paddingTop=Math.max(0,(o.h*s-c)/2)+'px'};
 ta._lay=lay;
 ta.oninput=()=>{o.txt=ta.value;render();lay();const pt=document.querySelector('#rp textarea[data-p=txt]');if(pt)pt.value=o.txt};
 ta.onkeydown=ev=>{ev.stopPropagation();if(ev.key=='Escape'||(ev.key=='Enter'&&(ev.ctrlKey||ev.metaKey))){ev.preventDefault();endEdit()}};
 ta.onblur=()=>{if(editId==id)endEdit()};ta.onpointerdown=ev=>ev.stopPropagation();
 $('#sz').appendChild(ta);editEl=ta;lay();render();ta.focus();if(all_)ta.select();else ta.setSelectionRange(ta.value.length,ta.value.length)}
function endEdit(){if(!editId)return;const id=editId,ta=editEl;editId=null;editEl=null;const o=S.o.find(q=>q.id==id);
 if(ta){ta.onblur=null;if(ta.parentNode)ta.remove()}
 if(o){if(!String(o.txt).trim())o.txt=editStart;if(o.txt!==editStart)push()}
 all()}
function dblAct(o){if(o.t=='text')startEdit(o.id,false);else if(o.t=='img'){if(o.lock)return toast('This layer is locked. Unlock it to crop.');if(cropId!=o.id)setCrop(o)}}
$('#cv').addEventListener('dblclick',e=>{const el=e.target.closest('.o');if(!el)return;const o=S.o.find(q=>q.id==el.dataset.id);if(o)dblAct(o)});
$('#cv').addEventListener('pointerdown',e=>{if(e.pointerType=='mouse')return;const el=e.target.closest('.o');if(!el)return;const id=+el.dataset.id,n=Date.now();
 if(lastTap.id==id&&n-lastTap.t<350){lastTap={id:0,t:0};const o=S.o.find(q=>q.id==id);o&&dblAct(o)}else lastTap={id,t:n}},true);

/* ---- drag on empty canvas to box-select ---- */
function lightAt(e){const[x,y]=pt(e);const L=S.o.filter(o=>o.t=='light'&&!o.hide);for(let i=L.length-1;i>=0;i--){const o=L[i],cx=o.x+o.w/2,cy=o.y+o.h/2,a=-(o.r||0)*Math.PI/180,dx=x-cx,dy=y-cy,lx=dx*Math.cos(a)-dy*Math.sin(a),ly=dx*Math.sin(a)+dy*Math.cos(a);
  const ex=o.kind=='spot'?0:0,ey=o.kind=='spot'?-o.h*.05:0,rx=o.kind=='spot'?o.w*.2:o.w*.3,ry=o.kind=='spot'?o.h*.4:o.h*.3;
  if(((lx-ex)/rx)**2+((ly-ey)/ry)**2<=1)return o}return null}
function startMq(e){if(e.button)return;if(editId)endEdit();
 {const lt=lightAt(e),cur=sel&&S.o.find(q=>q.id==sel);
  if(lt&&cur&&cur.id==lt.id&&!(e.shiftKey)){down(e,lt);return}
  if(lt&&!e.shiftKey){const up=()=>{removeEventListener('pointerup',up);if(!e.__moved&&!(ms&&ms.length>1)){if(!S.o.some(q=>q.id==sel)||sel==null){sel=lt.id;document.body.classList.add('mp');panels();box()}}};
   const mv=ev=>{if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)>4)e.__moved=1};addEventListener('pointermove',mv);addEventListener('pointerup',()=>removeEventListener('pointermove',mv),{once:true});addEventListener('pointerup',up)}}
 const shift=e.shiftKey,base=shift?(ms.length?[...ms]:(sel?[sel]:[])):[];
 if(!shift){sel=null;ms=[];cropId=null;panels();box()}
 if(e.pointerType=='touch')return;
 const sz=$('#sz'),r0=sz.getBoundingClientRect(),x0=e.clientX,y0=e.clientY;let el=null,moved=0;
 drag(e,ev=>{if(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<4)return;moved=1;if(!el){el=document.createElement('div');el.id='mq';sz.appendChild(el)}
  const L=Math.min(x0,ev.clientX),T=Math.min(y0,ev.clientY),R=Math.max(x0,ev.clientX),B=Math.max(y0,ev.clientY);Object.assign(el.style,{left:L-r0.left+'px',top:T-r0.top+'px',width:R-L+'px',height:B-T+'px'});
  const c=$('#cv').getBoundingClientRect(),hit=S.o.filter(o=>!o.hide&&o.t!='light'&&!clickThru(o)&&hitRect(o,(L-c.left)/zoom,(T-c.top)/zoom,(R-c.left)/zoom,(B-c.top)/zoom)).map(o=>o.id),ids=[...new Set([...base,...hit])];
  ms=ids.length>1?ids:[];sel=ids.length?ids[ids.length-1]:null;box()},()=>{if(el)el.remove();if(moved){panels();box();if(ms.length>1)toast(ms.length+' layers selected. Shift-click to add or remove.')}})}

/* ---- crop: visible Done / Cancel ---- */
function cropBarUpd(){let b=$('#cb');const o=get();if(!cropId||editId||!o||o.id!=cropId){if(b)b.style.display='none';return}
 if(!b){b=document.createElement('div');b.id='cb';b.className='glass';b.innerHTML='<span>Drag to move, scroll to zoom</span><button class="b btn-ok" id="cbd">Done</button><button class="b" id="cbc">Cancel</button>';$('#ws').appendChild(b);$('#cbd').onclick=cropDone;$('#cbc').onclick=cropCancel}
 b.style.display='flex'}
function cropDone(){cropId=null;cropSnap=null;all()}
function cropCancel(){const s=cropSnap,o=s&&S.o.find(q=>q.id==s.id);if(o){Object.assign(o,{cx:s.cx,cy:s.cy,cz:s.cz,x:s.x,y:s.y,w:s.w,h:s.h});push()}cropId=null;cropSnap=null;all()}

/* ---- wrappers: hide the text being edited, click-through overlays, Alt-click, crop bar ---- */
{const _r=render;render=function(){_r();document.querySelectorAll('#cv .o').forEach(e=>{const o=S.o.find(q=>q.id==e.dataset.id);if(!o)return;if(clickThru(o)){e.style.pointerEvents='none';[...e.children].forEach(c=>c.style.pointerEvents='none')}if(editId&&o.id==editId)e.style.visibility='hidden'})}}
{const _b=box;box=function(){_b();cropBarUpd();if(editEl&&editEl._lay)editEl._lay()}}
{const _d=down;down=function(ev,o){if(ev.altKey&&!ev.shiftKey){const[x,y]=pt(ev),hits=S.o.filter(q=>!q.hide&&!clickThru(q)&&hitPt(q,x,y)).reverse(),i=hits.findIndex(q=>q.id==sel);
 const n=hits.length?(i>=0?hits[(i+1)%hits.length]:hits[Math.min(1,hits.length-1)]):o;if(n)o=n}_d(ev,o)}}

/* ---- keyboard ---- */
addEventListener('keydown',e=>{const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(c&&k=='s'){e.preventDefault();saveNow();return}
 if(c&&k=='x'&&!editId&&!inField(e)&&get()){e.preventDefault();copyO();del();toast('Cut',{label:'Undo',fn:()=>undo()});return}
 if(e.key=='Escape'&&!editId){const t=document.activeElement&&document.activeElement.tagName;if(/INPUT|TEXTAREA|SELECT/.test(t))return;
  if(kpOpen()||cropId||swapOn()||$('#fl.on')||$('#dlg').style.display=='flex'||$('#cm').style.display=='block')return;if(sel||ms.length){sel=null;ms=[];panels();box()}}},true);
addEventListener('keydown',e=>{const t=document.activeElement&&document.activeElement.tagName;if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(t)||e.ctrlKey||e.metaKey||e.altKey||editId||kpOpen())return;
 if(e.key=='Enter'&&cropId){e.preventDefault();cropDone();return}
 if((e.key=='Enter'||e.key=='F2')&&!swapOn()){const o=get();if(o&&o.t=='text'){e.preventDefault();startEdit(o.id,true)}}});
document.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches&&e.target.matches('[role=button][tabindex]')){e.preventDefault();e.target.click()}});
addEventListener('resize',()=>{if(editId)endEdit()});

/* ---- numbers: click a value to type it, double-click a slider to reset it, arrows step X/Y/W/H ---- */
const RST={r:0,o:1,rad:0,sw:0,ls:0,lh:1.1,cz:1,cx:0,cy:0,b:1,c:1,s:1,h:0,bl:0,gr:0,se:0,inv:0,a:135};
document.addEventListener('dblclick',e=>{const i=e.target;if(!i||i.type!='range')return;const k=i.dataset.p||i.dataset.k;let d;
 if(k&&Object.prototype.hasOwnProperty.call(RST,k))d=RST[k];else if('cv' in i.dataset||'fe' in i.dataset||'vg' in i.dataset||'rc' in i.dataset)d=0;else return;
 i.value=d;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))});
document.addEventListener('mouseover',e=>{const i=e.target;if(!i||!i.matches)return;if(i.matches('input[type=range]')&&!i.title&&!/^(fxm|ba)$/.test(i.id||''))i.title='Double-click to reset';else if(i.matches('label.r>span')&&!i.title&&i.previousElementSibling&&i.previousElementSibling.type=='range')i.title='Click to type a value'});
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('label.r>span');if(!s)return;const r=s.previousElementSibling;if(!r||r.type!='range')return;e.preventDefault();
 const inp=document.createElement('input');inp.type='number';inp.className='nv';inp.min=r.min;inp.max=r.max;inp.step=r.step||'any';inp.value=r.value;s.replaceWith(inp);inp.focus();inp.select();
 let done=0;const fin=ok=>{if(done)return;done=1;if(ok&&inp.value!==''){const v=Math.max(+r.min,Math.min(+r.max,+inp.value));r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))}
  const sp=document.createElement('span');sp.textContent=r.value;if(inp.parentNode)inp.replaceWith(sp)};
 inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key=='Enter')fin(1);else if(ev.key=='Escape')fin(0)};inp.onblur=()=>fin(1)});
document.addEventListener('keydown',e=>{const i=e.target;if(!i||i.tagName!='INPUT'||i.type!='text'||!i.dataset.p||!/^(x|y|w|h)$/.test(i.dataset.p))return;if(e.key!='ArrowUp'&&e.key!='ArrowDown')return;
 e.preventDefault();const k=i.dataset.p;i.value=(+i.value||0)+(e.shiftKey?10:1)*(e.key=='ArrowUp'?1:-1);i.dispatchEvent(new Event('change',{bubbles:true}));
 const n=document.querySelector('#rp input[data-p="'+k+'"]');if(n){n.focus();n.select()}},true);

/* ---- header: New design ---- */
{const nb=$('#newd');if(nb)nb.onclick=newDesign}

/* multi-select: group bounding box + snapping guides */
function grpBox(l){let a=1e9,b=1e9,c=-1e9,d=-1e9;l.forEach(q=>corners(q).forEach(([x,y])=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}));return[a,b,c,d]}
function grpSnap(g,dx,dy){const th=8/zoom,tx=[0,W/2,W],ty=[0,H/2,H];S.o.forEach(q=>{if(q.hide||q.t=='light'||ms.includes(q.id))return;const h=bh(q);tx.push(q.x,q.x+q.w/2,q.x+q.w);ty.push(q.y,q.y+h/2,q.y+h)});
const w=g[2]-g[0],h=g[3]-g[1],best=(o,t)=>{let m=null;o.forEach(v=>t.forEach(u=>{const e=u-v;if(Math.abs(e)<th&&(m===null||Math.abs(e)<Math.abs(m.e)))m={e,u}}));return m};
const mx=best([g[0]+dx,g[0]+dx+w/2,g[0]+dx+w],tx),my=best([g[1]+dy,g[1]+dy+h/2,g[1]+dy+h],ty);
if(mx){dx+=mx.e;gl('v',mx.u,0,H)}if(my){dy+=my.e;gl('h',my.u,0,W)}return[dx,dy]}
{const _g=box;box=function(){_g();let e=$('#gsel');if(ms.length<2){e&&(e.style.display='none');return}
if(!e){e=document.createElement('div');e.id='gsel';e.innerHTML='<i></i>';$('#sz').appendChild(e)}
const g=grpBox(ms.map(id=>S.o.find(q=>q.id==id)).filter(Boolean));Object.assign(e.style,{display:'block',left:g[0]*zoom+'px',top:g[1]*zoom+'px',width:(g[2]-g[0])*zoom+'px',height:(g[3]-g[1])*zoom+'px'});e.firstChild.textContent=`${ms.length} selected · ${Math.round(g[2]-g[0])} × ${Math.round(g[3]-g[1])}`}}
/* text boxes grow to fit their content instead of overflowing */
var _fm=null;
function textNeed(o){if(o.cv||!o.txt&&o.txt!=='')return 0;_fm=_fm||document.createElement('canvas').getContext('2d');const x=_fm;x.font=`${o.it?'italic ':''}${o.fw} ${o.fs}px '${o.font}'`;x.letterSpacing=(o.ls||0)+'px';const n=wrapT(x,String(o.txt),Math.max(10,o.w)).length;return Math.ceil(n*o.fs*(o.lh||1.1)+10)}
function fitText(o,shrink){if(!o||o.t!='text'||o.cv||o.fixed)return false;const n=textNeed(o);if(!n)return false;if(n>o.h+1||(shrink&&n<o.h-1)){o.h=n;return true}return false}
{const _rf=render;render=function(){const ed=editId?S.o.find(q=>q.id==editId):null;S.o.forEach(o=>{if(o.t=='text')fitText(o,ed&&ed.id==o.id)});_rf()}}

/* ===== Light & darkness layers =====
   One painter feeds both the editor and the export, so they always match. */
const LIGHTS={
 sun:{n:'Sun',i:'sun',c:'#ffd27a',li:.9,soft:.8,size:.9},
 glow:{n:'Glow',i:'glow',c:'#7cb4ff',li:.85,soft:.9,size:.7},
 spot:{n:'Spotlight',i:'spot',c:'#fff4d6',li:.8,soft:.5,size:.9,spread:.6},
 rays:{n:'Sun rays',i:'rays',c:'#ffe3a3',li:.7,soft:.6,size:1.2,rays:12},
 shadow:{n:'Shadow',i:'shadow',c:'#000000',li:.75,soft:.8,size:.7,dark:1},
 night:{n:'Night',i:'night',c:'#030814',li:.8,soft:.7,size:.8,dark:1}};
const LT=o=>LIGHTS[o.kind]||LIGHTS.glow;
const clamp01=v=>Math.max(0,Math.min(1,+v||0));
/* smooth radial falloff: solid up to (1-soft), then eased to zero */
function fall(g,color,a,soft){const s=Math.max(.02,clamp01(soft)),from=1-s;g.addColorStop(0,rga(color,a));for(let i=0;i<=8;i++){const t=i/8;g.addColorStop(Math.min(1,from+s*t),rga(color,a*(1-t*t*(3-2*t))))}return g}
const SPR=new Map(),N=512;
function sprite(o){
 const d=LT(o),a=clamp01(o.li??d.li),soft=o.soft??d.soft,col=o.fill||d.c,sp=o.spread??d.spread,n=Math.round(o.rays??d.rays??0),key=[o.kind,a,soft,col,sp,n].join();
 let c=SPR.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),h=N/2;
 const disc=(cx,cy,r,color,al,sf)=>{x.fillStyle=fall(x.createRadialGradient(cx,cy,0,cx,cy,r),color,al,sf);x.fillRect(0,0,N,N)};
 const mask=(cx,cy,r,sf)=>{x.globalCompositeOperation='destination-in';x.fillStyle=fall(x.createRadialGradient(cx,cy,0,cx,cy,r),'#000000',1,sf);x.fillRect(0,0,N,N);x.globalCompositeOperation='source-over'};
 if(o.kind=='sun'){disc(h,h,h,col,a,soft);disc(h,h,h*.42,col,a,.9);disc(h,h,h*.2,'#ffffff',a,.65)}
 else if(o.kind=='spot'){const half=Math.atan(.04+clamp01(sp)*.46),g=x.createConicGradient(0,h,0),mid=.25,w=half/(Math.PI*2),e=w*Math.max(.04,clamp01(soft));
  const ease=t=>a*t*t*(3-2*t),st=[[0,0]];for(let i=0;i<=8;i++)st.push([mid-w+e*i/8,ease(i/8)]);for(let i=8;i>=0;i--)st.push([mid+w-e*i/8,ease(i/8)]);st.push([1,0]);let last=0;st.forEach(([p,v])=>g.addColorStop(last=Math.max(last,clamp01(p)),rga(col,v)));x.fillStyle=g;x.fillRect(0,0,N,N);mask(h,0,N,.75)}
 else if(o.kind=='rays'){const k=Math.max(3,Math.min(40,n||12)),g=x.createConicGradient(0,h,h);for(let i=0;i<=k*2;i++)g.addColorStop(i/(k*2),rga(col,i%2?a:0));x.fillStyle=g;x.fillRect(0,0,N,N);mask(h,h,h,soft);disc(h,h,h*.3,col,a,.95)}
 else disc(h,h,h,col,a,soft);
 SPR.set(key,c);if(SPR.size>24)SPR.delete(SPR.keys().next().value);return c}
/* night: darkness over the whole scene with a soft opening where the light is */
function paintNight(c,o,CW,CH,k){
 const w=Math.max(1,Math.round(CW*k)),h=Math.max(1,Math.round(CH*k));if(c.width!=w||c.height!=h){c.width=w;c.height=h}
 const x=c.getContext('2d'),d=LT(o);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,w,h);x.fillStyle=rga(o.fill||d.c,clamp01(o.li??d.li));x.fillRect(0,0,w,h);
 x.setTransform(w/CW,0,0,h/CH,0,0);x.translate(o.x+o.w/2,o.y+o.h/2);x.rotate((o.r||0)*Math.PI/180);x.scale(Math.max(1,o.w/2),Math.max(1,o.h/2));
 x.globalCompositeOperation='destination-out';x.fillStyle=fall(x.createRadialGradient(0,0,0,0,0,1),'#000000',1,o.soft??d.soft);x.beginPath();x.arc(0,0,1,0,Math.PI*2);x.fill()}
const lightBlend=o=>LT(o).dark?'normal':'screen';
function lightExport(x,o,CW,CH){x.save();x.globalAlpha=o.o;x.globalCompositeOperation=LT(o).dark?'source-over':'screen';
 if(o.kind=='night'){const c=document.createElement('canvas');paintNight(c,o,CW,CH,1);x.drawImage(c,0,0)}
 else{x.translate(o.x+o.w/2,o.y+o.h/2);x.rotate(o.r*Math.PI/180);x.scale(o.fl||1,o.fv||1);x.drawImage(sprite(o),-o.w/2,-o.h/2,o.w,o.h)}x.restore()}
function lightDom(e,o){const night=o.kind=='night',c=document.createElement('canvas');
 Object.assign(e.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px',opacity:o.o,pointerEvents:'none',mixBlendMode:lightBlend(o),transform:night?'':`rotate(${o.r}deg) scale(${o.fl||1},${o.fv||1})`});
 if(night){paintNight(c,o,W,H,Math.min(1,960/Math.max(W,H)));c.style.cssText=`position:absolute;left:${-o.x}px;top:${-o.y}px;width:${W}px;height:${H}px`}
 else{c.width=c.height=N;c.getContext('2d').drawImage(sprite(o),0,0);c.style.cssText='position:absolute;inset:0;width:100%;height:100%'}
 e.appendChild(c);return e}
/* lights have no always-visible handle: click inside the glow (or use Layers) to select one */
function lightSync(){const cv=$('#cv'),live=new Set();
 S.o.forEach(o=>{if(o.t!='light'||o.hide)return;live.add(String(o.id));const e=cv.querySelector(`.o[data-id="${o.id}"]`);
  if(e&&o.kind=='night'){e.style.left=o.x+'px';e.style.top=o.y+'px';e.style.width=o.w+'px';e.style.height=o.h+'px';const c=e.firstChild;c.style.left=-o.x+'px';c.style.top=-o.y+'px';paintNight(c,o,W,H,Math.min(1,960/Math.max(W,H)))}
  });
 cv.querySelectorAll('.puck').forEach(p=>p.remove())}
{const _b=box;box=function(){_b();$('#cv').style.setProperty('--iz',1/zoom);lightSync()}}
function addLight(kind){const d=LIGHTS[kind],s=Math.round(Math.min(W,H)*d.size),h=s,w=kind=='spot'?Math.round(s*.8):s;
 if(swapOn())$('#swa').click();
 add({t:'light',kind,name:d.n,w,h,x:Math.round((W-w)/2),y:kind=='spot'?0:Math.round((H-h)/2),fill:d.c,li:d.li,soft:d.soft,spread:d.spread,rays:d.rays});document.body.classList.add('mp')}
/* right panel for lights */
{const _rp=rp;rp=function(){const o=get();if(!o||o.t!='light')return _rp();
 const d=LT(o),p=$('#rp'),max=Math.round(Math.max(W,H)*3);
 const R=(l,k,a,b,st,v)=>`<label class="r">${l}<input type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-l="${k}"><span>${v}</span></label>`;
 p.innerHTML=`<h4>${ic(d.i)} ${d.n}</h4><label class="r">Color<input type="color" data-l="fill" value="${esc(o.fill)}"><span></span></label>`
 +R(d.dark?'Darkness':'Brightness','li',0,1,.01,o.li??d.li)+R('Softness','soft',0,1,.01,o.soft??d.soft)+R(o.kind=='night'?'Opening':'Reach','reach',40,max,1,Math.min(max,Math.round(Math.max(o.w,o.h))))
 +(o.kind=='spot'?R('Spread','spread',0,1,.01,o.spread??d.spread):'')+(o.kind=='rays'?R('Rays','rays',3,40,1,o.rays??d.rays):'')+R('Angle','r',-180,180,1,o.r)+R('Opacity','o',0,1,.01,o.o)
 +`<div class="g2" style="margin-top:12px"><button class="b" data-la="lock">${ic('lock')}${o.lock?'Unlock':'Lock'}</button><button class="b" data-la="hide">${ic('eye-off')}Hide</button><button class="b" data-la="dup">${ic('copy')}Duplicate</button><button class="b" data-la="del">${ic('trash-2')}Delete</button></div>`;
 p.querySelectorAll('[data-l]').forEach(i=>{const k=i.dataset.l;i.oninput=()=>{const v=k=='fill'?i.value:+i.value;
   if(k=='reach'){const f=v/Math.max(o.w,o.h),cx=o.x+o.w/2,cy=o.y+o.h/2;o.w=Math.max(1,Math.round(o.w*f));o.h=Math.max(1,Math.round(o.h*f));o.x=Math.round(cx-o.w/2);o.y=Math.round(cy-o.h/2)}else o[k]=v;
   if(i.type=='range')i.nextElementSibling.textContent=i.value;RF(render)};i.onchange=()=>push()});
 p.querySelectorAll('[data-la]').forEach(b=>b.onclick=()=>{const a=b.dataset.la;if(a=='dup')return dup();if(a=='del')return del();if(a=='lock')o.lock=!o.lock;else{o.hide=true;sel=null}push();all()})}}

/* ===== Storage: see what is using space, clear it, back it up ===== */
const kb=v=>v>1073741824?(v/1073741824).toFixed(1)+' GB':v>1048576?(v/1048576).toFixed(1)+' MB':Math.max(1,Math.round(v/1024))+' KB';
const size=v=>new Blob([typeof v=='string'?v:JSON.stringify(v)||'']).size;
const lsRaw=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
document.body.insertAdjacentHTML('beforeend','<div id="sto" role="dialog" aria-modal="true" aria-label="Storage"><div class="glass"><div class="sth"><b>Storage</b><small class="mu" id="stu"></small></div><div id="stl"></div><div class="sta"><button class="b" id="stb"></button><button class="b" id="str"></button><span class="sp"></span><button class="b pri" id="stx">Done</button></div></div></div>');
function openStore(){$('#sto').style.display='flex';drawStore();$('#stx').focus()}
const closeStore=()=>$('#sto').style.display='none';
function storeRows(){const rows=tplGet().map(t=>({n:t.n,k:'Template',v:size(t),del:()=>tplDel(t)}));
 const b=brand(),logos=b.logos.length;if(logos)rows.push({n:'Brand images ('+logos+')',v:size(b.logos),del:()=>{b.logos=[];localStorage.setItem(BK,JSON.stringify(b))}});
 const lk=lsRaw('ws_fxlooks');if(lk.length>2)rows.push({n:'Saved effect looks',v:size(lk),del:()=>setLooks([])});
 const cache=['ws_gcat','ws_kp_recent'],cs=cache.reduce((a,k)=>a+(lsRaw(k)?size(lsRaw(k)):0),0);if(cs)rows.push({n:'Cache',v:cs,del:()=>cache.forEach(k=>localStorage.removeItem(k))});
 return rows.sort((a,b)=>b.v-a.v)}
function drawStore(){const rows=storeRows(),L=$('#stl');
 L.innerHTML=rows.map((r,i)=>`<div class="str"><span>${esc(r.n)}</span><small class="mu">${kb(r.v)}</small><button class="b" data-std="${i}" aria-label="Delete ${esc(r.n)}">${ic('trash-2')}</button></div>`).join('')||'<p class="mu">Nothing to clear.</p>';
 L.querySelectorAll('[data-std]').forEach(b=>b.onclick=async()=>{if(!b.classList.contains('pri')){b.classList.add('pri');b.textContent='Delete?';return}try{await rows[+b.dataset.std].del()}catch(e){toast('Could not delete')}drawStore();if(tab=='templates'||tab=='brand')lp();sched()});
 const u=$('#stu');u.textContent='';if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{if(e.quota)u.textContent=`${kb(e.usage||0)} of ${kb(e.quota)}`}).catch(()=>0)}
function backup(){const data={wishwaBackup:1,templates:tplGet(),brand:brand(),looks:lsJ('ws_fxlooks')||[]};const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));dl(u,'wishwa-backup.json');setTimeout(()=>URL.revokeObjectURL(u),5000)}
async function restoreBackup(d){try{
 const ok=t=>{try{cleanProject({...t.s,W:t.w,H:t.h});return safeData({th:t.th||''})}catch(e){return false}};
 d={...d,templates:(Array.isArray(d.templates)?d.templates:[]).filter(ok),looks:(Array.isArray(d.looks)?d.looks:[]).filter(safeData),brand:d.brand&&Object.fromEntries(['colors','grads','fonts','logos'].map(k=>[k,(Array.isArray(d.brand[k])?d.brand[k]:[]).filter(v=>safeData({[k]:v}))]))};
await tplAdd(Array.isArray(d.templates)?d.templates:[]);
 if(d.brand){const b=brand();['colors','grads','fonts','logos'].forEach(k=>{const have=new Set(b[k].map(x=>JSON.stringify(x)));(Array.isArray(d.brand[k])?d.brand[k]:[]).forEach(x=>{if(!have.has(JSON.stringify(x)))b[k].push(x)})});localStorage.setItem(BK,JSON.stringify(b))}
 if(Array.isArray(d.looks)){const l=lsJ('ws_fxlooks')||[],have=new Set(l.map(x=>JSON.stringify(x)));setLooks([...l,...d.looks.filter(x=>!have.has(JSON.stringify(x)))].slice(0,24))}
 toast('Backup restored');closeStore();setTab('templates')}catch(e){toast('Could not restore: storage is full.',{label:'Free space',fn:openStore})}}
$('#stb').innerHTML=ic('download')+'Back up';$('#str').innerHTML=ic('folder-input')+'Restore';
$('#stb').onclick=backup;$('#str').onclick=()=>$('#fj').click();$('#stx').onclick=closeStore;
$('#sto').onpointerdown=e=>{if(e.target.id=='sto')closeStore()};
addEventListener('keydown',e=>{if($('#sto').style.display=='flex'){e.stopImmediatePropagation();if(e.key=='Escape')closeStore()}},true);
ICN();loadStore();
