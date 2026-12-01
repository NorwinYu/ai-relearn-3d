import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, arcBetween, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const SRC = ['猫', '追', '老鼠'];
const OUT = ['the', 'cat', 'chased', 'the', 'mouse'];

/* 对齐权重：每一步 decoder 看向哪些 encoder 位置 */
const ALIGN = [
  [0.78, 0.16, 0.06],
  [0.9, 0.05, 0.05],
  [0.05, 0.85, 0.1],
  [0.1, 0.3, 0.6],
  [0.03, 0.07, 0.9],
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.7, 8.8), new THREE.Vector3(0.1, 0.25, 0));

  const root = stage.root;
  const state = { attention: true, step: 0, playing: true, timer: 0 };

  const encY = 1.35;
  const decY = -0.95;
  const encPos = SRC.map((_, i) => new THREE.Vector3(-2.85 + i * 0.95, encY, 0));
  const decPos = OUT.map((_, i) => new THREE.Vector3(-2.35 + i * 1.2, decY, 0));

  /* ---------------- encoder ---------------- */
  const encGroup = new THREE.Group();
  root.add(encGroup);
  SRC.forEach((tok, i) => {
    const g = new THREE.Group();
    g.position.copy(encPos[i]);
    g.add(paperCard(0.74, 0.5, { color: C.paperLo }));
    const lab = makeLabel(tok, { className: 'card-label', position: new THREE.Vector3(0, 0.01, 0.04) });
    lab.userData.el.style.fontSize = '17px';
    g.add(lab);
    encGroup.add(g);
  });
  encGroup.add(makeLabel('encoder（逐词读入）', {
    className: 'year',
    position: new THREE.Vector3(-1.9, encY + 0.62, 0),
  }));

  /* ---------------- context ---------------- */
  const ctx = new THREE.Group();
  ctx.position.set(0.45, encY, 0);
  ctx.add(paperCard(1.05, 0.62, { color: 0xf6e6b8 }));
  ctx.add(makeLabel('context', { className: 'year', position: new THREE.Vector3(0, 0.16, 0.04) }));
  ctx.add(makeLabel('一个定长向量', { className: 'note', position: new THREE.Vector3(0, -0.17, 0.04) }));
  root.add(ctx);
  encGroup.add(arrowLine(new THREE.Vector3(encPos[2].x + 0.42, encY, 0), new THREE.Vector3(0.45 - 0.6, encY, 0), {
    color: C.ink, radius: 0.011, opacity: 0.6, head: 0.06,
  }));

  /* ---------------- decoder ---------------- */
  const decGroup = new THREE.Group();
  root.add(decGroup);
  const slots = [];
  OUT.forEach((tok, i) => {
    const g = new THREE.Group();
    g.position.copy(decPos[i]);
    const card = paperCard(0.98, 0.5, { color: C.paper });
    g.add(card);
    const lab = makeLabel(tok, { position: new THREE.Vector3(0, 0.01, 0.04) });
    lab.userData.el.style.fontSize = '13px';
    g.add(lab);
    decGroup.add(g);
    slots.push({ g, card, lab, tok });
  });
  decGroup.add(makeLabel('decoder（逐词生成）', {
    className: 'year',
    position: new THREE.Vector3(1.6, decY - 0.6, 0),
  }));

  /* ---------------- 连线 ---------------- */
  const noAttn = new THREE.Group();
  const attn = new THREE.Group();
  root.add(noAttn);
  root.add(attn);

  decPos.forEach((p) => {
    noAttn.add(
      sketchCurve(
        [new THREE.Vector3(0.45, encY - 0.34, 0), new THREE.Vector3(0.45, p.y + 0.34, 0), new THREE.Vector3(p.x, p.y + 0.3, 0)],
        { color: C.ink, radius: 0.008, opacity: 0.28, dashed: true, dashScale: 0.8 },
      ),
    );
  });
  noAttn.add(makeLabel('没有 attention：每个词都只能看同一个向量', {
    className: 'note',
    position: new THREE.Vector3(0.4, -0.35, 0),
  }));

  function rebuildAttention() {
    while (attn.children.length) {
      const c = attn.children[0];
      attn.remove(c);
      disposeObject(c);
    }
    const target = decPos[state.step];
    ALIGN[state.step].forEach((w, j) => {
      if (w < 0.04) return;
      const a = new THREE.Vector3(encPos[j].x, encY - 0.3, 0);
      const b = new THREE.Vector3(target.x, target.y + 0.3, 0);
      const pts = arcBetween(a, b, 0.35, 0.08);
      attn.add(
        sketchCurve(pts, {
          color: C.red,
          radius: 0.003 + w * 0.032,
          opacity: 0.25 + w * 0.7,
          amp: 0.005,
          segments: 26,
        }),
      );
      const p = pts[Math.floor(pts.length * 0.78)];
      const wl = makeLabel(w.toFixed(2), { className: 'year', position: p.clone().add(new THREE.Vector3(0.16, 0.02, 0)) });
      attn.add(wl);
    });
  }

  function applyStep() {
    slots.forEach((s, i) => {
      const on = i === state.step;
      s.g.scale.setScalar(on ? 1.1 : 1);
      s.card.children[0].material.color.set(i < state.step ? 0xe9dfc6 : on ? 0xfff3cf : C.paper);
    });
    attn.visible = state.attention;
    noAttn.visible = !state.attention;
    if (state.attention) rebuildAttention();
  }

  /* ---------------- 控件 ---------------- */
  const attnBtn = document.createElement('button');
  attnBtn.className = 'pill on';
  attnBtn.textContent = 'attention';
  attnBtn.addEventListener('click', () => {
    state.attention = !state.attention;
    attnBtn.classList.toggle('on', state.attention);
    applyStep();
  });
  controls.group('模式', attnBtn);

  const playBtn = document.createElement('button');
  playBtn.className = 'btn tiny';
  playBtn.textContent = '⏸ 暂停';
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
  });
  controls.group(null, playBtn);

  controls.button({
    label: '单步 →',
    onClick: () => {
      state.playing = false;
      playBtn.textContent = '▶ 播放';
      state.step = (state.step + 1) % OUT.length;
      applyStep();
    },
  });
  controls.button({
    label: '重置',
    onClick: () => {
      state.step = 0;
      state.playing = true;
      playBtn.textContent = '⏸ 暂停';
      applyStep();
    },
  });

  renderLegend(legend, [
    { color: '#2b2723', label: 'encoder 状态（每个词一个）' },
    { color: '#bf4327', label: 'attention 权重：当前解码步看哪里' },
    { color: '#bf4327', dot: true, label: '当前解码位置' },
  ]);

  applyStep();

  const off = stage.onFrame((dt) => {
    ctx.scale.setScalar(1 + Math.sin(performance.now() / 600) * 0.02);
    if (!state.playing) return;
    state.timer += dt;
    if (state.timer < 1.35) return;
    state.timer = 0;
    state.step = (state.step + 1) % OUT.length;
    applyStep();
  });

  return () => {
    off();
    disposeObject(root);
  };
}

export const meta = { id: 'seq2seq', label: 'seq2seq' };
