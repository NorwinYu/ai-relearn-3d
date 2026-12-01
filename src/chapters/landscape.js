import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const OPEN = [
  { n: 'DeepSeek-V4-Pro', s: '1.6T / 49B · 1M', p: 1600, c: 1_000_000, price: 0.55 },
  { n: 'DeepSeek-V4.1-Flash', s: '748B MoE · 1M', p: 748, c: 1_000_000, price: 0.14 },
  { n: 'Kimi K3.1', s: '2.8T / 50B · 1M', p: 2800, c: 1_000_000, price: 0.9 },
  { n: 'Qwen3.8-Max', s: '2.4T · 1M', p: 2400, c: 1_000_000, price: 0.6 },
  { n: 'Qwen3.8-27B', s: '27B dense · 256K', p: 27, c: 256_000, price: 0.07 },
  { n: 'GLM-5.3-Flash', s: '321B · 128K', p: 321, c: 128_000, price: 0.1 },
  { n: 'Step 5', s: '600B / 27B · 1M', p: 600, c: 1_000_000, price: 0.35 },
];
const CLOSED = [
  { n: 'GPT-5.6 Sol', s: '未公开 · 1M', p: 0, c: 1_000_000, price: 2.5 },
  { n: 'Claude Fable 5.1', s: '未公开 · 1M', p: 0, c: 1_000_000, price: 3 },
  { n: 'Gemini 3.5 Flash', s: '未公开 · 1M', p: 0, c: 1_000_000, price: 0.3 },
  { n: 'Grok 4.7', s: '未公开 · 2M', p: 0, c: 2_000_000, price: 2 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.8), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { view: 'list', filter: 'all', sort: 'default' };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.15, 0) });
  root.add(note);
  const cap = makeLabel('2026-11 公开信息；价格为输入 $/M token 的近似值，以官方为准', {
    className: 'year', position: new THREE.Vector3(0, 2.95, 0),
  });
  root.add(cap);

  const shown = () => {
    if (state.filter === 'open') return OPEN;
    if (state.filter === 'closed') return CLOSED;
    return [...OPEN, ...CLOSED];
  };

  function column(x, items, title, open, active) {
    group.add(makeLabel(title, { className: 'note', position: new THREE.Vector3(x, 2.55, 0) }));
    items.forEach((m, i) => {
      const y = 2.05 - i * 0.62;
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      g.add(paperCard(2.85, 0.52, { color: active ? (open ? 0xe4efdf : 0xf6e0da) : 0xefe9da }));
      const name = makeLabel(m.n, { position: new THREE.Vector3(-1.08, 0, 0.04) });
      name.center.set(0, 0.5);
      name.userData.el.style.fontSize = '10.5px';
      g.add(name);
      const spec = makeLabel(m.s, { className: 'year', position: new THREE.Vector3(1.08, 0, 0.04) });
      spec.center.set(1, 0.5);
      spec.userData.el.style.fontSize = '8.5px';
      g.add(spec);
      group.add(g);
    });
  }

  function drawList() {
    const showOpen = state.filter !== 'closed';
    const showClosed = state.filter !== 'open';
    const order = (arr) => {
      const a = [...arr];
      if (state.sort === 'params') a.sort((x, y) => y.p - x.p);
      if (state.sort === 'ctx') a.sort((x, y) => y.c - x.c);
      return a;
    };
    if (showOpen) column(-1.55, order(OPEN), `开放权重（${OPEN.length}）`, true, state.filter !== 'closed');
    if (showClosed) column(1.55, order(CLOSED), `闭源 API（${CLOSED.length}）`, false, state.filter !== 'open');
    note.userData.el.textContent = state.filter === 'all'
      ? '左边可下载/微调/私有化，右边只能走 API；参数是近似值，上下文以官方为准'
      : state.filter === 'open'
        ? '开放权重：能本地跑、能微调，许可证逐条读（Apache / 社区 / 修改版 MIT）'
        : '闭源：能力上限高、按 token 计费，不能本地部署';
  }

  function drawScatter() {
    const X0 = -3.2, X1 = 3.3, Y0 = -1.65, Y1 = 2.25;
    const log = Math.log10;
    const lx = (c) => X0 + ((log(c) - 5) / (log(2e6) - 5)) * (X1 - X0);
    const ly = (p) => Y0 + ((log(p) - log(0.05)) / (log(5) - log(0.05))) * (Y1 - Y0);

    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X1, Y0, 0)], { color: C.ink, radius: 0.007, opacity: 0.5 }));
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X0, Y1, 0)], { color: C.ink, radius: 0.007, opacity: 0.5 }));

    const xTicks = [[128000, '128k'], [256000, '256k'], [512000, '512k'], [1_000_000, '1M'], [2_000_000, '2M']];
    xTicks.forEach(([c, label]) => {
      group.add(sketchCurve([new THREE.Vector3(lx(c), Y0, 0), new THREE.Vector3(lx(c), Y1, 0)], { color: C.faint, radius: 0.004, dashed: true, opacity: 0.25 }));
      const t = makeLabel(label, { className: 'year', position: new THREE.Vector3(lx(c), Y0 - 0.22, 0.02) });
      t.userData.el.style.fontSize = '8px';
      group.add(t);
    });
    const yTicks = [[0.1, '$0.1'], [0.5, '$0.5'], [1, '$1'], [5, '$5']];
    yTicks.forEach(([p, label]) => {
      group.add(sketchCurve([new THREE.Vector3(X0, ly(p), 0), new THREE.Vector3(X1, ly(p), 0)], { color: C.faint, radius: 0.004, dashed: true, opacity: 0.25 }));
    });
    group.add(makeLabel('上下文 →', { className: 'year', position: new THREE.Vector3(X1 - 0.5, Y0 - 0.22, 0.02) }));
    const yl = makeLabel('价格 $/M（0.05–5，对数）', { className: 'year', position: new THREE.Vector3(X0 + 0.55, Y1 + 0.1, 0.02) });
    yl.userData.el.style.fontSize = '8px';
    group.add(yl);

    const eight = makeLabel('贵且长', { className: 'year', position: new THREE.Vector3(X1 - 0.55, Y1 + 0.18, 0.02) });
    eight.userData.el.style.fontSize = '8px';
    eight.userData.el.style.color = '#bf4327';
    group.add(eight);
    group.add(makeLabel('便宜且短', { className: 'year', position: new THREE.Vector3(X0 + 0.65, Y0 - 0.5, 0.02) }));

    shown().forEach((m, i) => {
      const open = OPEN.includes(m);
      const dot = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 18),
        new THREE.MeshBasicMaterial({ color: open ? C.green : C.red }),
      );
      dot.position.set(lx(m.c), ly(m.price), 0.03);
      group.add(dot);
      const px = lx(m.c);
      const side = px < X0 + 0.55 ? 1 : px > X1 - 0.55 ? -1 : i % 2 === 0 ? 1 : -1;
      const lb = makeLabel(`${m.n} · $${m.price}`, { position: new THREE.Vector3(px + side * 0.12, ly(m.price), 0.04) });
      lb.center.set(side > 0 ? 0 : 1, 0.5);
      lb.userData.el.style.fontSize = '7.8px';
      lb.userData.el.style.color = open ? '#3d7a52' : '#bf4327';
      group.add(lb);
    });
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    if (state.view === 'scatter') drawScatter();
    else drawList();
    controls.text('shown', String(shown().length));
  }

  function buildControls() {
    controls.clear();
    controls.seg('view', {
      label: '视图',
      options: [{ v: 'list', label: '清单' }, { v: 'scatter', label: '分布' }],
      value: state.view,
      onChange: (v) => { state.view = v; buildControls(); updateLegend(); draw(); },
    });
    controls.seg('filter', {
      label: '筛选',
      options: [
        { v: 'all', label: '全部' },
        { v: 'open', label: '开放权重' },
        { v: 'closed', label: '闭源' },
      ],
      value: state.filter,
      onChange: (v) => { state.filter = v; draw(); },
    });
    if (state.view === 'list') {
      controls.seg('sort', {
        label: '排序',
        options: [
          { v: 'default', label: '默认' },
          { v: 'params', label: '参数' },
          { v: 'ctx', label: '上下文' },
        ],
        value: state.sort,
        onChange: (v) => { state.sort = v; draw(); },
      });
    }
    controls.readout('shown', { label: '显示' });
  }

  function updateLegend() {
    if (state.view === 'scatter') {
      renderLegend(legend, [
        { color: '#e4efdf', dot: true, label: '开放权重' },
        { color: '#f6e0da', dot: true, label: '闭源 API' },
        { color: '#8a7f6c', label: 'x 上下文（对数） · y 输入价格 $/M（对数）' },
      ]);
    } else {
      renderLegend(legend, [
        { color: '#e4efdf', dot: true, label: '开放权重' },
        { color: '#f6e0da', dot: true, label: '闭源 API' },
        { color: '#8a7f6c', label: '切「分布」看价格 × 上下文' },
      ]);
    }
  }

  buildControls();
  updateLegend();
  draw();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'landscape', label: 'Model landscape' };
