# Wishwa upgrade notes

## Run
`python3 -m http.server 8000`, then open http://localhost:8000. If `models/` or `vendor/ort/` is missing, run `python3 tools/get-ai-files.py` first (about 240 MB) and commit the files for hosting.

On GitHub, the **Fetch AI files** action adds these files after a push. If it fails with a permission error, allow read and write under Settings, Actions, General, Workflow permissions, then re-run it.

## Added
Safe import, matching editor and export text, fixed-size boxes, `.wishwa` projects, textures and materials with masks, background removal, object selection with edge refinement, painting, uploads kept up to about 12 megapixels.

## Tested
`python3 tests/test_core.py`, Chromium only, single CPU core. Not tested: Safari, Firefox, phones, touch, a real GPU, right-to-left and curved text, custom brush images.

## Limits
- Material lighting is an artistic effect, not physically based.
- Auto selection and background removal are imperfect on hair, thin parts and busy backgrounds.
- High quality removal uses a model trained on non-commercial data and needs over 1 GB of memory.
- Paint and selection on 12 megapixel images use a lot of memory and may be slow.
- Cut-outs and paint are saved as a new image plus the original, not as separate editable layers.
- Stock photos are still limited to 1600 px.
