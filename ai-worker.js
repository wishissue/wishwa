/* Background removal, off the main thread. Images never leave the device. */
let missing=0;try{importScripts('vendor/ort/ort.wasm.min.js');ort.env.wasm.wasmPaths=new URL('vendor/ort/',self.location).href}catch(e){missing=1}
const MODELS={standard:{files:['silueta.onnx'],size:320,mean:[.485,.456,.406],std:[.229,.224,.225],byMax:true},
 high:{files:['isnet.part0','isnet.part1'],size:1024,mean:[.5,.5,.5],std:[1,1,1]}};
async function load(name){const url='models/'+name;let c,r;try{c=await caches.open('wishwa-ai-v1');r=await c.match(url)}catch(e){}
 if(!r){r=await fetch(url);if(!r.ok)throw new Error('Model file missing: '+url);if(c)try{await c.put(url,r.clone())}catch(e){}}
 const total=+r.headers.get('content-length')||0,parts=[],rd=r.body.getReader();let n=0;
 for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;if(total)postMessage({status:'Loading model '+Math.round(n/total*100)+'%'})}
 return new Blob(parts)}
/* object selection: encode the image once, then answer each click or box quickly */
let sam;
const session=async n=>ort.InferenceSession.create(new Uint8Array(await (await load(n)).arrayBuffer()));
async function samStart(blob){const enc=await session('sam-encoder.onnx'),dec=await session('sam-decoder.onnx'),bmp=await createImageBitmap(blob),k=Math.min(1,1024/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k);
 postMessage({status:'Analysing image…'});const x=new OffscreenCanvas(w,h).getContext('2d');x.drawImage(bmp,0,0,w,h);const d=x.getImageData(0,0,w,h).data,f=new Float32Array(3*w*h);for(let i=0;i<w*h;i++)for(let c=0;c<3;c++)f[c*w*h+i]=d[i*4+c]/255;
 const e=await enc.run({batched_images:new ort.Tensor('float32',f,[1,3,h,w])});enc.release();sam={dec,w,h,emb:e.image_embeddings};postMessage({ready:1})}
/* points are fractions of the image; labels: 1 = click, 2 and 3 = box corners */
async function samPick(pts,labels){const{dec,w,h,emb}=sam,n=pts.length;
 const o=await dec.run({image_embeddings:emb,batched_point_coords:new ort.Tensor('float32',Float32Array.from(pts.flatMap(p=>[p[0]*w,p[1]*h])),[1,1,n,2]),batched_point_labels:new ort.Tensor('float32',Float32Array.from(labels),[1,1,n]),orig_im_size:new ort.Tensor('int64',BigInt64Array.from([BigInt(h),BigInt(w)]),[2])});
 const s=o.iou_predictions.data,m=o.output_masks.data;
 /* a mask that runs along the picture's edges is usually the background, so score it down */
 const edge=k=>{let c=0;for(let x=0;x<w;x++)c+=(m[k*w*h+x]>0)+(m[k*w*h+(h-1)*w+x]>0);for(let y=0;y<h;y++)c+=(m[k*w*h+y*w]>0)+(m[k*w*h+y*w+w-1]>0);return c/(2*(w+h))};
 const score=[...s].map((v,k)=>v-edge(k));let b=0;score.forEach((v,i)=>{if(v>score[b])b=i});const a=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)a[i*4+3]=m[b*w*h+i]>0?255:0;postMessage({mask:new ImageData(a,w,h)})}
onmessage=async({data})=>{const{blob,quality}=data;try{
 if(missing)throw new Error('The AI files are not on this site yet (vendor/ort). Check the Fetch AI files action on GitHub');
 if(data.samStart)return await samStart(data.samStart);if(data.pts)return await samPick(data.pts,data.labels);
 const M=MODELS[quality]||MODELS.standard,S=M.size,bytes=[];for(const f of M.files)bytes.push(await load(f));
 const session=await ort.InferenceSession.create(new Uint8Array(await new Blob(bytes).arrayBuffer()));bytes.length=0;
 postMessage({status:'Removing background…'});
 const bmp=await createImageBitmap(blob),sm=new OffscreenCanvas(S,S),x=sm.getContext('2d');x.drawImage(bmp,0,0,S,S);
 const d=x.getImageData(0,0,S,S).data,f=new Float32Array(3*S*S);let max=255;if(M.byMax){max=1;for(let i=0;i<d.length;i+=4)max=Math.max(max,d[i],d[i+1],d[i+2])}
 for(let i=0;i<S*S;i++)for(let k=0;k<3;k++)f[k*S*S+i]=(d[i*4+k]/max-M.mean[k])/M.std[k];
 const out=(await session.run({[session.inputNames[0]]:new ort.Tensor('float32',f,[1,3,S,S])}))[session.outputNames[0]].data;
 let lo=Infinity,hi=-Infinity;for(const v of out){if(v<lo)lo=v;if(v>hi)hi=v}
 const mask=x.createImageData(S,S);for(let i=0;i<S*S;i++)mask.data[i*4+3]=(out[i]-lo)/(hi-lo||1)*255;x.putImageData(mask,0,0);
 const full=new OffscreenCanvas(bmp.width,bmp.height),y=full.getContext('2d');y.drawImage(bmp,0,0);y.globalCompositeOperation='destination-in';y.drawImage(sm,0,0,bmp.width,bmp.height);
 postMessage({done:await full.convertToBlob({type:'image/png'})})
}catch(e){postMessage({error:String(e&&e.message||e)})}};
