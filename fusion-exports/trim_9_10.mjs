// Trim white border from Fusion screenshots for steps 9, 10
import sharp from 'sharp';

const files = [
  { in: '9_Lid_Assembly_raw.png',       out: '9__Lid_Assembly_도면_cropped.png' },
  { in: '10_FrontBody_Assembly_raw.png', out: '10__FrontBody_Assembly_도면_cropped.png' },
];

for (const { in: src, out } of files) {
  const trimmed = await sharp(src).trim({ threshold: 5 }).toBuffer();
  await sharp(trimmed).toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${src} -> ${out} (${meta.width}x${meta.height})`);
}
