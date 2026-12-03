import { crc32, deflateSync } from "node:zlib";
import { Rng } from "./rng";

type Rgb = readonly [number, number, number];

const SIZE = 128;
// Each pixel is the mean of SUBSAMPLES x SUBSAMPLES points, so the edges of the shapes are smooth.
const SUBSAMPLES = 3;

const BACKGROUNDS: Rgb[] = [
  [0xdb, 0xe7, 0xf5],
  [0xf5, 0xe1, 0xd8],
  [0xdd, 0xf0, 0xe1],
  [0xee, 0xde, 0xf2],
  [0xfa, 0xef, 0xc9],
  [0xd5, 0xee, 0xee],
];
const SKINS: Rgb[] = [
  [0xf4, 0xcf, 0xb0],
  [0xe5, 0xb1, 0x8a],
  [0xc8, 0x8d, 0x65],
  [0x9a, 0x65, 0x45],
  [0x6b, 0x44, 0x2e],
];
const HAIRS: Rgb[] = [
  [0x2b, 0x1f, 0x1a],
  [0x5a, 0x3a, 0x22],
  [0x9a, 0x6b, 0x3a],
  [0xd1, 0xa8, 0x5c],
  [0x8c, 0x8c, 0x92],
  [0xa2, 0x3b, 0x2a],
];
const CLOTHES: Rgb[] = [
  [0x2f, 0x5d, 0x9e],
  [0x3a, 0x7d, 0x5c],
  [0x8a, 0x3f, 0x6e],
  [0xc2, 0x6a, 0x2f],
  [0x45, 0x4d, 0x5c],
  [0x1f, 0x7a, 0x8c],
];

type Shape = (x: number, y: number) => boolean;

const ellipse =
  (cx: number, cy: number, rx: number, ry: number): Shape =>
  (x, y) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

interface Layer {
  inside: Shape;
  color: Rgb;
}

function layersFor(rng: Rng): { background: Rgb; layers: Layer[] } {
  const skin = rng.pick(SKINS);
  const hair = rng.pick(HAIRS);
  const clothes = rng.pick(CLOTHES);
  const hairStyle = rng.pick(["short", "long", "bald"] as const);

  const layers: Layer[] = [];
  // Long hair falls behind the shoulders, so it is the first layer.
  if (hairStyle === "long") layers.push({ inside: ellipse(64, 70, 27, 38), color: hair });
  layers.push({ inside: ellipse(64, 134, 46, 42), color: clothes });
  // The neck.
  layers.push({ inside: (x, y) => Math.abs(x - 64) <= 8 && y >= 70 && y <= 96, color: skin });
  // The hair cap sits above the face; the face circle is lower and covers the bottom of the cap.
  if (hairStyle !== "bald") layers.push({ inside: ellipse(64, 50, 25, 25), color: hair });
  layers.push({ inside: ellipse(64, 56, 21, 24), color: skin });
  return { background: rng.pick(BACKGROUNDS), layers };
}

function crcChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const chunk = Buffer.alloc(body.length + 8);
  chunk.writeUInt32BE(data.length, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);
  return chunk;
}

/**
 * A 128 x 128 PNG with a plain person figure (head, neck, shoulders). Colors and hair come from `seed`, so a
 * person always gets the same picture. Built here, so the demo seed needs no network and no image library.
 */
export function createAvatarPng(seed: number): Buffer {
  const { background, layers } = layersFor(new Rng(seed));
  const rowLength = SIZE * 3 + 1;
  const raw = Buffer.alloc(rowLength * SIZE);

  for (let y = 0; y < SIZE; y++) {
    // The first byte of a row is the filter type: 0 = none.
    const rowStart = y * rowLength;
    for (let x = 0; x < SIZE; x++) {
      const sums = [0, 0, 0];
      for (let sy = 0; sy < SUBSAMPLES; sy++) {
        for (let sx = 0; sx < SUBSAMPLES; sx++) {
          const px = x + (sx + 0.5) / SUBSAMPLES;
          const py = y + (sy + 0.5) / SUBSAMPLES;
          const color = layers.findLast((layer) => layer.inside(px, py))?.color ?? background;
          sums[0]! += color[0];
          sums[1]! += color[1];
          sums[2]! += color[2];
        }
      }
      const offset = rowStart + 1 + x * 3;
      for (let channel = 0; channel < 3; channel++) {
        raw[offset + channel] = Math.round(sums[channel]! / SUBSAMPLES ** 2);
      }
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  // 8 bits per channel, color type 2 (RGB), default compression, filter and interlace.
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    crcChunk("IHDR", header),
    crcChunk("IDAT", deflateSync(raw)),
    crcChunk("IEND", Buffer.alloc(0)),
  ]);
}
