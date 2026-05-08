import sharp from 'sharp';
import fs from 'fs/promises';
const files = (await fs.readdir('.')).filter(f => f.endsWith('.png') && !f.includes('crop'));
for (const f of files) {
  const meta = await sharp(f).metadata();
  console.log(f, meta.width, 'x', meta.height);
}
