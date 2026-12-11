'use strict';
// Erkennt ein "leeres" Fenster: Bild besteht (fast) nur aus einer einzigen Farbe.
// bitmap = BGRA-Puffer (nativeImage.toBitmap()), w/h = Größe.
function countColors(bitmap, w, h) {
  const seen = new Set();
  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      const i = (y * w + x) * 4;
      // grob quantisieren, damit Rauschen nicht als "viele Farben" zählt
      seen.add(((bitmap[i] >> 3) << 10) | ((bitmap[i + 1] >> 3) << 5) | (bitmap[i + 2] >> 3));
      if (seen.size > 8) return seen.size;
    }
  }
  return seen.size;
}
function isBlank(bitmap, w, h) {
  if (!bitmap || !w || !h) return { blank: true, colors: 0 };
  const colors = countColors(bitmap, w, h);
  return { blank: colors <= 2, colors };
}
module.exports = { isBlank, countColors };
