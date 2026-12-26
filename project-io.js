/* Validates imported data before it can touch the open project. */
(()=>{
const TYPES=['text','img','rect','ellipse','poly','line','glass','solid','light'];
const NUM=['x','y','w','h','r','o','fs','fw','ls','lh','sw','cz','cx','cy','iw','ih','a','vg','fe','cv','gb','gt','rx','ry','sx','sy','sz','sh3','gs','li','soft','spread','rays','fl','fv','gid'];
const FREE=['txt','name','nm','n','credit'];
const safe=(v,k,d=0)=>{if(d>8)throw new Error('File is nested too deeply');
 if(typeof v=='string'){if(FREE.includes(k))return;if(k=='th'||k=='src'||k=='tex'||k=='orig'||k=='logos'){if(/["<>\\]/.test(v))throw new Error('Unsafe image address');return}
  if(k=='link'){if(v&&!/^(https?:\/\/[^"<>]*|#)$/i.test(v))throw new Error('Unsafe link');return}
  if(/[<>"`]/.test(v)||(k=='font'&&v.includes("'")))throw new Error('Unsafe value in "'+k+'"')}
 else if(v&&typeof v=='object')for(const i in v)safe(v[i],Array.isArray(v)?k:i,d+1)};
window.safeData=v=>{try{safe(v,'');return true}catch(e){return false}};
window.overlayKeys=ui=>{const h=e=>{if(!ui.isConnected)return removeEventListener('keydown',h,true);e.stopImmediatePropagation();const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(mod&&(k=='z'||k=='y')){e.preventDefault();ui.querySelector(`[data-a=${k=='y'||e.shiftKey?'redo':'undo'}]`)?.click()}else if(k=='escape')ui.querySelector('[data-a=cancel]')?.click()};addEventListener('keydown',h,true)};
window.cleanProject=j=>{
 if(!j||!Array.isArray(j.o)||!j.bg||typeof j.bg!='object')throw new Error('Not a Wishwa project');
 safe(j,'');const ids=new Set();let next=Math.max(0,...j.o.map(o=>+(o&&o.id)||0))+1;
 const o=j.o.map(s=>{if(!s||typeof s!='object'||!TYPES.includes(s.t))throw new Error('Unknown object in file');
  const q={x:0,y:0,r:0,o:1,rad:0,f:{},fill:'#1a73e8',c2:'#4c8df6',sw:0,stroke:'#ffffff',name:s.t,...s};
  for(const k of NUM)if(q[k]!=null){q[k]=Number(q[k]);if(!Number.isFinite(q[k]))throw new Error('Bad number "'+k+'"')}
  if(!(q.w>0&&q.h>0))throw new Error('Object without a size');
  if(q.t=='text')Object.assign(q,{fs:q.fs||60,fw:q.fw||700,font:q.font||'Inter',ls:q.ls||0,lh:q.lh||1.1,al:q.al||'left',txt:String(q.txt??'')});
  if(!Number.isInteger(q.id)||ids.has(q.id))q.id=next++;ids.add(q.id);return q});
 const size=(v,d)=>v>=16&&v<=8000?Math.round(v):d;
 return{S:{o,bg:{c:'#0a0a0a',c2:'#0a0a0a',g:0,a:135,...j.bg},nm:String(j.nm||'')},W:size(+j.W,1280),H:size(+j.H,720)}};
})();
