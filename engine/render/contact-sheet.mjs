/**
 * Pre-Render Contact Sheet Generator (Rule #21)
 * Captures mid-point still of every shot in storyboard.json into a quick QA grid.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startStaticServer } from './static-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const projectRel = (process.argv[2] || 'projects/demo-ancient-jar').replace(/\\/g, '/');
const projectDir = path.join(rootDir, projectRel);
const buildDir = path.join(projectDir, 'build');
fs.mkdirSync(buildDir, { recursive: true });

const storyboard = JSON.parse(fs.readFileSync(path.join(projectDir, 'storyboard.json'), 'utf-8'));
const thumbW = 360;
const thumbH = 640;

const { server, url } = await startStaticServer(rootDir);
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage({ viewport: { width: thumbW, height: thumbH }, deviceScaleFactor: 1 });
  const targetUrl = `${url}/engine/web/index.html?project=${encodeURIComponent(projectRel)}&w=${thumbW}&h=${thumbH}`;
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ENGINE_READY__ === true, null, { timeout: 20000 });

  const thumbs = [];
  for (let i = 0; i < storyboard.shots.length; i++) {
    const s = storyboard.shots[i];
    const mid = (s.start + s.end) / 2;
    await page.evaluate((t) => window.__RENDER_FRAME__(t), mid);
    const buf = await page.screenshot({ type: 'png' });
    thumbs.push({ label: `Shot ${i + 1} (${s.start.toFixed(1)}s–${s.end.toFixed(1)}s)`, b64: buf.toString('base64') });
  }

  // Compose contact sheet grid directly in browser
  const cols = Math.min(4, thumbs.length);
  const rows = Math.ceil(thumbs.length / cols);
  const sheetPage = await browser.newPage({ viewport: { width: cols * thumbW, height: rows * thumbH } });
  const html = `
    <body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${thumbW}px);font-family:sans-serif;">
      ${thumbs.map((t) => `
        <div style="position:relative;width:${thumbW}px;height:${thumbH}px;border:2px solid #222;box-sizing:border-box;">
          <img src="data:image/png;base64,${t.b64}" style="width:100%;height:100%;display:block;" />
          <div style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.75);color:#fff;padding:4px 8px;border-radius:6px;font-size:14px;font-weight:700;">${t.label}</div>
        </div>`).join('')}
    </body>`;
  await sheetPage.setContent(html);
  const outPath = path.join(buildDir, 'contact_sheet.png');
  await sheetPage.screenshot({ path: outPath, fullPage: true });
  console.log(`[contact-sheet] Saved ${thumbs.length} shots -> ${outPath}`);
} finally {
  await browser.close();
  server.close();
}
