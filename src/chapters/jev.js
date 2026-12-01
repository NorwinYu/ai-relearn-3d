import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';

const STATES = { 2: 2000, 8: 8000, 32: 32000 };

const CARDS = [
  { key: 'choice', title: 'Choice · K=4', llmTok: 12 },
  { key: 'score', title: 'Score · 1–5', llmTok: 9 },
  { key: 'noul', title: 'Noul · 标量', llmTok: 7 },
  { key: 'box', title: 'Box · 证据框', llmTok: 41 },
];

const CARD_Y = [1.55, 0.55, -0.45, -1.45];

function clearGroup(g) {
  while (g.children.length) {
    const c = g.children[0];
    g.remove(c);
    disposeObject(c);
  }
}

function fmtMs(ms) {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

function fmtCost(v) {
  if (v >= 0.1) return `$${v.toFixed(2)}`;
  if (v >= 0.001) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(6)}`;
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.55, 8.6), new THREE.Vector3(0, 0.25, 0));
  const root = stage.root;
  const state = { mode: 'jev', ctx: 8, n: 8 };

  const head = makeLabel('同一份 state，四个问题：读概率 vs 写文本', {
    className: 'note', position: new THREE.Vector3(-0.95, 2.42, 0),
  });
  root.add(head);

  /* ---------------- 左：state 纸片 ---------------- */
  const stateCard = new THREE.Group();
  stateCard.position.set(-2.7, 0.35, 0);
  stateCard.add(paperCard(1.75, 2.85, { color: 0xfdfaf0, radius: 0.05 }));
  root.add(stateCard);

  const stateTitle = makeLabel('STATE', { className: 'year', position: new THREE.Vector3(-0.78, 1.14, 0.03) });
  stateTitle.center.set(0, 0.5);
  stateTitle.userData.el.style.fontSize = '8px';
  stateCard.add(stateTitle);

  const stateBody = new THREE.Group();
  stateCard.add(stateBody);

  const stateNote = makeLabel('', { className: 'year', position: new THREE.Vector3(-2.7, -1.3, 0.03) });
  stateNote.userData.el.style.fontSize = '8.5px';
  root.add(stateNote);

  function drawState() {
    clearGroup(stateBody);
    const k = state.ctx;
    const rows = k === 2 ? 4 : k === 8 ? 8 : 10;
    const step = k === 32 ? 0.115 : 0.14;
    for (let i = 0; i < rows; i += 1) {
      const w = 1.3 - (i % 4 === 3 ? 0.45 : 0) - ((i * 37) % 17) / 100;
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 0.055),
        new THREE.MeshBasicMaterial({ color: i % 5 === 0 ? 0xa89c85 : 0xd3c8b2 }),
      );
      bar.position.set(-0.8 + w / 2, 0.92 - i * step, 0.02);
      stateBody.add(bar);
    }

    // 图片缩略图：state 里也能带图
    const thumb = new THREE.Group();
    thumb.position.set(-0.5, -0.98, 0.02);
    thumb.add(paperCard(0.6, 0.44, { color: 0xdfe7f1, radius: 0.02 }));
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(0.055, 16),
      new THREE.MeshBasicMaterial({ color: C.yellow }),
    );
    sun.position.set(0.14, 0.09, 0.015);
    thumb.add(sun);
    thumb.add(sketchCurve([
      new THREE.Vector3(-0.24, -0.14, 0.015),
      new THREE.Vector3(-0.05, 0.04, 0.015),
      new THREE.Vector3(0.07, -0.05, 0.015),
      new THREE.Vector3(0.2, 0.02, 0.015),
      new THREE.Vector3(0.27, -0.14, 0.015),
    ], { color: C.blue, radius: 0.006, amp: 0.003, segments: 30 }));
    const cap = makeLabel('IMG', { className: 'year', position: new THREE.Vector3(0, -0.3, 0.02) });
    cap.userData.el.style.fontSize = '6.5px';
    thumb.add(cap);
    stateBody.add(thumb);

    stateNote.userData.el.textContent = `state · ${k}k token`;
  }

  /* ---------------- 中：共享 prefill ---------------- */
  const trunk = new THREE.Group();
  trunk.position.set(-0.85, 0.35, 0);
  trunk.add(paperCard(0.95, 2.5, { color: 0xe7eef8, radius: 0.05 }));
  root.add(trunk);

  for (let i = 0; i < 3; i += 1) {
    const layer = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xc9d8ea }),
    );
    layer.position.set(0, 0.66 - i * 0.22, 0.02);
    trunk.add(layer);
  }

  const trunkLbl = makeLabel('73 ms + 6 ms/1k', { className: 'year', position: new THREE.Vector3(0, -0.5, 0.03) });
  trunkLbl.userData.el.style.fontSize = '7px';
  trunk.add(trunkLbl);

  const trunkTitle = makeLabel('共享 prefill（1 次）', { position: new THREE.Vector3(-0.85, 1.92, 0.02) });
  trunkTitle.userData.el.style.fontSize = '9.5px';
  root.add(trunkTitle);

  const readArrow = arrowLine(
    new THREE.Vector3(-1.8, 0.35, 0.03),
    new THREE.Vector3(-1.36, 0.35, 0.03),
    { color: C.ink, radius: 0.009, head: 0.06 },
  );
  root.add(readArrow);
  const readLbl = makeLabel('读一次', { className: 'year', position: new THREE.Vector3(-1.68, 0.6, 0.03) });
  readLbl.userData.el.style.fontSize = '7.5px';
  root.add(readLbl);

  /* ---------------- 右：四张问题卡 ---------------- */
  const cardGroups = CARDS.map((c, i) => {
    const g = new THREE.Group();
    g.position.set(1.33, CARD_Y[i], 0);
    g.add(paperCard(2.55, 0.78, { color: 0xfbf7ec, radius: 0.045 }));
    const t = makeLabel(c.title, { position: new THREE.Vector3(-1.16, 0.26, 0.03) });
    t.center.set(0, 0.5);
    t.userData.el.style.fontSize = '8.5px';
    t.userData.el.style.color = '#6f6555';
    g.add(t);
    const body = new THREE.Group();
    g.add(body);
    root.add(g);
    return { c, g, body };
  });

  const fan = new THREE.Group();
  root.add(fan);
  const chain = new THREE.Group();
  root.add(chain);

  const badge = makeLabel('', { className: 'year', position: new THREE.Vector3(2.28, 2.08, 0.03) });
  badge.userData.el.style.fontSize = '8px';
  root.add(badge);

  /* ---------------- 底部读数 ---------------- */
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0.35, -2.18, 0.03) });
  note.userData.el.style.fontSize = '10px';
  root.add(note);

  const chainLbl = makeLabel('', { className: 'year', position: new THREE.Vector3(1.9, -1.95, 0.03) });
  chainLbl.userData.el.style.fontSize = '8px';
  chainLbl.userData.el.style.color = '#bf4327';
  root.add(chainLbl);

  function metrics() {
    const st = STATES[state.ctx];
    const total = st + state.n * 50 + 300;
    return {
      st,
      total,
      ms: 73 + 6.0 * (total / 1000),
      cost: total * 42e-9,
      llmMs: state.n * (st * 0.025 + 1200),
      llmCost: state.n * (st / 1e6 * 2.5 + 120 / 1e6 * 10),
    };
  }

  /* ---------------- Choice 卡 ---------------- */
  function drawChoice(body) {
    const probs = [0.52, 0.27, 0.14, 0.07];
    const baseY = -0.3;
    probs.forEach((p, i) => {
      const h = 0.5 * p + 0.02;
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(0.2, h),
        new THREE.MeshBasicMaterial({ color: i === 0 ? C.red : C.blue, transparent: true, opacity: i === 0 ? 0.95 : 0.55 }),
      );
      bar.position.set(-0.98 + i * 0.28, baseY + h / 2, 0.02);
      body.add(bar);
      const v = makeLabel(`${Math.round(p * 100)}%`, { className: 'year', position: new THREE.Vector3(-0.98 + i * 0.28, baseY + h + 0.08, 0.03) });
      v.userData.el.style.fontSize = '6.5px';
      body.add(v);
      const k = makeLabel('ABCD'[i], { className: 'year', position: new THREE.Vector3(-0.98 + i * 0.28, baseY - 0.09, 0.03) });
      k.userData.el.style.fontSize = '6px';
      body.add(k);
    });
    const sum = makeLabel('Σ 1.00', { className: 'year', position: new THREE.Vector3(0.5, 0.18, 0.03) });
    sum.center.set(0, 0.5);
    sum.userData.el.style.fontSize = '7.5px';
    body.add(sum);
    const pick = makeLabel('argmax → A', { className: 'year', position: new THREE.Vector3(0.5, -0.05, 0.03) });
    pick.center.set(0, 0.5);
    pick.userData.el.style.fontSize = '7.5px';
    body.add(pick);
  }

  /* ---------------- Score 卡 ---------------- */
  function drawScore(body) {
    for (let i = 0; i < 5; i += 1) {
      const on = i < 4;
      const dot = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 20),
        new THREE.MeshBasicMaterial({ color: on ? C.red : 0xe0d6c1 }),
      );
      dot.position.set(-0.9 + i * 0.3, -0.02, 0.02);
      body.add(dot);
      const k = makeLabel(String(i + 1), { className: 'year', position: new THREE.Vector3(-0.9 + i * 0.3, -0.2, 0.03) });
      k.userData.el.style.fontSize = '6px';
      body.add(k);
    }
    const v = makeLabel('4 / 5', { className: 'year', position: new THREE.Vector3(0.55, -0.02, 0.03) });
    v.center.set(0, 0.5);
    v.userData.el.style.fontSize = '7.5px';
    body.add(v);
  }

  /* ---------------- Noul 卡 ---------------- */
  function drawNoul(body) {
    const big = makeLabel('0.78', { position: new THREE.Vector3(-0.78, -0.02, 0.03) });
    big.userData.el.style.fontSize = '17px';
    big.userData.el.style.fontFamily = 'var(--mono)';
    big.userData.el.style.color = '#2f5b8f';
    body.add(big);
    const track = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), new THREE.MeshBasicMaterial({ color: 0xe8dfcc }));
    track.position.set(0.12, -0.02, 0.01);
    body.add(track);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * 0.78, 0.12), new THREE.MeshBasicMaterial({ color: C.blue }));
    fill.position.set(0.12 - 0.45 + 0.9 * 0.78 / 2, -0.02, 0.02);
    body.add(fill);
    const t = makeLabel('无 confidence', { className: 'year', position: new THREE.Vector3(0.3, 0.24, 0.03) });
    t.center.set(0, 0.5);
    t.userData.el.style.fontSize = '7px';
    body.add(t);
  }

  /* ---------------- Box 卡 ---------------- */
  function drawBox(body) {
    const page = new THREE.Group();
    page.position.set(-0.9, -0.02, 0.02);
    page.add(paperCard(0.62, 0.5, { color: 0xf3ead3, radius: 0.02 }));
    for (let i = 0; i < 4; i += 1) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.34 - (i % 2) * 0.1, 0.03), new THREE.MeshBasicMaterial({ color: 0xb9ab8f }));
      line.position.set(-0.06, 0.12 - i * 0.08, 0.01);
      page.add(line);
    }
    page.add(sketchCurve([
      new THREE.Vector3(-0.2, -0.16, 0.02), new THREE.Vector3(0.24, -0.16, 0.02),
      new THREE.Vector3(0.24, 0.0, 0.02), new THREE.Vector3(-0.2, 0.0, 0.02),
      new THREE.Vector3(-0.2, -0.16, 0.02),
    ], { color: C.red, radius: 0.006, dashed: true, amp: 0.003, segments: 40 }));
    body.add(page);
    const t = makeLabel('框出证据 · bbox 坐标', { className: 'year', position: new THREE.Vector3(0.1, -0.02, 0.03) });
    t.center.set(0, 0.5);
    t.userData.el.style.fontSize = '7.5px';
    body.add(t);
  }

  /* ---------------- LLM 对照：每卡生成 + 解析 ---------------- */
  function drawLLMCard(body, tok) {
    const n = Math.min(7, Math.max(3, Math.round(tok / 6)));
    for (let i = 0; i < n; i += 1) {
      const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xe3d6bf }));
      sq.position.set(-0.95 + i * 0.13, -0.05, 0.02);
      body.add(sq);
    }
    const t = makeLabel(`写 ${tok} token → 解析`, { className: 'year', position: new THREE.Vector3(0.12, -0.05, 0.03) });
    t.center.set(0, 0.5);
    t.userData.el.style.fontSize = '7.5px';
    body.add(t);
    const r = makeLabel('1 次调用 · ≈1.2 s', { className: 'year', position: new THREE.Vector3(0.12, 0.15, 0.03) });
    r.center.set(0, 0.5);
    r.userData.el.style.fontSize = '7px';
    r.userData.el.style.color = '#bf4327';
    body.add(r);
  }

  function drawCards() {
    cardGroups.forEach(({ c, body }) => {
      clearGroup(body);
      if (state.mode === 'jev') {
        if (c.key === 'choice') drawChoice(body);
        else if (c.key === 'score') drawScore(body);
        else if (c.key === 'noul') drawNoul(body);
        else drawBox(body);
      } else {
        drawLLMCard(body, c.llmTok);
      }
    });
  }

  function drawArrows() {
    clearGroup(fan);
    clearGroup(chain);
    if (state.mode === 'jev') {
      CARD_Y.forEach((y) => {
        fan.add(arrowLine(
          new THREE.Vector3(-0.37, 0.35, 0.02),
          new THREE.Vector3(0.02, y, 0.02),
          { color: C.blue, radius: 0.007, head: 0.05, opacity: 0.65, bow: y === 0.35 ? 0 : -0.12 },
        ));
      });
    } else {
      chain.add(sketchCurve([
        new THREE.Vector3(2.68, CARD_Y[0] - 0.4, 0.01),
        new THREE.Vector3(2.68, CARD_Y[CARD_Y.length - 1] + 0.4, 0.01),
      ], { color: C.red, radius: 0.004, dashed: true, opacity: 0.45, amp: 0.002, segments: 40 }));
      for (let i = 0; i < CARD_Y.length - 1; i += 1) {
        chain.add(arrowLine(
          new THREE.Vector3(2.68, CARD_Y[i] - 0.4, 0.02),
          new THREE.Vector3(2.68, CARD_Y[i + 1] + 0.4, 0.02),
          { color: C.red, radius: 0.007, head: 0.05, dashed: true },
        ));
      }
    }
    chainLbl.userData.el.textContent = state.mode === 'llm' ? '串行：每题一次调用' : '';
  }

  function drawAll() {
    const m = metrics();
    drawState();
    drawCards();
    drawArrows();

    trunkTitle.userData.el.textContent = state.mode === 'jev'
      ? '共享 prefill（1 次）'
      : `×${state.n} 次调用（每次都读 state）`;
    trunkTitle.userData.el.style.color = state.mode === 'jev' ? '' : '#bf4327';
    trunkLbl.userData.el.textContent = state.mode === 'jev' ? '73 ms + 6 ms/1k' : '重复 prefill';

    badge.userData.el.textContent = state.n > 4 ? (state.mode === 'jev' ? `×${state.n} 题并行` : `×${state.n} 串行`) : '';
    badge.userData.el.style.color = state.mode === 'jev' ? '' : '#bf4327';
    readLbl.userData.el.textContent = state.mode === 'jev' ? '读一次' : `读 ${state.n} 次`;

    const jev = state.mode === 'jev';
    controls.text('lat', jev ? fmtMs(m.ms) : fmtMs(m.llmMs));
    controls.text('cost', jev ? fmtCost(m.cost) : fmtCost(m.llmCost));
    controls.text('tok', jev ? `${(m.total / 1000).toFixed(1)}k` : `${((m.st * state.n) / 1000).toFixed(0)}k`);

    note.userData.el.innerHTML = jev
      ? `state 只进一次：${state.n} 题摊薄后每题 <b>${fmtCost(m.cost / state.n)}</b>，延迟只多出问题本身的 token`
      : `state 被重复 ${state.n} 遍：输入 token 是决策模型的 ${Math.round((m.st * state.n) / m.total)}×，还要逐题解析`;
  }

  controls.seg('mode', {
    label: '路线',
    options: [
      { v: 'jev', label: '决策模型 Jev' },
      { v: 'llm', label: 'LLM 对照' },
    ],
    value: state.mode,
    onChange: (v) => { state.mode = v; drawAll(); },
  });
  controls.seg('ctx', {
    label: 'state',
    options: [
      { v: '2', label: '2k' },
      { v: '8', label: '8k' },
      { v: '32', label: '32k' },
    ],
    value: String(state.ctx),
    onChange: (v) => { state.ctx = Number(v); drawAll(); },
  });
  controls.seg('n', {
    label: '问题数',
    options: [
      { v: '1', label: '1' },
      { v: '8', label: '8' },
      { v: '32', label: '32' },
    ],
    value: String(state.n),
    onChange: (v) => { state.n = Number(v); drawAll(); },
  });
  controls.readout('lat', { label: '延迟' });
  controls.readout('cost', { label: '成本' });
  controls.readout('tok', { label: '输入 token' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#2f5b8f"></span>读头输出（概率 / 分数 / 框）</span>
    <span class="lg"><span class="sw" style="background:#bf4327"></span>LLM 的生成与解析</span>
    <span class="lg" style="color:var(--ink-faint)">state 只进一次 = 摊薄成本</span>`;

  drawAll();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'jev', label: 'Decision Model / Jev' };
