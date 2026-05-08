// Fix Korean filename encoding for 9, 10 PNG files and crop them.
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';

const dir = '.';
const files = await fs.readdir(dir);

// Find 9 and 10 PNG files (any encoding of 도면)
const findFile = (prefix, ext) =>
  files.find(f => f.startsWith(prefix) && f.endsWith(ext));

const nine_pdf = findFile('9.416 Lid Assembly', '.pdf');
const nine_png_raw = findFile('9.416 Lid Assembly', '.png');
const ten_pdf = findFile('10.416 Front Body Assembly', '.pdf');
const ten_png_raw = findFile('10.416 Front Body Assembly', '.png');

console.log('Found:');
console.log('  9 PDF:', nine_pdf);
console.log('  9 PNG raw:', nine_png_raw);
console.log('  10 PDF:', ten_pdf);
console.log('  10 PNG raw:', ten_png_raw);

// Rename to canonical names
const nine_canonical_pdf = '9_Lid_Assembly_도면.pdf';
const nine_canonical_png = '9_Lid_Assembly_도면.png';
const ten_canonical_pdf = '10_FrontBody_Assembly_도면.pdf';
const ten_canonical_png = '10_FrontBody_Assembly_도면.png';

if (nine_pdf && nine_pdf !== nine_canonical_pdf) await fs.rename(nine_pdf, nine_canonical_pdf);
if (nine_png_raw && nine_png_raw !== nine_canonical_png) await fs.rename(nine_png_raw, nine_canonical_png);
if (ten_pdf && ten_pdf !== ten_canonical_pdf) await fs.rename(ten_pdf, ten_canonical_pdf);
if (ten_png_raw && ten_png_raw !== ten_canonical_png) await fs.rename(ten_png_raw, ten_canonical_png);

console.log('\nRenamed to canonical names.');

// Crop boxes for 9 and 10 — tighter on right (avoid BOM table at x>=1750)
// and looser on left (capture leader lines, while still removing zone labels at x<200).
const cropBoxes = {
  '9_Lid_Assembly_도면.png':       { left: 250, top: 80, width: 1400, height: 1080 },
  '10_FrontBody_Assembly_도면.png': { left: 250, top: 80, width: 1400, height: 1080 },
};

for (const [src, box] of Object.entries(cropBoxes)) {
  const out = src.replace('.png', '_cropped.png');
  try {
    const meta = await sharp(src).metadata();
    console.log(`\n${src}: ${meta.width}x${meta.height}`);
    // Adjust crop box to fit if image is smaller
    const adj = {
      left: Math.min(box.left, meta.width - 100),
      top: Math.min(box.top, meta.height - 100),
      width: Math.min(box.width, meta.width - box.left),
      height: Math.min(box.height, meta.height - box.top),
    };
    await sharp(src).extract(adj).toFile(out);
    const outMeta = await sharp(out).metadata();
    console.log(`  -> ${out} (${outMeta.width}x${outMeta.height})`);
  } catch (e) {
    console.error(`  ERROR cropping ${src}: ${e.message}`);
  }
}
