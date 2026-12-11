// Read-only analysis of the bundled studio photos. No images are rewritten.
// Run from the repository root: node scripts/generate-product-image-framing.cjs
const sharp = require('sharp');
const { readdir, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..');
const imagesDir = resolve(root, 'frontend/public/parfume');

async function main() {
  const frames = {};
  const names = (await readdir(imagesDir)).filter(name => /^\d+\.(jpg|webp|png)$/i.test(name)).sort();
  for (const name of names) {
    const source = sharp(resolve(imagesDir, name)).rotate();
    const metadata = await source.metadata();
    const { data, info } = await source.resize(256, 256, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;
    const pixel = (x, y) => Array.from(data.subarray((y * width + x) * channels, (y * width + x) * channels + 3));
    const corners = [[2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3]].map(([x, y]) => pixel(x, y));
    const background = [0, 1, 2].map(channel => corners.map(color => color[channel]).sort((a, b) => a - b)[1]);
    // Busy/dark backgrounds remain uncropped. Only uniform studio backgrounds qualify.
    if (Math.min(...background) < 185 || corners.some(color => color.some((v, i) => Math.abs(v - background[i]) > 24))) continue;
    const columns = Array(width).fill(0), rows = Array(height).fill(0);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (pixel(x, y).some((value, i) => Math.abs(value - background[i]) > 12)) { columns[x]++; rows[y]++; }
    }
    const xs = columns.flatMap((count, x) => count >= 2 ? [x] : []);
    const ys = rows.flatMap((count, y) => count >= 2 ? [y] : []);
    if (!xs.length || !ys.length) continue;
    const marginX = Math.ceil((xs.at(-1) - xs[0]) * .05) + 4;
    const marginY = Math.ceil((ys.at(-1) - ys[0]) * .05) + 4;
    const left = Math.max(0, xs[0] - marginX), top = Math.max(0, ys[0] - marginY);
    const right = Math.min(width, xs.at(-1) + marginX + 1), bottom = Math.min(height, ys.at(-1) + marginY + 1);
    // Keep a safety margin for translucent edges and soft bottle shadows.
    frames[name] = {
      width: metadata.orientation >= 5 ? metadata.height : metadata.width,
      height: metadata.orientation >= 5 ? metadata.width : metadata.height,
      x: +(left / width).toFixed(4), y: +(top / height).toFixed(4),
      w: +((right - left) / width).toFixed(4), h: +((bottom - top) / height).toFixed(4),
    };
  }
  await writeFile(resolve(root, 'frontend/src/data/product-image-framing.json'), JSON.stringify(frames, null, 2) + '\n');
  console.log(`Measured ${Object.keys(frames).length} studio photos; original files unchanged.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
