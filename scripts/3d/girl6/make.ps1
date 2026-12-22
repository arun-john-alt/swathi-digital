$ErrorActionPreference='Continue'
& 'C:\Users\aj\Downloads\Clients extractor\.venv\Scripts\python.exe' 'C:\Users\aj\Downloads\Clients extractor\output\swathi-3d-idea\build\parts.py' 2>&1 | Select-Object -Last 4
if ($LASTEXITCODE) { exit 1 }
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -P 'C:\Users\aj\Downloads\Clients extractor\output\swathi-3d-idea\build\bl_ao.py' -- 'C:\Users\aj\Downloads\Clients extractor\output\swathi-3d-idea\build' 2>&1 | Select-String '^AO|Error|Traceback'
& 'C:\Users\aj\Downloads\Clients extractor\.venv\Scripts\python.exe' 'C:\Users\aj\Downloads\Clients extractor\output\swathi-3d-idea\build\pack.py' 'C:\Users\aj\Downloads\swathi-digital\public\samples\swathi-3d' girl7.glb eyes6.webp 2>&1 | Select-String '^model|Error|line'
