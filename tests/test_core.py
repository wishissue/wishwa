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
  check('no page errors',not errs);errs and print(errs[:3])
finally: srv.terminate()
sys.exit(bool(fails))
