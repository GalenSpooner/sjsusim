"""Bob the Mongoose's clothes: the Campus Tee sheet (MakeHuman system assets, CC0) redrawn as a plain cotton shirt and soft sweatpants with ribbed cuffs. Both stay gray, because the game dyes them.
usage: python tools/bob_cloth.py   Output: public/assets/chars/c_bob.webp"""
import numpy as np, scipy.ndimage as nd
from PIL import Image
S = 1024; im = np.asarray(Image.open('public/assets/chars/c_male_casualsuit06.webp').convert('L').resize((S, S), Image.BICUBIC), np.float32) / 255; v, u = np.mgrid[:S, :S] / S; rng = np.random.default_rng(7)
n = lambda sx, sy: (lambda q: q / q.std())(nd.gaussian_filter(rng.normal(size=(S, S)), (sy, sx)))
pants = (u < .77) & (v > .42); shirt = .8 + .012 * n(.7, .7) + .01 * n(6, 6)
# soft fleece: only the broad folds of the old trousers are kept
fold = nd.gaussian_filter(np.clip(im, .35, .72), 16); fleece = .78 + (fold - .55) * .22 + .03 * n(.8, 2.2) + .02 * n(5, 5); rib = .7 + .12 * np.sin(u * S * 1.25)
k = np.clip((v - .925) / .006, 0, 1); fleece = fleece * (1 - k) + rib * k - .25 * np.exp(-((v - .925) / .003) ** 2); side = np.minimum(np.abs(u - .197 - .0 * v), np.abs(u - .605)); fleece -= .1 * np.exp(-(side / .0016) ** 2)
out = np.clip(np.where(pants, fleece, shirt), 0, 1); Image.fromarray((out * 255).astype(np.uint8)).convert('RGB').save('public/assets/chars/c_bob.webp', quality=88, method=6)
