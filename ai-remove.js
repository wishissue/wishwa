/* Remove Background button and AI settings. The model loads only when first used. */
(()=>{
const cfg=()=>{try{return JSON.parse(localStorage.getItem('ws_ai'))||{}}catch(e){return{}}};
const save=c=>{try{localStorage.setItem('ws_ai',JSON.stringify(c))}catch(e){}};
const AGREE='High quality model (IS-Net)\n\n• It runs on your device. Your images are not uploaded or used for training.\n• It was trained on data licensed for non-commercial use. Check this before using results commercially.\n• It downloads 179 MB and can use over 1 GB of memory.\n\nUse the high quality model?';
window.setAiQuality=q=>{const c=cfg();if(q=='high'&&!c.agreed){if(!confirm(AGREE))return c.q||'standard';c.agreed=1}c.q=q;save(c);return q};
let busy=false;
window.removeBackground=async o=>{if(busy)return toast('Background removal is already running');const src=o.src,quality=cfg().q||'standard';
 if(quality=='high'&&navigator.deviceMemory<4)return toast('Not enough memory for High quality. Choose Standard in AI settings.');
 busy=true;let w;const s=document.createElement('div');s.id='aistat';s.setAttribute('role','status');s.style.cssText='position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9998;background:var(--pn);color:var(--tx);border:1px solid var(--gb);border-radius:12px;padding:10px 16px';s.textContent='Preparing…';document.body.appendChild(s);
 try{const blob=await(await fetch(src)).blob();w=new Worker('ai-worker.js');
  const out=await new Promise((ok,no)=>{w.onerror=e=>no(new Error(e.message||'Could not start'));w.onmessage=({data:d})=>{if(d.status)s.textContent=d.status;else if(d.error)no(new Error(d.error));else ok(d.done)};w.postMessage({blob,quality})});
  const url=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(out)});
  if(!S.o.includes(o)||o.src!==src)return toast('Image changed, result discarded');
  o.orig=o.orig||src;o.src=url;push();all();toast('Background removed')}
 catch(e){console.warn(e);toast('Background removal failed: '+e.message)}
 finally{w&&w.terminate();s.remove();busy=false}};
{const _rp=rp;rp=function(){_rp();const o=get();if(!o||o.t!='img'||!o.src)return;const d=document.createElement('div');d.style.marginBottom='8px';
 d.innerHTML='<button class="b" data-rm>Remove Background</button>'+(o.orig?' <button class="b" data-back>Restore original</button>':'')+'<details><summary class="mu">AI settings</summary><select data-q><option value="standard">Standard (on device)</option><option value="high">High quality (on device)</option></select></details>';
 const q=d.querySelector('[data-q]');q.value=cfg().q||'standard';q.onchange=e=>{e.stopPropagation();q.value=setAiQuality(q.value)};q.oninput=e=>e.stopPropagation();
 d.querySelector('[data-rm]').onclick=()=>removeBackground(o);const b=d.querySelector('[data-back]');if(b)b.onclick=()=>{o.src=o.orig;delete o.orig;delete o.painted;push();all()};
 $('#rp').prepend(d)}}
})();
