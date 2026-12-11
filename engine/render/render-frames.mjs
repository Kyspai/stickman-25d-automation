/**
 * Deterministic Frame-by-Frame Renderer (Three.js + Playwright Chromium — No Blender!)
 * Usage: node engine/render/render-frames.mjs projects/demo-ancient-jar [--fps 30] [--width 1080] [--height 1920]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startStaticServer } from './static-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

const args = process.argv.slice(2);
const projectRel = (args[0] || 'projects/demo-ancient-jar').replace(/\\/g, '/');
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? Number(args[idx + 1]) : fallback;
};

const width = getArg('--width', Number(process.env.VIDEO_WIDTH || 1080));
const height = getArg('--height', Number(process.env.VIDEO_HEIGHT || 1920));
const fps = getArg('--fps', Number(process.env.VIDEO_FPS || 30));

const framesDir = path.join(rootDir, projectRel, 'frames');
fs.mkdirSync(framesDir, { recursive: true });
for (const f of fs.readdirSync(framesDir)) {
  if (f.endsWith('.png') || f.endsWith('.jpg')) fs.unlinkSync(path.join(framesDir, f));
}

const { server, url } = await startStaticServer(rootDir);
const browser = await chromium.launch({
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
});

try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const targetUrl = `${url}/engine/web/index.html?project=${encodeURIComponent(projectRel)}&w=${width}&h=${height}`;
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ENGINE_READY__ === true, null, { timeout: 20000 });

  const duration = await page.evaluate(() => window.__STORYBOARD_DURATION__);
  const totalFrames = Math.ceil(duration * fps);
  console.log(`[render-frames] Rendering ${totalFrames} frames (${duration.toFixed(2)}s @ ${fps}fps, ${width}x${height})...`);

  const startMs = Date.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    await page.evaluate((timeSec) => window.__RENDER_FRAME__(timeSec), t);
    const outPath = path.join(framesDir, `frame_${String(i + 1).padStart(6, '0')}.jpg`);
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 94 });

    if ((i + 1) % 30 === 0 || i + 1 === totalFrames) {
      const pct = (((i + 1) / totalFrames) * 100).toFixed(1);
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      console.log(`  [${pct}%] Frame ${i + 1}/${totalFrames} (${elapsed}s elapsed)`);
    }
  }
  console.log(`[render-frames] Done -> ${framesDir}`);
} finally {
  await browser.close();
  server.close();
}
