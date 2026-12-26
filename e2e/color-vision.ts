// Color math for checks that ask whether two colors can be told apart: by everyone (WCAG
// luminance), and by a reader with a red-green color vision deficiency.
//
// The deficiency is simulated with the matrices of Machado, Oliveira and Fernandes (2009), "A
// Physiologically-based Model for Simulation of Color Vision Deficiency", at severity 1.0
// (dichromacy: protanopia and deuteranopia), applied to linear sRGB and clipped to 0..1. The
// distance between the two simulated colors is the Euclidean distance in OKLab, times 100 (so 1 is
// about the smallest difference a reader notices side by side, and 10 a difference that reads as a
// different color). Inputs are sRGB bytes [r, g, b, a] as a canvas gives them (`toRgba` in the specs).

export type Rgba = number[];
export type Deficiency = 'none' | 'protan' | 'deutan';

const MACHADO: Record<Exclude<Deficiency, 'none'>, number[][]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

const toLinear = (byte: number) => {
  const v = byte / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/** Linear sRGB channels of a color, as a reader with the deficiency sees it. */
export function simulate(rgba: Rgba, deficiency: Deficiency): [number, number, number] {
  const lin = rgba.slice(0, 3).map(toLinear) as [number, number, number];
  if (deficiency === 'none') return lin;
  const m = MACHADO[deficiency];
  return m.map(row => Math.min(1, Math.max(0, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]))) as [number, number, number];
}

/** OKLab of linear sRGB channels. */
export function oklab([r, g, b]: [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab distance times 100 between two colors as a reader with the deficiency sees them. */
export function distance(a: Rgba, b: Rgba, deficiency: Deficiency = 'none'): number {
  const [x, y] = [oklab(simulate(a, deficiency)), oklab(simulate(b, deficiency))];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100;
}

/** OKLCH hue of a color in degrees (0..360), or null for a gray. */
export function hue(rgba: Rgba): number | null {
  const [, a, b] = oklab(simulate(rgba, 'none'));
  if (Math.hypot(a, b) < 0.02) return null;
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
}

/** WCAG 2 relative luminance. */
export function luminance(rgba: Rgba): number {
  const [r, g, b] = rgba.slice(0, 3).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio of two opaque colors. */
export function contrast(a: Rgba, b: Rgba): number {
  const [la, lb] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (la + 0.05) / (lb + 0.05);
}

/** A color painted over another (alpha compositing in sRGB bytes, as the browser paints it). */
export function over(top: Rgba, under: Rgba): Rgba {
  const a = (top[3] ?? 255) / 255;
  return [0, 1, 2].map(i => Math.round(top[i] * a + under[i] * (1 - a))).concat(255);
}
