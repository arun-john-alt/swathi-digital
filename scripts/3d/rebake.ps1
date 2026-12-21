# Put the drawing's face and front onto the new model: front view -> line the drawing up -> cut it out -> bake.
param([string]$Drawing, [string]$Model = "h1")
$sw = $PSScriptRoot; $py = "C:\Users\aj\Downloads\Clients extractor\.venv\Scripts\python.exe"; Set-Location $sw
New-Item -ItemType Directory -Force "$sw\old1" | Out-Null
foreach ($f in "girl-1.png","girl-1-src.jpg","girl-1-box.json","girl-1-map.json","girl-1-proj.png","baked.png") { if ((Test-Path $f) -and -not (Test-Path "old1\$f")) { Copy-Item $f "old1\$f" } }
Copy-Item $Drawing "$sw\girl-1.png" -Force
& $py srcbox.py $sw
& $py -c "
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    p = b.new_page(viewport={'width': 800, 'height': 800})
    p.goto('http://localhost:4395/ortho2.html?m=$Model', wait_until='load')
    p.wait_for_function('document.title.startsWith(\'ready\') || document.title.startsWith(\'error\')', timeout=90000)
    size = p.evaluate('window.__orthoSize')
    p.set_viewport_size({'width': size[0], 'height': size[1]})
    p.wait_for_timeout(700)
    p.screenshot(path='ortho-$Model.png')
    print('front view', size, p.title())
    b.close()
"
& $py align2.py $sw $Model
& $py mkproj.py $sw $Model
& $py bake.py $sw $Model "$sw\$Model-baked.glb"
