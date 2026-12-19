import { inflateSync } from 'node:zlib';
import type { Locator } from '@playwright/test';

/**
 * Pixel helpers for specs that read what the user sees (forced-colors.spec, catalogue.spec):
 * element screenshots decoded to RGBA, and measures of ink, edges and changed pixels.
 */

export type Image = { width: number; height: number; data: Uint8Array };

/** Decodes an 8-bit RGB or RGBA PNG (what Playwright writes) into RGBA pixels. */
export function decodePng(png: Buffer): Image {
  let pos = 8;
  let width = 0, height = 0, colorType = 0;
  const idat: Buffer[] = [];
  while (pos < png.length) {
    const length = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const chunk = png.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') { width = chunk.readUInt32BE(0); height = chunk.readUInt32BE(4); colorType = chunk[9]; }
    if (type === 'IDAT') idat.push(chunk);
    pos += 12 + length;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0, i = 0; y < height; y++) {
    const filter = raw[i++];
    const line = new Uint8Array(raw.subarray(i, i + stride));
    i += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      if (filter === 1) line[x] = (line[x] + a) & 255;
      else if (filter === 2) line[x] = (line[x] + b) & 255;
      else if (filter === 3) line[x] = (line[x] + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        line[x] = (line[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
    }
    // written byte by byte: an array per pixel made decoding a page-tall screenshot take seconds
    for (let x = 0, o = y * width * 4; x < width; x++, o += 4) {
      const s = x * bpp;
      out[o] = line[s];
      out[o + 1] = line[s + 1];
      out[o + 2] = line[s + 2];
      out[o + 3] = 255;
    }
    prev = line;
  }
  return { width, height, data: out };
}

export const pixel = (img: Image, x: number, y: number) => {
  const i = (Math.min(img.height - 1, Math.max(0, y)) * img.width + Math.min(img.width - 1, Math.max(0, x))) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
};
export const distance = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

export async function shot(locator: Locator): Promise<Image> {
  return decodePng(await locator.screenshot({ animations: 'disabled' }));
}

/** Pixels that differ by more than `threshold` in a channel between two images of the same size;
 *  Infinity when the sizes differ (the state changed the layout, which shows). */
export function changedPixels(a: Image, b: Image, threshold = 32): number {
  if (a.width !== b.width || a.height !== b.height) return Infinity;
  let changed = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > threshold) changed++;
  }
  return changed;
}

export type Box = { x: number; y: number; width: number; height: number };

/** The box of `target` inside `cell`, in the cell screenshot's pixels: every pixel the target
 *  touches, so a 1px edge at a fractional position is inside it. */
export async function boxIn(cell: Locator, target: Locator): Promise<Box> {
  const [c, t] = [await cell.boundingBox(), await target.boundingBox()];
  const x = Math.floor(t!.x - c!.x), y = Math.floor(t!.y - c!.y);
  return { x, y, width: Math.ceil(t!.x + t!.width - c!.x) - x, height: Math.ceil(t!.y + t!.height - c!.y) - y };
}

/** Share of pixels in `box` that are ink (differ from the page color `paper`). */
export function inkShare(img: Image, box: Box, paper: number[]): number {
  let ink = 0, all = 0;
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      all++;
      if (distance(pixel(img, x, y), paper) > 64) ink++;
    }
  }
  return all ? ink / all : 0;
}

/** For each side of `box`, the share of the middle half of that side with ink on one of the pixel
 *  lines at the edge: the three just inside it and two outside (an outline drawn at offset 0), since
 *  a screenshot starts on a whole pixel and the box may not (corners are left out: they follow the
 *  radius). */
export function edgeInk(img: Image, box: Box, paper: number[]): Record<'top' | 'right' | 'bottom' | 'left', number> {
  const side = (points: Array<[number, number][]>) =>
    points.filter(line => line.some(([x, y]) => distance(pixel(img, x, y), paper) > 64)).length / points.length;
  const xs = Array.from({ length: Math.max(1, Math.round(box.width / 2)) }, (_, i) => box.x + Math.round(box.width / 4) + i);
  const ys = Array.from({ length: Math.max(1, Math.round(box.height / 2)) }, (_, i) => box.y + Math.round(box.height / 4) + i);
  const r = box.x + box.width - 1, b = box.y + box.height - 1;
  return {
    top: side(xs.map(x => [-2, -1, 0, 1, 2].map(d => [x, box.y + d] as [number, number]))),
    bottom: side(xs.map(x => [-2, -1, 0, 1, 2].map(d => [x, b - d] as [number, number]))),
    left: side(ys.map(y => [-2, -1, 0, 1, 2].map(d => [box.x + d, y] as [number, number]))),
    right: side(ys.map(y => [-2, -1, 0, 1, 2].map(d => [r - d, y] as [number, number]))),
  };
}
