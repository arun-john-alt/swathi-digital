import sys
sys.path.insert(0, sys.argv[1])
from gr import Space
from PIL import Image
P = ("3D cartoon character render in the style of a modern animated feature film, a cute cheerful young Indian woman, "
     "long dark wavy hair, big warm brown eyes, friendly smile, small bindi, wearing a teal salwar kurta with a light teal dupatta and pink trim, "
     "full body from head to feet, standing straight facing the camera, arms relaxed slightly away from the body, "
     "soft studio lighting, plain white background, smooth stylized skin, high detail, character design sheet front view")
sp = Space('black-forest-labs-flux-1-schnell.hf.space')
ims = []
for i, seed in enumerate((11, 222, 3333, 44444)):
    try:
        res = sp.call('infer', [P, seed, False, 768, 1152, 4])
        kb = sp.save(res[0], f'{sys.argv[1]}/girl-{i}.webp')
        im = Image.open(f'{sys.argv[1]}/girl-{i}.webp').convert('RGB'); im.save(f'{sys.argv[1]}/girl-{i}.png'); ims.append(im)
        print('girl', i, im.size, kb, 'KB')
    except Exception as e:
        print('girl', i, 'FAILED', str(e)[:200])
if ims:
    H = 760
    ims = [x.resize((int(x.width * H / x.height), H)) for x in ims]
    s = Image.new('RGB', (sum(x.width + 8 for x in ims), H), 'white'); x0 = 0
    for x in ims:
        s.paste(x, (x0, 0)); x0 += x.width + 8
    s.save(f'{sys.argv[1]}/girls.jpg', quality=88)
