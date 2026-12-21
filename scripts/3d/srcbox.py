import io, sys, json
import numpy as np
from PIL import Image
d = sys.argv[1]
im = Image.open(d + '/girl-1.png').convert('RGB')
a = np.asarray(im).astype(int)
# the subject: anything that is not the near-white background (the soft floor shadow is light grey: leave it out)
mask = (a.min(axis=2) < 215) | ((a.max(axis=2) - a.min(axis=2)) > 28)
ys, xs = np.where(mask)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
h, w = mask.shape
print('subject box (share of the picture):', round(x0 / w, 4), round(y0 / h, 4), round(x1 / w, 4), round(y1 / h, 4))
json.dump({'u0': x0 / w, 'v0': y0 / h, 'u1': x1 / w, 'v1': y1 / h}, open(d + '/girl-1-box.json', 'w'))
im.save(d + '/girl-1-src.jpg', quality=92)
