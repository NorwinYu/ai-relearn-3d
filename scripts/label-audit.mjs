/**
 * 版式审计：逐章打开场景，检查 CSS2D 标签是否越出舞台。
 * 用法：npm run audit:layout [-- --width 1280 --height 900]
 * 需要先启动预览：npm run preview
 */
import { chromium } from 'playwright-core';
import { CHAPTERS } from '../src/data/chapters.js';

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? Number(argv[i + 1]) : fallback;
};
const BASE = (argv.find((a) => a.startsWith('--url=')) || '--url=http://127.0.0.1:4173').slice(6);
const WIDTH = arg('width', 1280);
const HEIGHT = arg('height', 900);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath: CHROME, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

let bad = 0;
for (const c of CHAPTERS) {
  await page.goto(`${BASE}/#${c.id}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const s = document.querySelector('.stage').getBoundingClientRect();
    return [...document.querySelectorAll('.label-3d')].map((el) => {
      const b = el.getBoundingClientRect();
      return { t: el.textContent.trim().slice(0, 26), l: b.left, r: b.right, tp: b.top, bt: b.bottom };
    }).filter((x) => x.l < s.left - 1 || x.r > s.right + 1 || x.tp < s.top - 1 || x.bt > s.bottom + 1);
  });
  if (r.length) {
    bad += 1;
    console.log(`✗ ${c.num} ${c.id} · ${r.length} 个标签越界`);
    r.slice(0, 3).forEach((x) => console.log(`   「${x.t}」 ${Math.round(x.l)}..${Math.round(x.r)} / ${Math.round(x.tp)}..${Math.round(x.bt)}`));
  }
}

console.log(`\n${CHAPTERS.length} 章 · ${WIDTH}×${HEIGHT} · 越界 ${bad} 章 · console error ${errors.length}`);
await browser.close();
process.exit(bad || errors.length ? 1 : 0);
