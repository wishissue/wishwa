/* .wishwa = ZIP with manifest.json, project.json, assets/ (images) and fonts/ (uploaded fonts used). */
(()=>{
const DB=()=>new Promise((ok,no)=>{const r=indexedDB.open('ws_fonts',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'n'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const fontTx=async(mode,fn)=>{const d=await DB();return new Promise((ok,no)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>{d.close();ok(r.result)};t.onerror=()=>no(t.error)})};
const url=(u8,type)=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(new Blob([u8],{type}))});
window.packProject=async()=>{
 const files={},seen=new Map(),assets={},jobs=[];
 const project=JSON.parse(JSON.stringify({...S,W,H},(k,v)=>{if((k=='src'||k=='tex'||k=='orig')&&typeof v=='string'&&v.startsWith('data:')){let n=seen.get(v);if(!n){n='assets/'+seen.size;seen.set(v,n);jobs.push(fetch(v).then(r=>r.blob()).then(async b=>{assets[n]=b.type;files[n]=[new Uint8Array(await b.arrayBuffer()),{level:0}]}))}return'asset:'+n}return v}));
 await Promise.all(jobs);
 const used=new Set(S.o.filter(o=>o.t=='text').map(o=>o.font)),fonts=[];
 let rows=[];try{rows=await fontTx('readonly',s=>s.getAll())}catch(e){}
 rows.filter(r=>used.has(r.n)).forEach((r,i)=>{files['fonts/'+i]=new Uint8Array(r.buf);fonts.push({n:r.n,file:'fonts/'+i,type:r.type})});
 const text=o=>fflate.strToU8(JSON.stringify(o));
 files['manifest.json']=text({format:'wishwa',version:1,assets,fonts,google:MYF.g.filter(f=>used.has(f.n))});
 files['project.json']=text(project);
 return new Blob([fflate.zipSync(files)],{type:'application/zip'})};
window.unpackProject=async file=>{
 let total=0;const z=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{if((total+=f.originalSize)>5e8)throw new Error('Project is too large');return true}});
 const read=n=>{if(!z[n])throw new Error('Project file is incomplete');return JSON.parse(fflate.strFromU8(z[n]))};
 const m=read('manifest.json');if(m.format!='wishwa'||m.version!==1)throw new Error('Unsupported project version');
 const urls={};for(const[n,type]of Object.entries(m.assets||{})){if(!z[n])throw new Error('Project file is missing an image');urls['asset:'+n]=await url(z[n],type)}
 const j=JSON.parse(fflate.strFromU8(z['project.json']||new Uint8Array()),(k,v)=>(k=='src'||k=='tex'||k=='orig')&&typeof v=='string'&&v.startsWith('asset:')?urls[v]??'"missing':v);
 const named=f=>f&&typeof f.n=='string'&&safeData({font:f.n});
 /* called only after the project has passed validation */
 const addFonts=async()=>{
  for(const f of (m.fonts||[]).filter(named)){if(FONTS.includes(f.n)||!z[f.file])continue;try{const buf=z[f.file].slice().buffer,ff=new FontFace(f.n,buf.slice(0));await ff.load();document.fonts.add(ff);FONTS.push(f.n);MYF.c.push({n:f.n});await fontTx('readwrite',s=>s.put({n:f.n,buf,type:String(f.type||'')}))}catch(e){toast('Could not load font '+f.n)}}
  for(const f of (m.google||[]).filter(named)){if(FONTS.includes(f.n))continue;const w=(Array.isArray(f.w)?f.w:[]).map(Number).filter(Boolean),l=document.createElement('link');l.rel='stylesheet';l.dataset.gf=f.n;l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f.n)+(w.length?':wght@'+w.join(';'):'')+'&display=swap';document.head.appendChild(l);FONTS.push(f.n);MYF.g.push({n:f.n,w,c:''});try{localStorage.setItem('ws_gf',JSON.stringify(MYF.g))}catch(e){}}
  render()};
 return{j,addFonts}};
})();
