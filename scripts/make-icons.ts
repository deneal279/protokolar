// Vyrobí ikony aplikace a úvodní obrazovky pro iPhone ze značky v src/config/mark.ts.
// Použití: npm run icons
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { MARK, markSvg } from "../src/config/mark";
import { SPLASH, splashUrl } from "../src/config/splash";

async function main() {
  const png = (svg: string, size: number) => sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).png({ palette: true });
  writeFileSync("public/icons/icon.svg", markSvg());
  await png(markSvg(), 192).toFile("public/icons/icon-192.png");
  await png(markSvg(), 512).toFile("public/icons/icon-512.png");
  // Android ořezává okraje do kruhu, iPhone si rohy zaoblí sám
  await png(markSvg(MARK, { radius: 0, scale: 0.76 }), 512).toFile("public/icons/maskable-512.png");
  await png(markSvg(MARK, { radius: 0, scale: 0.92 }), 180).toFile("public/icons/apple-touch-icon.png");
  for (const [w, h, d] of SPLASH) {
    const mark = await png(markSvg(MARK, { radius: 0 }), 128 * d).toBuffer();
    await sharp({ create: { width: w * d, height: h * d, channels: 3, background: MARK.ground } })
      .composite([{ input: mark }]).png({ palette: true, compressionLevel: 9 }).toFile("public" + splashUrl(w, h, d));
  }
}
void main();
