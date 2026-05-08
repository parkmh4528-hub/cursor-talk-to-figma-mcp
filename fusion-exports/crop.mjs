// Crop Fusion drawing PNG to expose only the exploded view (no title block, no parts table).
// Strategy:
// 1. The drawing has a border frame and grid (cols 1-8, rows A-F).
// 2. Title block + parts list table is always in the BOTTOM-RIGHT region.
// 3. We crop a rectangle that includes ONLY the upper-left "exploded view" region.
// 4. Per-drawing fine-tuned crop boxes (based on visual inspection).

import sharp from 'sharp';
import fs from 'fs/promises';

// Crop boxes: [left, top, width, height] in original 2382x1684 PNG
// Tighter crops: skip zone labels A-E on left, skip parts list table on right/bottom.
const cropBoxes = {
  '5__CaseBack_Assembly_도면.png':   { left: 280, top: 80, width: 1010, height: 1240 },  // CaseBack: trim right BOM fragment
  '6_Motor_Assembly-416_도면.png':   { left: 240, top: 80, width: 1020, height: 1300 },  // Motor: tall exploded
  '7__Chamber_Assy_도면.png':        { left: 280, top: 80, width: 1020, height: 1240 },  // Chamber: more bottom
  '8_416_Latch_Assembly_도면.png':   { left: 180, top: 80, width: 1700, height: 800 },   // Latch: wide exploded
};

for (const [file, box] of Object.entries(cropBoxes)) {
  const out = file.replace('.png', '_cropped.png');
  await sharp(file).extract(box).toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${file} -> ${out} (${meta.width}x${meta.height})`);
}
