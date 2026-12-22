// Prepares a photo in the browser before upload: turns it upright, limits the
// size and gently corrects dark or flat light. Nothing is added or removed.
const MAX_SIDE = 2000;
const TARGET = 300 * 1024;

const toBlob = (c, q) => new Promise((r) => c.toBlob(r, 'image/webp', q));

export async function enhancePhoto(file) {
  if (!/^image\/(jpe?g|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const hist = new Uint32Array(256);
    let n = 0;
    for (let i = 0; i < d.length; i += 16) { hist[(d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10 | 0]++; n++; }
    const at = (p) => { let s = 0; for (let v = 0; v < 256; v++) { s += hist[v]; if (s >= n * p) return v; } return 255; };
    const lo = Math.min(at(0.01), 40);
    const hi = Math.max(at(0.99), 190);
    const mid = (at(0.5) - lo) / (hi - lo);
    const gamma = mid > 0 && mid < 0.4 ? Math.max(0.75, Math.log(0.45) / Math.log(mid)) : 1;
    if (lo > 6 || hi < 248 || gamma !== 1) {
      const map = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.pow(Math.min(1, Math.max(0, (v - lo) / (hi - lo))), gamma));
      for (let i = 0; i < d.length; i += 4) { d[i] = map[d[i]]; d[i + 1] = map[d[i + 1]]; d[i + 2] = map[d[i + 2]]; }
      g.putImageData(img, 0, 0);
    }
    let out = null;
    for (const q of [0.85, 0.75, 0.65, 0.55]) {
      out = await toBlob(c, q);
      if (!out || out.size <= TARGET) break;
    }
    // Some browsers cannot write WebP and return PNG: keep the original then.
    if (!out || out.type !== 'image/webp') return file;
    return new File([out], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}
