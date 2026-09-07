// export-png.mjs — lossless PNG / high-quality JPEG export of any poster or watermark
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// usage: node export-png.mjs [html] [selector] [scale] [formats]
const [
  ,
  ,
  relHtml = "18-enkutatash/index18.html",
  selector = ".poster",
  scaleArg = "2",
  formats = "png,jpg",
] = process.argv;
const scale = Number(scaleArg) || 2;

const htmlPath = path.resolve(here, relHtml);
const url = pathToFileURL(htmlPath).href;
const base = path.basename(relHtml, path.extname(relHtml));
const outDir = path.join(here, "export");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
// viewport >= 1100 so the poster's max-width media query never triggers
const page = await browser.newPage({
  viewport: { width: 1280, height: 1500 },
  deviceScaleFactor: scale,
});

await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready); // webfonts loaded
await page.evaluate(async () => {
  // every <img> decoded
  await Promise.all(
    [...document.images].map((i) => i.decode().catch(() => {})),
  );
});
// freeze animations/transitions at their natural final state for a clean still
await page.addStyleTag({
  content:
    "*,*::before,*::after{animation:none!important;transition:none!important}",
});

const el = page.locator(selector).first();
await el.waitFor({ state: "visible" });
const box = await el.boundingBox();
console.log(
  `Capturing ${selector} @${scale}x -> ${Math.round(box.width * scale)}x${Math.round(box.height * scale)}`,
);

for (const f of formats
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)) {
  const file = path.join(outDir, `${base}@${scale}x.${f}`);
  await el.screenshot({
    path: file,
    type: f === "jpg" ? "jpeg" : "png",
    ...(f === "jpg" ? { quality: 92 } : {}),
  });
  console.log("Saved", file);
}
await browser.close();
