/**
 * 手机版式审计：390×844 视口逐章打开，检查 CSS2D 标签是否越出舞台。
 * 与 label-audit 的区别：移动视口、等场景挂载/自动回推完成后再量（4s）。
 * 用法：npm run audit:layout:mobile [-- --width 390 --height 844 --wait 4000]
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
const WIDTH = arg('width', 390);
const HEIGHT = arg('height', 844);
const WAIT = arg('wait', 4000);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath: CHROME, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'] });
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

let bad = 0;
let overlapChapters = 0;
let n = 0;
for (const c of CHAPTERS) {
  n += 1;
  if (n % 10 === 0) console.log(`… ${n}/${CHAPTERS.length}`);
  await page.goto(`${BASE}/#${c.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(WAIT);
  const measure = () => page.evaluate(() => {
    const s = document.querySelector('.stage').getBoundingClientRect();
    const labels = [...document.querySelectorAll('.label-3d')].map((el) => {
      const b = el.getBoundingClientRect();
      return { t: el.textContent.trim().slice(0, 26), l: b.left, r: b.right, tp: b.top, bt: b.bottom };
    });
    const out = labels.filter((x) => x.l < s.left - 1 || x.r > s.right + 1 || x.tp < s.top - 1 || x.bt > s.bottom + 1);
    let overlaps = 0;
    for (let i = 0; i < labels.length; i += 1) {
      for (let j = i + 1; j < labels.length; j += 1) {
        const a = labels[i];
        const b = labels[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.bt, b.bt) - Math.max(a.tp, b.tp);
        if (ox > 8 && oy > 8) overlaps += 1;
      }
    }
    return { out, overlaps, n: labels.length };
  });
  let r = await measure();
  if (r.out.length) {
    // 场景可能在 4s 后还在重绘标签；再等一拍，看自动回推是否收住
    await page.waitForTimeout(900);
    r = await measure();
  }
  if (r.out.length) {
    bad += 1;
    console.log(`✗ ${c.num} ${c.id} · ${r.out.length} 个标签越界`);
    r.out.slice(0, 4).forEach((x) => console.log(`   「${x.t}」 ${Math.round(x.l)}..${Math.round(x.r)} / ${Math.round(x.tp)}..${Math.round(x.bt)}`));
  }
  if (r.overlaps > 2) {
    overlapChapters += 1;
    console.log(`! ${c.num} ${c.id} · ${r.overlaps} 处标签重叠（密排场景，人工复核）`);
  }
}

console.log(`\n${CHAPTERS.length} 章 · ${WIDTH}×${HEIGHT} · 越界 ${bad} 章 · 重叠偏多 ${overlapChapters} 章 · console error ${errors.length}`);
await browser.close();
process.exit(bad || errors.length ? 1 : 0);
