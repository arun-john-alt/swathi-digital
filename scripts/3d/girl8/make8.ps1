$ErrorActionPreference='Continue'
$w='C:\Users\aj\Downloads\Clients extractor\output\swathi-3d-idea\build8'; $py='C:\Users\aj\Downloads\Clients extractor\.venv\Scripts\python.exe'
& $py "$w\head8.py"
if ($LASTEXITCODE) { exit 1 }
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b -P "$w\..\build\bl_ao.py" -- $w 2>&1 | Select-String '^AO|Error|Traceback'
& $py "$w\pack8.py" 'C:\Users\aj\Downloads\swathi-digital\public\samples\swathi-3d' girl10.glb eyes8.webp
