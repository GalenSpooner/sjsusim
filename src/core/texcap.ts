/** Keeps character and model textures small on medium and low quality.
 * Every image three.js loads goes through ImageLoader (TextureLoader) or ImageBitmapLoader (pictures inside GLB files).
 * Images larger than the cap are scaled down once, before they reach the graphics card.
 * World surfaces (assets/tex), aerial photos and map data (data/) are left alone: they cover large areas seen up close. */
import * as THREE from 'three';

const SKIP = /\/(data|assets\/tex)\//;
let cap = 0;
/** Bytes saved on the graphics card so far, before mipmaps. */
export const saved = { n: 0, bytes: 0 };

function size(w: number, h: number) { const k = Math.min(1, cap / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }
function count(w: number, h: number, a: number, b: number) { saved.n++; saved.bytes += (w * h - a * b) * 4; }

/** Call once, before anything loads. max: longest side in pixels; 0 turns capping off. */
export function capTextures(max: number) {
  cap = max; if (!max) return;
  const img = THREE.ImageLoader.prototype.load;
  THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const full = (this.path ?? '') + url;
    if (SKIP.test(full)) return img.call(this, url, onLoad, onProgress, onError);
    return img.call(this, url, i => {
      if (!onLoad || Math.max(i.width, i.height) <= cap) return onLoad?.(i);
      const [w, h] = size(i.width, i.height), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(i, 0, 0, w, h); count(i.width, i.height, w, h);
      onLoad(c as unknown as HTMLImageElement);
    }, onProgress, onError);
  };
  const bmp = THREE.ImageBitmapLoader.prototype.load;
  THREE.ImageBitmapLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const full = (this.path ?? '') + url;
    if (SKIP.test(full)) return bmp.call(this, url, onLoad, onProgress, onError);
    return bmp.call(this, url, b => {
      if (!onLoad || Math.max(b.width, b.height) <= cap) return onLoad?.(b);
      const [w, h] = size(b.width, b.height), o = this.options as ImageBitmapOptions | undefined;
      // The source was already flipped as asked, so only the colour and alpha settings carry over.
      createImageBitmap(b, { premultiplyAlpha: o?.premultiplyAlpha, colorSpaceConversion: o?.colorSpaceConversion, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }).then(s => { count(b.width, b.height, w, h); b.close(); onLoad(s); }, () => onLoad(b));
    }, onProgress, onError);
  };
}
