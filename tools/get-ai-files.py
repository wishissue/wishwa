"""Downloads the AI runtime and models (about 240 MB) into vendor/ort and models/. Run once from the repo root."""
import hashlib,io,os,tarfile,urllib.request
SUMS={"models/sam-encoder.onnx":"84ed466ffcc5c1f8d08409bc34a23bb364ab2c15e402cb12d4335a42be0e0951","models/sam-decoder.onnx":"a62f8fa5ea080447c0689418d69e58f1e83e0b7adf9c142e2bd9bcc8045c0b11","models/isnet.part0":"8de4bceb73ad369830268fc668808113786dc9f64bcda8e90984094fe7edb2e3","models/isnet.part1":"7ce987361b668414a902b9028dec5c2e7ce45edb76d27e02712d508bc5ab37c6","models/silueta.onnx":"75da6c8d2f8096ec743d071951be73b4a8bc7b3e51d9a6625d63644f90ffeedb","vendor/ort/ort-wasm-simd-threaded.mjs":"30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3","vendor/ort/ort-wasm-simd-threaded.wasm":"4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d","vendor/ort/ort.wasm.min.js":"b8a78c408c40da65fdc8ba0846f7b2948e92a4c6d6b23cc8e4165e428ad95443",}
get=lambda u:urllib.request.urlopen(u).read()
def save(path,data):
    if hashlib.sha256(data).hexdigest()!=SUMS[path]: raise SystemExit('Checksum mismatch: '+path)
    os.makedirs(os.path.dirname(path),exist_ok=True);open(path,'wb').write(data);print('ok',path)
t=tarfile.open(fileobj=io.BytesIO(get('https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.31.1.tgz')))
for p in SUMS:
    if p.startswith('vendor/'): save(p,t.extractfile('package/dist/'+os.path.basename(p)).read())
for n in ['encoder','decoder']: save(f'models/sam-{n}.onnx',get(f'https://raw.githubusercontent.com/yformer/EfficientSAM/d525f622e6f640acf5a0fc37c7ca1f243da5bde0/weights/efficient_sam_vitt_{n}.onnx'))
B='https://github.com/danielgatis/rembg/releases/download/v0.0.0/'
save('models/silueta.onnx',get(B+'silueta.onnx'))
d=get(B+'isnet-general-use.onnx')
save('models/isnet.part0',d[:90000000]);save('models/isnet.part1',d[90000000:])
