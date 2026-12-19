import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, inkedSphere, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';
import { chapterById } from '../data/chapters.js';
import { CURRICULUM, SHORT } from '../data/curriculum.js';

const HISTORY = [
  { id: 'perceptron', year: 1958, row: 0 },
  { id: 'bp', year: 1986, row: 0 },
  { id: 'lstm', year: 1997, row: 0 },
  { id: 'cnn', year: 1998, row: 0 },
  { id: 'word2vec', year: 2013, row: 0 },
  { id: 'optimizer', year: 2014, row: 0 },
  { id: 'rnn', year: 2014, row: 0 },
  { id: 'seq2seq', year: 2014, row: 0 },
  { id: 'gnn', year: 2016, row: 0 },
  { id: 'atlas', year: 2017, row: 0 },
  { id: 'attention', year: 2017, row: 1 },
  { id: 'rl', year: 2017, row: 1 },
  { id: 'rlalgo', year: 2017, row: 1 },
  { id: 'objectives', year: 2018, row: 1 },
  { id: 'scaling', year: 2020, row: 1 },
  { id: 'position', year: 2021, row: 1 },
  { id: 'moe', year: 2021, row: 1 },
  { id: 'multimodal', year: 2021, row: 1 },
  { id: 'alignment', year: 2022, row: 1 },
  { id: 'inference', year: 2023, row: 1 },
  { id: 'moedeep', year: 2024, row: 1 },
  { id: 'landscape', year: 2026, row: 1 },
];

const VIEWS = {
  history: { z: 16.5, ty: -0.05 },
  agent: { z: 15.6, ty: 0.1, labelX: -4.9, lineX: -4.7, ys: [3.05, 2.55, 2.05, 1.55, 1.05, 0.55, 0.05, -0.45, -0.95, -1.45, -1.95, -2.45, -2.95, -3.45, -3.95] },
  infra: { z: 11.6, ty: 0, labelX: -4.3, lineX: -4.1, ys: [2.3, 1.15, 0, -1.15, -2.3] },
  classic: { z: 11.5, ty: 0, labelX: -4.1, lineX: -3.9, ys: [1.15, -1.15] },
};

