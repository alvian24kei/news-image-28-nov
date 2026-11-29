// The World Today — Saturday, 28 November 2026.
//
// A news-image entry for make.fun (news-image-20261128). The program places the
// original front-page image held beside it (entry.png, a JPEG) at /output/entry.png,
// where the gate reads it. Node 22, standard library only; no network, no
// randomness, so every run writes the same bytes.
//
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const target = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');

copyFileSync(source, target);

const bytes = statSync(target).size;
const dims = pictureDimensions(readFileSync(target));
console.log(`entry.png -> ${target}: ${bytes.toLocaleString('en-US')} bytes${dims ? `, ${dims.w}x${dims.h} px` : ''}`);
if (bytes > 1048576) console.error('gate: entry.png is over the 1 MiB cap');
if (dims && (dims.w > 1024 || dims.h > 1024)) console.error('gate: entry.png is over 1024x1024 px');
if (!dims) console.error('gate: entry.png is neither a PNG nor a JPEG');

// Width and height from the first bytes of a picture: a PNG's IHDR chunk, or the
// first frame marker of a JPEG. Written for this entry; null when the bytes match
// neither format.
function pictureDimensions(b: Buffer): { w: number; h: number } | null {
  if (
    b.length >= 24 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b.subarray(12, 16).toString('ascii') === 'IHDR'
  ) {
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  }
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let i = 2;
  while (i + 9 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1]!;
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    }
    if (marker === 0xd9 || marker === 0xda) return null;
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
