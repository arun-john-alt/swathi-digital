"""Draw the same bubbly character again, posed for 3D: arms out from her body, hair behind her back, so a 3D
generator does not fuse her sleeves to her dress or her hair to her arms. Usage: hf_scripts_dir out_dir"""
import sys

sys.path.insert(0, sys.argv[1])
from gr import Space
from PIL import Image

out = sys.argv[2]
P = ("3D cartoon character render in the style of a modern animated feature film, a cute cheerful young Indian woman with a big head and a small body, chibi proportions, "
     "long dark wavy hair falling behind her back, big warm brown eyes, friendly closed-mouth smile, small bindi, round gold earrings, "
     "wearing a teal salwar kurta with pink trim and a pink dupatta sash across the chest, teal trousers, sandals, "
     "full body from head to feet, standing straight facing the camera, A-pose with both arms held straight out away from the body at 45 degrees, open hands with fingers apart, legs slightly apart, "
     "soft studio lighting, plain white background, smooth stylized skin, high detail, character turnaround front view, vinyl toy")
sp = Space('black-forest-labs-flux-1-schnell.hf.space')
ims = []
for i, seed in enumerate((222, 2222, 517, 90210, 31, 7777)):
    try:
        res = sp.call('infer', [P, seed, False, 896, 1152, 4])
        sp.save(res[0], f'{out}/a-{i}.webp')
        im = Image.open(f'{out}/a-{i}.webp').convert('RGB')
        im.save(f'{out}/a-{i}.png')
        ims.append(im)
        print('drawing', i, im.size)
    except Exception as e:
        print('drawing', i, 'FAILED', str(e)[:200])
if ims:
    H = 640
    ims = [x.resize((int(x.width * H / x.height), H)) for x in ims]
    s = Image.new('RGB', (sum(x.width + 6 for x in ims), H), 'white')
    x0 = 0
    for x in ims:
        s.paste(x, (x0, 0))
        x0 += x.width + 6
    s.save(f'{out}/a-all.jpg', quality=88)
