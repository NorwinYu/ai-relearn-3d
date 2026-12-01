import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';

const BASE = { w: 1280, h: 720, tx: 1010, ty: 470, bw: 200, bh: 56 };
const ERR = { pixel: [12, -9], som: [3, 2], ax: [0, 0] };

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.85, 8.6), new THREE.Vector3(0, 0.3, 0));
  const root = stage.root;
  const state = { obs: 'pixel', shot: 1280, zoom: 1, dpr: 1, correct: true, scroll: 0, reuse: false };

  const head = makeLabel('同一块屏幕，四种坐标系：错一层就点偏', {
    className: 'note', position: new THREE.Vector3(-0.6, 2.45, 0),
  });
  root.add(head);

  /* ---------------- 左：屏幕 ---------------- */
  const panel = new THREE.Group();
  panel.position.set(-1.3, 0.55, 0);
  panel.add(paperCard(4.8, 2.8, { color: 0xfdfaf0, radius: 0.05 }));
  root.add(panel);

  const chrome = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.24), new THREE.MeshBasicMaterial({ color: 0xe7ddc8 }));
  chrome.position.set(0, 1.26, 0.02);
  panel.add(chrome);
  const dots = [0, 1, 2].map((i) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshBasicMaterial({ color: [0xd96a4a, 0xe0b04a, 0x6a9b6e][i] }));
    d.position.set(-2.12 + i * 0.14, 1.26, 0.03);
    panel.add(d);
    return d;
  });
  const url = makeLabel('shop.example.com/checkout', { className: 'year', position: new THREE.Vector3(0.45, 1.26, 0.03) });
  url.userData.el.style.fontSize = '7px';
  panel.add(url);

  const page = new THREE.Group();
  panel.add(page);

  const pageBg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.5), new THREE.MeshBasicMaterial({ color: 0xfbf7ec }));
  pageBg.position.set(0, -0.03, 0.005);
  page.add(pageBg);

  // 页面里的静态元素（与逻辑坐标对应）
  const block = (w, h, color, lx, ly, z = 0.02) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
    m.position.set(lx, ly, z);
    page.add(m);
    return m;
  };

  const sx = 4.6 / BASE.w;
  const sy = 2.5 / BASE.h;
  const PX = (lx) => (lx - BASE.w / 2) * sx;
  const PY = (ly) => (BASE.h / 2 - ly) * sy;

  block(0.4, 2.25, 0xf1e9d6, PX(70), PY(390));
  block(0.5, 0.045, 0xcfc4ad, PX(520), PY(145));
  block(0.95, 0.045, 0xd9cfba, PX(540), PY(235));
  block(1.2, 0.045, 0xd9cfba, PX(560), PY(295));
  block(1.0, 0.045, 0xd9cfba, PX(540), PY(355));
  block(0.42, 0.3, 0xdfe7f1, PX(790), PY(210));
  block(1.55, 1.0, 0xeef2f8, PX(1010), PY(400));
  block(0.85, 0.04, 0xcfc4ad, PX(1010), PY(310));
  block(0.65, 0.04, 0xd9cfba, PX(1010), PY(370));

  const pageLabels = [
    { t: '结算 / Checkout', x: 560, y: 80, s: 8, c: '#2b2723' },
    { t: '导航', x: 70, y: 80, s: 7, c: '#8a7f6c' },
    { t: '收货地址', x: 430, y: 218, s: 7, c: '#8a7f6c', left: true },
    { t: '支付方式', x: 430, y: 278, s: 7, c: '#8a7f6c', left: true },
    { t: '订单摘要', x: 1010, y: 296, s: 7.5, c: '#6f6555' },
    { t: '合计 ¥1,284', x: 1010, y: 420, s: 8, c: '#2b2723', mono: true },
  ];
  pageLabels.forEach((l) => {
    const lb = makeLabel(l.t, { position: new THREE.Vector3(PX(l.x), PY(l.y), 0.05) });
    lb.userData.el.style.fontSize = `${l.s}px`;
    lb.userData.el.style.color = l.c;
    if (l.mono) lb.userData.el.style.fontFamily = 'var(--mono)';
    if (l.left) lb.center.set(0, 0.5);
    page.add(lb);
  });

  const target = new THREE.Group();
  target.position.set(PX(BASE.tx), PY(BASE.ty), 0.04);
  target.add(paperCard(BASE.bw * sx, BASE.bh * sy, { color: 0x2f5b8f, radius: 0.02 }));
  const targetTxt = makeLabel('提交订单', { position: new THREE.Vector3(0, 0, 0.03) });
  targetTxt.userData.el.style.fontSize = '8px';
  targetTxt.userData.el.style.color = '#fbf7ec';
  target.add(targetTxt);
  page.add(target);

  const clickMark = new THREE.Group();
  page.add(clickMark);
  const clickLbl = makeLabel('', { className: 'year', position: new THREE.Vector3(0, 0, 0.08) });
  clickLbl.userData.el.style.fontSize = '8px';
  clickLbl.userData.el.style.color = '#bf4327';
  page.add(clickLbl);

  const som = new THREE.Group();
  page.add(som);

  /* ---------------- 右：坐标管线 ---------------- */
  const pipes = [
    { t: '显示器（逻辑）', v: '1280 × 720' },
    { t: '× DPR → 物理像素', v: '' },
    { t: '→ 截图尺寸（缩放 s）', v: '' },
    { t: '模型输出（截图坐标系）', v: '' },
    { t: '点击（换回屏幕）', v: '' },
  ];
  const pipeCards = pipes.map((_, i) => {
    const g = new THREE.Group();
    g.position.set(2.55, 1.55 - i * 0.62, 0);
    g.add(paperCard(2.3, 0.5, { color: i === 3 ? 0xf6e6b8 : 0xfbf7ec, radius: 0.04 }));
    const t = makeLabel('', { position: new THREE.Vector3(-1.05, 0.12, 0.03) });
    t.center.set(0, 0.5);
    t.userData.el.style.fontSize = '7px';
    t.userData.el.style.color = '#6f6555';
    g.add(t);
    const v = makeLabel('', { position: new THREE.Vector3(-1.05, -0.11, 0.03) });
    v.center.set(0, 0.5);
    v.userData.el.style.fontSize = '7.5px';
    v.userData.el.style.fontFamily = 'var(--mono)';
    g.add(v);
    root.add(g);
    return { g, t, v };
  });

  const arrowDown = [];
  for (let i = 0; i < pipes.length - 1; i += 1) {
    const a = arrowLine(
      new THREE.Vector3(2.55, 1.55 - i * 0.62 - 0.26, 0.03),
      new THREE.Vector3(2.55, 1.55 - (i + 1) * 0.62 + 0.26, 0.03),
      { color: C.ink, radius: 0.006, head: 0.045, opacity: 0.45 },
    );
    root.add(a);
    arrowDown.push(a);
  }

  const result = makeLabel('', { position: new THREE.Vector3(2.55, -1.5, 0.03) });
  result.userData.el.style.fontSize = '11px';
  root.add(result);

  const hint = makeLabel('', { className: 'year', position: new THREE.Vector3(-1.0, -1.28, 0.03) });
  root.add(hint);

  function drawSOM(show, targetRect) {
    while (som.children.length) {
      const c = som.children[0];
      som.remove(c);
      disposeObject(c);
    }
    if (!show) return;
    const cands = [
      { n: 1, lx: 600, ly: 250 },
      { n: 2, lx: 1200, ly: 250 },
      { n: 3, lx: targetRect.x + targetRect.w / 2, ly: targetRect.y + targetRect.h / 2 },
    ];
    cands.forEach((c) => {
      const badge = new THREE.Group();
      badge.position.set(PX(c.lx) - 0.12, PY(c.ly) + 0.1, 0.06);
      badge.add(paperCard(0.16, 0.16, { color: c.n === 3 ? 0xbf4327 : 0x6f6555, radius: 0.01 }));
      const t = makeLabel(String(c.n), { position: new THREE.Vector3(0, 0, 0.02) });
      t.userData.el.style.fontSize = '6.5px';
      t.userData.el.style.color = '#fff';
      badge.add(t);
      som.add(badge);
    });
  }

  function compute() {
    const zoom = state.zoom;
    // 模型看到的是「截图那一刻」的页面；复用旧坐标 = 用滚动前的位置
    const modelScroll = state.reuse ? 0 : state.scroll;
    const x0 = BASE.tx * zoom;
    const y0 = (BASE.ty - modelScroll) * zoom;
    const w = BASE.bw * zoom;
    const h = BASE.bh * zoom;
    const dpr = state.dpr;
    const physW = BASE.w * dpr;
    const s = state.shot / physW;
    const cx = (x0 + w / 2) * dpr * s;
    const cy = (y0 + h / 2) * dpr * s;
    const [ex, ey] = ERR[state.obs];
    const mx = Math.round(cx + ex);
    const my = Math.round(cy + ey);

    let px;
    let py;
    if (state.correct) {
      px = mx / s;
      py = my / s;
    } else {
      px = mx;
      py = my;
    }
    const clickLx = px / dpr;
    const clickLy = py / dpr;

    // 真实目标按当前滚动位置
    const ax0 = BASE.tx * zoom;
    const ay0 = (BASE.ty - state.scroll) * zoom;
    const tx = ax0 + w / 2;
    const ty = ay0 + h / 2;
    const hit = clickLx >= ax0 && clickLx <= ax0 + w && clickLy >= ay0 && clickLy <= ay0 + h;
    const dist = Math.hypot(clickLx - tx, clickLy - ty);
    return { zoom, x0: ax0, y0: ay0, w, h, dpr, s, mx, my, px, py, clickLx, clickLy, tx, ty, hit, dist };
  }

  function draw() {
    while (clickMark.children.length) {
      const c = clickMark.children[0];
      clickMark.remove(c);
      disposeObject(c);
    }
    const m = compute();
    drawSOM(state.obs === 'som', m);

    const cx = PX(m.clickLx);
    const cy = PY(m.clickLy);
    const col = m.hit ? C.green : C.red;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.11, 28), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    ring.position.set(cx, cy, 0.1);
    clickMark.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), new THREE.MeshBasicMaterial({ color: col }));
    dot.position.set(cx, cy, 0.1);
    clickMark.add(dot);
    if (!m.hit) {
      clickMark.add(sketchCurve([
        new THREE.Vector3(PX(m.tx), PY(m.ty), 0.08),
        new THREE.Vector3(cx, cy, 0.08),
      ], { color: col, radius: 0.004, dashed: true, amp: 0.001, segments: 12 }));
    }

    clickLbl.position.set(cx + 0.32, cy - 0.2, 0.1);
    clickLbl.userData.el.textContent = m.hit ? '点击命中' : `落空 ${Math.round(m.dist)}px`;

    // 目标框
    target.position.set(PX(m.tx), PY(m.ty), 0.04);
    target.scale.set(m.zoom, m.zoom, 1);

    pipeCards[0].t.userData.el.textContent = '显示器（逻辑）';
    pipeCards[1].t.userData.el.textContent = '× DPR → 物理像素';
    pipeCards[1].v.userData.el.textContent = `×${m.dpr} → ${BASE.w * m.dpr} × ${BASE.h * m.dpr}`;
    pipeCards[2].t.userData.el.textContent = '→ 截图尺寸（缩放 s）';
    pipeCards[2].v.userData.el.textContent = `${state.shot} × ${Math.round(state.shot * 9 / 16)} · s=${m.s.toFixed(3)}`;
    pipeCards[3].t.userData.el.textContent = state.reuse && state.scroll ? '模型输出（滚动前的旧坐标）' : '模型输出（截图坐标系）';
    pipeCards[3].v.userData.el.textContent = `(${m.mx}, ${m.my})`;
    pipeCards[0].v.userData.el.textContent = `1280 × 720 · zoom ${state.zoom * 100}%`;
    pipeCards[4].t.userData.el.textContent = state.correct ? '点击（换回屏幕）' : '点击（没换算，直接用截图 px）';
    pipeCards[4].v.userData.el.textContent = `(${Math.round(m.px)}, ${Math.round(m.py)}) px`;

    result.userData.el.textContent = m.hit ? '✓ 命中目标' : '✗ 点到别处';
    result.userData.el.style.color = m.hit ? '#3d7a52' : '#bf4327';

    hint.userData.el.textContent = state.obs === 'som'
      ? 'SOM：模型选编号 ③，执行侧用 bbox 中心点击'
      : state.obs === 'ax'
        ? 'AX：button#submit「提交订单」——按角色和名字定位，不估坐标'
        : '像素：模型只能从图里估坐标，误差随分辨率放大';

    controls.text('model', `(${m.mx}, ${m.my})`);
    controls.text('screen', `${Math.round(m.clickLx)}, ${Math.round(m.clickLy)}`);
    controls.text('off', `${Math.round(m.dist)} px`);
    controls.text('hit', m.hit ? '命中' : '落空');
  }

  controls.seg('obs', {
    label: '观察',
    options: [
      { v: 'pixel', label: '像素' },
      { v: 'som', label: 'Set-of-Mark' },
      { v: 'ax', label: 'AX 树' },
    ],
    value: state.obs,
    onChange: (v) => { state.obs = v; draw(); },
  });
  controls.seg('shot', {
    label: '截图宽',
    options: [{ v: '1280', label: '1280' }, { v: '1920', label: '1920' }, { v: '2560', label: '2560' }],
    value: String(state.shot),
    onChange: (v) => { state.shot = Number(v); draw(); },
  });
  controls.seg('zoom', {
    label: '缩放',
    options: [{ v: '1', label: '100%' }, { v: '1.25', label: '125%' }, { v: '1.5', label: '150%' }],
    value: String(state.zoom),
    onChange: (v) => { state.zoom = Number(v); draw(); },
  });
  controls.seg('dpr', {
    label: 'DPR',
    options: [{ v: '1', label: '1×' }, { v: '2', label: '2× Retina' }],
    value: String(state.dpr),
    onChange: (v) => { state.dpr = Number(v); draw(); },
  });
  controls.toggle('correct', {
    label: '按截图换算', value: true,
    onChange: (v) => { state.correct = v; draw(); },
  });
  controls.toggle('scroll', {
    label: '页面滚动 200px', value: false,
    onChange: (v) => { state.scroll = v ? 200 : 0; draw(); },
  });
  controls.toggle('reuse', {
    label: '复用滚动前坐标', value: false,
    onChange: (v) => { state.reuse = v; draw(); },
  });
  controls.readout('model', { label: '模型坐标' });
  controls.readout('screen', { label: '屏幕点击' });
  controls.readout('off', { label: '偏移' });
  controls.readout('hit', { label: '结果' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#2f5b8f"></span>目标按钮</span>
    <span class="lg"><span class="sw" style="background:#bf4327"></span>点击落点</span>
    <span class="lg" style="color:var(--ink-faint)">右列是四层换算，任意一层漏掉都会偏</span>`;

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'cuaground', label: 'CUA Grounding' };
