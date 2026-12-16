"""Evens out the broad light and dark patches of a tiling texture, which otherwise show as stripes over a large roof."""
import sys, numpy as np, cv2
for p in sys.argv[1:] or ['public/assets/tex/shingle.webp']:
    im = cv2.imread(p).astype(np.float32); h, w = im.shape[:2]; t = np.tile(im, (3, 3, 1)); b = cv2.GaussianBlur(t, (0, 0), w * .07)[h:2 * h, w:2 * w]
    cv2.imwrite(p, np.clip(im / b * im.mean((0, 1)), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92]); print(p, im.shape)