export function mount({ stage, controls, legend, hoverEl, onNavigate, onView, chapter, view }) {
  const VALID = ['history', 'agent', 'infra', 'classic'];
  const state = { view: VALID.includes(view) ? view : 'history' };
  const init = VIEWS[state.view];
  stage.setCamera(new THREE.Vector3(0.2, 1.1, init.z), new THREE.Vector3(0.2, init.ty, 0));
  stage.setAutoRotate(0);

  const root = stage.root;
  const board = new THREE.Group();
  let ctas = [];
  root.add(board);
  let objs = [];

  const title = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 3.55, 0) });
  root.add(title);
  const subtitle = makeLabel('', { className: 'year', position: new THREE.Vector3(0, 3.22, 0) });
  root.add(subtitle);

  function clearBoard() {
    while (board.children.length) {
      const c = board.children[0];
      board.remove(c);
      disposeObject(c);
    }
    objs = [];
    ctas = [];
  }

  function node(x, y, id, color, big = false) {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const ball = inkedSphere(big ? 0.11 : 0.075, color, { seg: 16 });
    const pickId = objs.length;
    ball.userData.pickId = pickId;
    ball.traverse((o) => (o.userData.pickId = pickId));
    g.add(ball);
    board.add(g);
    objs.push({ g, ball, id, x, y, baseY: y });
    return g;
  }

  function drawHistory() {
    /* 手机竖屏：横向 22 个节点必然叠字，改成两列纵向年表 */
    const narrow = stage.camera.aspect < 1.05;
    if (narrow) {
      const list = [...HISTORY].sort((a, b) => a.year - b.year);
      const colStep = 3.5;
      const rowStep = 0.62;
      const rows = Math.ceil(list.length / 2);
      const y0 = ((rows - 1) * rowStep) / 2 - 0.4;
      list.forEach((h, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = col === 0 ? -1.75 : 1.75;
        const y = y0 - row * rowStep;
        const color = h.row === 0 ? C.ink : C.red;
        const ch = chapterById(h.id);
        const g = node(x, y, h.id, color, h.id === 'attention');
        const lb = makeLabel(`${h.year} ${SHORT[h.id] || ch.title}`, {
          position: new THREE.Vector3(0.17, 0, 0.03),
        });
        lb.center.set(0, 0.5);
        lb.userData.el.style.fontSize = '9px';
        g.add(lb);
      });
      [0, 1].forEach((col) => {
        const x = col === 0 ? -1.75 : 1.75;
        const last = y0 - (Math.floor((list.length - 1 - col) / 2)) * rowStep;
        board.add(sketchCurve(
          [new THREE.Vector3(x, y0 + 0.28, -0.05), new THREE.Vector3(x, last - 0.28, -0.05)],
          { color: col === 0 ? C.ink : C.red, radius: 0.005, opacity: 0.18, amp: 0.003 },
        ));
      });
      title.position.set(0, 3.55, 0);
      subtitle.position.set(0, 3.22, 0);
      title.userData.el.textContent = '历史主线：22 个节点，按年份从上往下';
      subtitle.userData.el.textContent = '黑 = A 轨骨架 · 红 = B 轨大模型 · 点节点进入';
      const tip = makeLabel('按轨道找章节用上方「跳转」；点圆点直接进入', {
        className: 'year', position: new THREE.Vector3(0, -4.15, 0),
      });
      tip.userData.el.style.fontSize = '9px';
      board.add(tip);
      return;
    }
    const rows = [
      { y: 1.5, color: C.ink, ids: HISTORY.filter((h) => h.row === 0) },
      { y: -1.5, color: C.red, ids: HISTORY.filter((h) => h.row === 1) },
    ];
    rows.forEach((row) => {
      const n = row.ids.length;
      const step = 1.05;
      const x0 = -((n - 1) * step) / 2;
      board.add(sketchCurve(
        [new THREE.Vector3(x0 - 0.4, row.y, -0.05), new THREE.Vector3(-x0 + 0.4, row.y, -0.05)],
        { color: row.color, radius: 0.008, opacity: 0.25, amp: 0.004 },
      ));
      row.ids.forEach((h, i) => {
        const ch = chapterById(h.id);
        const g = node(x0 + i * step, row.y, h.id, row.color, h.id === 'attention');
        const yl = makeLabel(`${h.year}`, { className: 'year', position: new THREE.Vector3(0, 0.3, 0) });
        yl.userData.el.style.fontSize = '8.5px';
        g.add(yl);
        const nl = makeLabel(SHORT[h.id] || ch.title, { position: new THREE.Vector3(0, -0.3, 0) });
        nl.userData.el.style.fontSize = '9.5px';
        g.add(nl);
      });
    });

    // 入口：三条推荐路线
    // 推荐路径：从骨架到落地
    const PATH = [
      { to: 'perceptron', t: '① A1 感知机' },
      { to: 'attention', t: '② B1 Attention' },
      { to: 'agent', t: '③ C7 Agent 循环' },
      { to: 'codingagents', t: '④ C36 Coding Agent' },
    ];
    PATH.forEach((c, i) => {
      const x = -4.55 + i * 3.0;
      const g = new THREE.Group();
      g.position.set(x, -2.75, 0.02);
      g.userData.pickId = `go:${c.to}`;
      g.add(paperCard(2.35, 0.58, { color: 0xf7f1e1, radius: 0.05 }));
      const lb = makeLabel(c.t, { position: new THREE.Vector3(0, 0, 0.03) });
      lb.userData.el.style.fontSize = '9.5px';
      lb.userData.el.style.fontFamily = 'var(--mono)';
      g.add(lb);
      board.add(g);
      ctas.push({ g, to: c.to });
      if (i < PATH.length - 1) {
        const ar = makeLabel('→', { className: 'note', position: new THREE.Vector3(x + 1.5, -2.75, 0.03) });
        ar.userData.el.style.fontSize = '13px';
        board.add(ar);
      }
    });
    const goLab = makeLabel('第一次来：按这条线走，或直接点上面的年份节点', {
      className: 'year', position: new THREE.Vector3(0, -3.35, 0),
    });
    goLab.userData.el.style.fontSize = '9px';
    board.add(goLab);

    title.position.set(0, 3.55, 0);
    subtitle.position.set(0, 3.22, 0);
    title.userData.el.textContent = '历史主线：A 轨（上）与 B 轨（下），各自按年份从左到右';
    subtitle.userData.el.textContent = `${HISTORY.length} 个有年份的节点 · 点击进入 · 基建与经典 ML 见其他视图`;
  }

  function drawLanes(view) {
    const cfg = VIEWS[view];
    const track = view === 'agent' ? 'C' : view === 'infra' ? 'D' : 'E';
    const groups = CURRICULUM.find((t) => t.track === track).groups;
    const color = track === 'C' ? C.blue : track === 'D' ? C.green : C.ink;
    const ys = cfg.ys;

    groups.forEach((grp, gi) => {
      const y = ys[gi];
      board.add(makeLabel(grp.label, { className: 'note', position: new THREE.Vector3(cfg.labelX, y, 0) }));
      board.add(sketchCurve(
        [new THREE.Vector3(cfg.lineX, y, -0.05), new THREE.Vector3(3.7, y, -0.05)],
        { color, radius: 0.006, opacity: 0.2, amp: 0.004 },
      ));
      const step = Math.min(1.3, 6.4 / Math.max(1, grp.ids.length - 1));
      grp.ids.forEach((id, i) => {
        const ch = chapterById(id);
        const g = node(-3.25 + i * step, y, id, color, id === 'agent');
        const lb = makeLabel(`${ch.num} ${SHORT[id] || ''}`, {
          position: new THREE.Vector3(0, -0.26 - (i % 2) * 0.18, 0),
        });
        lb.userData.el.style.fontSize = grp.ids.length > 6 ? '8.4px' : '9px';
        g.add(lb);
      });
    });

    const topY = view === 'agent' ? 3.9 : 3.4;
    title.position.set(0, topY, 0);
    subtitle.position.set(0, topY - 0.3, 0);
    const labels = {
      agent: ['Agent 工程：44 章，15 组', '从模型适配到系统与面试'],
      infra: ['基建与部署：13 章，5 组', '训练、推理引擎、本地部署、生成、数据'],
      classic: ['经典 ML：4 章，2 组', '偏差-方差、树与集成、推荐、时序'],
    };
    title.userData.el.textContent = labels[view][0];
    subtitle.userData.el.textContent = labels[view][1];
  }

  function draw() {
    clearBoard();
    if (state.view === 'history') drawHistory();
    else drawLanes(state.view);
    controls.set('view', state.view);
  }

  let hovered = null;
  function updateHover() {
    const targets = [...objs.map((o) => o.g), ...ctas.map((c) => c.g)];
    const hit = stage.pick(targets);
    const id = hit ? hit.id : null;
    if (id !== hovered) {
      hovered = id;
      objs.forEach((o, k) => o.g.scale.setScalar(k === id ? 1.25 : 1));
      ctas.forEach((c) => c.g.scale.setScalar(c.g.userData.pickId === id ? 1.04 : 1));
    }
    if (id == null) {
      hoverEl.classList.remove('show');
      return;
    }
    if (typeof id === 'string') {
      const c = ctas.find((x) => x.g.userData.pickId === id);
      const ch = chapterById(c.to);
      hoverEl.innerHTML = `<div class="h-title">${ch.num} ${ch.title}</div><div class="h-note">点击进入 →</div>`;
      const v = new THREE.Vector3(c.g.position.x, c.g.position.y, 0).project(stage.camera);
      const rect = stage.renderer.domElement.getBoundingClientRect();
      const px = (v.x * 0.5 + 0.5) * rect.width;
      const py = (-v.y * 0.5 + 0.5) * rect.height;
      hoverEl.style.left = `${Math.min(rect.width - 220, Math.max(10, px - 104))}px`;
      hoverEl.style.top = `${Math.max(10, py - 96)}px`;
      hoverEl.classList.add('show');
      return;
    }
    const o = objs[id];
    const ch = chapterById(o.id);
    const year = HISTORY.find((h) => h.id === o.id)?.year;
    hoverEl.innerHTML = `
      <div class="h-title">${ch.num} ${ch.title}</div>
      <div class="h-note">${year ? year + ' · ' : ''}${ch.kicker}<br/>点击进入 →</div>`;
    const v = new THREE.Vector3(o.x, o.g.position.y, 0).project(stage.camera);
    const rect = stage.renderer.domElement.getBoundingClientRect();
    const px = (v.x * 0.5 + 0.5) * rect.width;
    const py = (-v.y * 0.5 + 0.5) * rect.height;
    hoverEl.style.left = `${Math.min(rect.width - 220, Math.max(10, px - 104))}px`;
    hoverEl.style.top = `${Math.max(10, py - 100)}px`;
    hoverEl.classList.add('show');
  }

  const canvas = stage.renderer.domElement;
  const onClick = () => {
    const hit = stage.pick([...objs.map((o) => o.g), ...ctas.map((c) => c.g)]);
    if (!hit) return;
    if (typeof hit.id === 'string' && hit.id.startsWith('go:')) onNavigate(hit.id.slice(3));
    else onNavigate(objs[hit.id].id);
  };
  canvas.addEventListener('click', onClick);

  controls.seg('view', {
    label: '视图',
    options: [
      { v: 'history', label: '历史主线' },
      { v: 'agent', label: 'Agent' },
      { v: 'infra', label: '基建' },
      { v: 'classic', label: '经典 ML' },
    ],
    value: state.view,
    onChange: (v) => {
      state.view = v;
      const cfg = VIEWS[v];
      stage.setCamera(new THREE.Vector3(0.2, 1.1, cfg.z), new THREE.Vector3(0.2, cfg.ty, 0));
      draw();
      const url = `#${chapter?.id || 'map'}${v === 'history' ? '' : '/' + v}`;
      if (location.hash !== url) history.replaceState(null, '', url);
      onView?.(v === 'history' ? null : v);
    },
  });

  renderLegend(legend, [
    { color: '#2b2723', dot: true, label: 'A · 骨架 / E · 经典' },
    { color: '#bf4327', dot: true, label: 'B · 大模型' },
    { color: '#2f5b8f', dot: true, label: 'C · Agent 工程' },
    { color: '#3d7a52', dot: true, label: 'D · 基建与部署' },
  ]);

  draw();

  const off = stage.onFrame((dt, t) => {
    objs.forEach((o, i) => {
      o.g.position.y = (o.baseY ?? 0) + Math.sin(t * 1.1 + i * 0.4) * 0.02;
    });
    updateHover();
  });

  return () => {
    off();
    canvas.removeEventListener('click', onClick);
  };
}

export const meta = { id: 'yearmap', label: '年表星图' };
