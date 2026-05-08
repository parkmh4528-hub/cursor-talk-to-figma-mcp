import { pdf } from 'pdf-to-img';
import fs from 'fs/promises';
import path from 'path';

const files = (await fs.readdir('.')).filter(f => f.endsWith('.pdf'));
console.log('PDFs:', files);
for (const file of files) {
  const out = file.replace(/\.pdf$/, '.png');
  console.log(`Converting ${file} -> ${out}`);
  try {
    const document = await pdf(file, { scale: 2 });
    let i = 0;
    for await (const image of document) {
      const outName = i === 0 ? out : out.replace('.png', `_p${i+1}.png`);
      await fs.writeFile(outName, image);
      console.log(`  wrote ${outName}`);
      i++;
    }
  } catch (e) {
    console.error(`  ERROR: ${e.message}`);
  }
}
