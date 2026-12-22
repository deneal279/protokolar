/** Úvodní obrazovky pro iPhone/iPad (šířka, výška v bodech, hustota). Obrázky vyrábí `npm run icons`. */
export const SPLASH: [w: number, h: number, dpr: number][] = [
  [375, 667, 2], [414, 896, 2], [375, 812, 3], [414, 896, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3],
  [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3], [810, 1080, 2], [820, 1180, 2], [834, 1194, 2], [1024, 1366, 2],
];
export const splashUrl = (w: number, h: number, dpr: number) => `/splash/${w * dpr}x${h * dpr}.png`;
