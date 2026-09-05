import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const demo = "file:///" + path.join(here, "demo.html").replace(/\\/g, "/");
const outDir = path.join(here, "export");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
// Wide viewport + 2x scale => crisp, high-res output
const page = await browser.newPage({
  viewport: { width: 2400, height: 1500 },
  deviceScaleFactor: 2,
});

await page.goto(demo);
await page.evaluate(() => document.fonts.ready); // wait for fonts
await page.evaluate(() =>
  document.querySelector(".photo-watermark__img").decode(),
); // wait for photo

const shot = page.locator(".photo-watermark"); // just the watermarked photo

await shot.screenshot({
  path: path.join(outDir, "worship-night.png"),
  type: "png",
}); // lossless
await shot.screenshot({
  path: path.join(outDir, "worship-night.jpg"),
  type: "jpeg",
  quality: 92,
}); // social

await browser.close();
console.log("Exported to", outDir);
