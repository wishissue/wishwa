"""Run from the repo root: python3 tests/test_core.py (needs Playwright + Chromium)."""
import subprocess,sys,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8799'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);fails=[]
def check(n,v):
    print('PASS' if v else 'FAIL',n);v or fails.append(n)
try:
 with sync_playwright() as p:
  pg=p.chromium.launch().new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.route('**/*fonts.g*/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
  pg.goto('http://localhost:8799');pg.wait_for_function('window.__fxReady===1');time.sleep(1)
  for name,o in [('long word',dict(txt='Supercalifragilisticexpialidocious',w=300,fs=60)),('italic',dict(txt='fjgyf',w=150,fs=80,it=1)),('tight lines',dict(txt='Ågjy\nÅgjy',w=400,fs=80,lh=.7))]:
    r=pg.evaluate('''c=>{S={o:[],bg:{c:'#000',c2:'#000',g:0,a:135}};add({t:'text',font:'Courier New',fw:700,fill:'#ffffff',al:'left',ls:0,lh:1.1,h:80,x:400,y:250,...c});all();
     const o=S.o[0],L=renderLayer(o),d=L.cv.getContext('2d').getImageData(0,0,L.cv.width,L.cv.height).data,W_=L.cv.width,H_=L.cv.height;let edge=0;for(let y=0;y<H_;y++)for(let x=0;x<W_;x++)if((!x||!y||x==W_-1||y==H_-1)&&d[(y*W_+x)*4+3]>20)edge++;
     return{edge,canvas:!!document.querySelector('#cv .o canvas'),h:o.h}}''',o)
    check(name+': editor uses the export canvas, nothing cut',r['canvas'] and r['edge']==0)
  state=lambda:pg.evaluate('JSON.stringify([S.o,S.bg,W,H])')
  def imp(t):
    pg.set_input_files('#fj',files=[{'name':'a.json','mimeType':'application/json','buffer':t.encode()}]);time.sleep(.5)
  before=state();base=dict(id=1,t='rect',x=1,y=1,w=50,h=50)
  for n,bad in [('not JSON','{'),('null object','{"o":[null],"bg":{}}'),('script in number',json.dumps({'o':[{**base,'x':'"><img src=x onerror="window.PWN=1">'}],'bg':{}})),('script in type',json.dumps({'o':[{**base,'t':'<img src=x onerror=window.PWN=1>'}],'bg':{}}))]:
    imp(bad);check('rejects '+n,state()==before and not pg.evaluate('!!window.PWN'))
  good=pg.evaluate('JSON.stringify({...S,W,H})');pg.evaluate('()=>{S.o=[];all()}');imp(good)
  a,b=json.loads(state()),json.loads(before);same=a[2:]==b[2:] and len(a[0])==len(b[0]) and all(x.get(k)==v for x,y in zip(a[0],b[0]) for k,v in y.items()) and all(a[1][k]==v for k,v in b[1].items())
  check('valid export imports again',same);same or print(b,a,pg.evaluate('document.querySelector("#ts").textContent'))
  check('built-in templates pass validation',pg.evaluate('TPL.every(t=>{try{const n=norm(t);cleanProject({o:n.o,bg:n.bg,W:t.w,H:t.h});return true}catch(e){console.log(e);return false}})'))
  for i in range(3):
    check(f'template {i} loads and exports',pg.evaluate('async i=>{loadT(TPL[i]);const c=await drawAll();return c.width==W}',i))
  r=pg.evaluate('''()=>{S.o=[];add({t:'text',txt:'one two three four five six',font:'Courier New',fs:60,fw:700,ls:0,lh:1.1,al:'left',w:300,h:90,fixed:1});const o=S.o[0],e=()=>document.querySelector('#cv .o');
   const warn=e().style.outlineStyle=='dashed',L=renderLayer(o),below=L.cv.getContext('2d').getImageData(0,L.P+o.h+1,L.cv.width,L.cv.height-L.P-o.h-1).data.some((v,i)=>i%4==3&&v>20);
   document.querySelector('#rp [data-fit]').click();return{warn,below,h:o.h,fits:!textOverflows(o),clear:e().style.outlineStyle!='dashed'}}''')
  check('fixed box crops and warns',r['warn'] and not r['below']);check('Fit text works',r['fits'] and r['clear'] and r['h']==90)
  pg.evaluate('''async()=>{const c=document.createElement('canvas');c.width=c.height=8;c.getContext('2d').fillRect(0,0,4,4);S.o=[];add({t:'img',src:c.toDataURL(),iw:8,ih:8,w:80,h:80});add({t:'text',txt:'hi',w:200,h:80,fs:40,font:'Arial'});push()}''')
  want=state();blob=bytes(pg.evaluate('async()=>[...new Uint8Array(await (await packProject()).arrayBuffer())]'))
  def impw(b):
    pg.set_input_files('#fj',files=[{'name':'a.wishwa','mimeType':'application/zip','buffer':b}]);time.sleep(.8)
  pg.evaluate('()=>{S.o=[];all()}');impw(blob)
  got=json.loads(state());w=json.loads(want);check('project file round trip',all(x.get(k)==v for x,y in zip(got[0],w[0]) for k,v in y.items()) and len(got[0])==2)
  kept=state();impw(blob[:len(blob)//2]);check('damaged project file rejected',state()==kept)
  pg.evaluate("()=>{S.o=[];add({t:'text',txt:'GOLD',font:'Arial',fs:200,fw:800,fill:'#ffffff',w:600,h:260,x:100,y:100});endEdit();sel=S.o[0].id;all()}")
  HASH=px='async()=>{const d=(await drawAll()).getContext("2d").getImageData(100,100,600,260).data;let h=0;for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)|0;return h}'
  plain=pg.evaluate(px);pg.click('#edittex');pg.set_viewport_size({'width':1280,'height':800})
  with pg.expect_file_chooser() as fc: pg.click('#tex [data-a=add]')
  fc.value.set_files('screenshots/'+__import__('os').listdir('screenshots')[0]);time.sleep(1)
  pg.select_option('#tex [data-blend]','overlay');pg.screenshot(path='/tmp/tex.png');pg.click('#tex [data-a=ok]');time.sleep(.5)
  done=pg.evaluate(px);check('texture changes the export',done!=plain and pg.evaluate('S.o[0].mat.layers.length')==2)
  blob=bytes(pg.evaluate('async()=>[...new Uint8Array(await (await packProject()).arrayBuffer())]'))
  pg.evaluate('()=>{S.o=[];all()}');impw(blob);check('texture survives project save and reopen',pg.evaluate(px)==done)
  import os,base64
  if os.path.exists('models/silueta.onnx') and os.path.exists('/tmp/photo.jpg'):
    u='data:image/jpeg;base64,'+base64.b64encode(open('/tmp/photo.jpg','rb').read()).decode()
    pg.evaluate("u=>{S.o=[];add({t:'img',src:u,iw:640,ih:415,w:640,h:415});sel=S.o[0].id;all()}",u)
    alpha="async()=>{const i=new Image();i.src=S.o[0].src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let z=0;for(let k=3;k<d.length;k+=4)z+=d[k]<20;return[i.width,i.height,z/(d.length/4)]}"
    asked=[];answer=[False];pg.on('dialog',lambda d:(asked.append(1),d.accept() if answer[0] else d.dismiss()))
    check('declining keeps Standard',pg.evaluate("setAiQuality('high')")=='standard')
    for q in ['standard','high']:
      if q=='high':
        pg.click('#rp [data-back]');answer[0]=True;pg.evaluate("setAiQuality('high')");pg.evaluate("setAiQuality('standard');setAiQuality('high')")
      t=time.time();pg.click('#rp [data-rm]');pg.wait_for_function('S.o[0].orig',timeout=120000);w_,h_,z=pg.evaluate(alpha)
      print(q,'seconds',round(time.time()-t,1),'transparent share',round(z,2));check(q+' removal: same size, transparent background',(w_,h_)==(640,415) and .2<z<.9)
    check('agreement asked once after accepting',len(asked)==2)
    pg.click('#rp [data-back]');check('original restored',pg.evaluate('S.o[0].src')==u)
  if os.path.exists('models/sam-encoder.onnx') and os.path.exists('/tmp/photo.jpg'):
    pg.click('#rp [data-sel]')
    def drag(a,b):
      r=pg.locator('#objsel canvas').bounding_box();at=lambda p:(r['x']+p[0]*r['width'],r['y']+p[1]*r['height']);pg.mouse.move(*at(a));pg.mouse.down();pg.mouse.move(*at(b),steps=4);pg.mouse.up()
    share=lambda:pg.evaluate('selShare()')
    pg.click('#objsel [data-t=rect]');drag((0,0),(.5,.999));a=share();check('rectangle selects',.45<a<.55)
    pg.click('#objsel [data-m=sub]');drag((0,0),(.25,.999));check('subtract',.2<share()<.3)
    pg.click('#objsel [data-a=invert]');check('invert',.7<share()<.8)
    pg.click('#objsel [data-a=clear]');pg.click('#objsel [data-m=add]');pg.click('#objsel [data-t=auto]');t=time.time();drag((.02,.02),(.98,.98));pg.wait_for_function('selShare()>0.05',timeout=120000);check('auto box picks the person, not the background',.15<share()<.45)
    print('auto select seconds',round(time.time()-t,1),'share',round(share(),2));pg.screenshot(path='/tmp/sel.png')
    pg.click('#objsel [data-a=keep]');pg.wait_for_function('!document.querySelector("#objsel")');check('keep selection makes a cutout, original kept',pg.evaluate('!!S.o[0].orig&&S.o[0].src!==S.o[0].orig'))
  pg.evaluate("()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle='#336699';x.fillRect(0,0,200,200);S.o=[];add({t:'img',src:c.toDataURL(),iw:200,ih:200,w:200,h:200});sel=S.o[0].id;all()}")
  src0=pg.evaluate('S.o[0].src')
  def pdrag(box,a,b):
    r=pg.locator(box+' canvas').bounding_box();at=lambda p:(r['x']+p[0]*r['width'],r['y']+p[1]*r['height']);pg.mouse.move(*at(a));pg.mouse.down();pg.mouse.move(*at(b),steps=8);pg.mouse.up()
  pg.click('#rp [data-sel]');pg.click('#objsel [data-t=rect]');pdrag('#objsel',(0,0),(.5,.999));pg.click('#objsel [data-a=paint]')
  px=lambda X,Y:pg.evaluate('([x,y])=>[...document.querySelector("#objpaint canvas").getContext("2d").getImageData(x,y,1,1).data]',[X,Y])
  before=px(50,100)
  for tool in ['paint','glow','soft','high','shadow','erase','blur']:
    pg.select_option('#objpaint [data-r=tool]',tool);pdrag('#objpaint',(.1,.5),(.9,.5))
    changed=px(50,100)!=before;outside=px(150,100)
    check(tool+': stays inside selection',outside==before and (changed or tool=='blur'))
    pg.click('#objpaint [data-a=undo]');check(tool+': undo',px(50,100)==before)
  pg.click('#objpaint [data-a=redo]');pg.select_option('#objpaint [data-r=tool]','paint');pg.click('#objpaint [data-a=fill]');filled=px(50,100)
  check('fill selection',filled!=before and px(150,100)==before)
  pg.click('#objpaint [data-a=del]');check('delete selected pixels',px(50,100)[3]==0 and px(150,100)==before)
  pg.click('#objpaint [data-a=ok]');check('paint applies, original kept',pg.evaluate('S.o[0].orig')==src0 and pg.evaluate('S.o[0].src')!=src0)
  up=pg.evaluate('''async()=>{const f=async(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const b=await new Promise(r=>c.toBlob(r,'image/png'));const i=new Image();i.src=await keepFull(new File([b],'a.png',{type:'image/png'}));await i.decode();return [i.width,i.height]};return [await f(3000,2000),await f(6000,4000)]}''')
  check('uploads keep resolution up to the cap',up[0]==[3000,2000] and max(up[1])<=4096 and up[1][0]*up[1][1]<=12.6e6)
  pg.evaluate("()=>{S.o=[];add({t:'rect',x:100,y:100,w:400,h:200,mat:{layers:[{gen:'gold',tile:1},{gen:'fabric',tile:1}],amt:1}})}")
  a=pg.evaluate(HASH);pg.evaluate("()=>{S.o[0].mat.layers[1].mk={type:'left'};all()}");check('layer mask changes the result',pg.evaluate(HASH)!=a)
  pg.evaluate("()=>{const c=document.createElement('canvas');c.width=c.height=300;const x=c.getContext('2d');x.fillStyle='#222';x.fillRect(0,0,300,300);x.fillStyle='#eee';x.fillRect(0,0,160,300);S.o=[];add({t:'img',src:c.toDataURL(),iw:300,ih:300,w:300,h:300});sel=S.o[0].id;all()}")
  pg.click('#rp [data-sel]');pg.click('#objsel [data-t=rect]');pdrag('#objsel',(0,0),(.51,.999));a=pg.evaluate('selShare()');pg.click('#objsel [data-a=refine]');b=pg.evaluate('selShare()')
  print('refine share',round(a,3),'->',round(b,3));check('refine edges snaps to the picture edge',abs(b-160/300)<abs(a-160/300));pg.click('#objsel [data-a=cancel]')
  pg.evaluate("()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle='#336699';x.fillRect(0,0,200,200);S.o=[];add({t:'img',src:c.toDataURL(),iw:200,ih:200,w:200,h:200,x:0,y:0});sel=S.o[0].id;push();all()}")
  mid="async()=>[...(await drawAll()).getContext('2d').getImageData(100,100,1,1).data].slice(0,3)"
  orig=pg.evaluate(mid);pg.click('#edittex');check('opening textures leaves an image unchanged',pg.evaluate('!S.o[0].mat'))
  pg.select_option('#tex [data-pre]','gold');pg.click('#tex [data-a=ok]');blended=pg.evaluate(mid);check('texture blends with original colours',blended!=orig and blended[2]>20)
  n=pg.evaluate('JSON.stringify(S.o)');pg.click('#rp [data-paint]');sh=lambda:pg.evaluate('document.querySelector("#objpaint canvas").toDataURL()');a=sh();pdrag('#objpaint',(.1,.5),(.9,.5));b=sh()
  pg.keyboard.press('Control+z');check('Ctrl+Z undoes the stroke only',sh()==a and pg.evaluate('JSON.stringify(S.o)')==n)
  pg.keyboard.press('Control+Shift+Z');check('Ctrl+Shift+Z redoes',sh()==b);pg.click('#objpaint [data-a=ok]');time.sleep(.5)
  check('paint shows on a textured image',pg.evaluate(mid)!=blended)
  check('no page errors',not errs);errs and print(errs[:3])
finally: srv.terminate()
sys.exit(bool(fails))
