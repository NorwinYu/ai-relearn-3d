import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';

const MODES = {
  text: { label: '文本 chunk', recall: [0.92, 0.45, 0.3], store: '2 KB', latency: '40 ms' },
  page: { label: '页面图', recall: [0.85, 0.78, 0.72], store: '150 KB', latency: '120 ms' },
  hybrid: { label: '混合', recall: [0.94, 0.88, 0.83], store: '152 KB', latency: '160 ms' },
};
const QUERIES = [
  { key: 'text', label: '文字题', q: '退款政策第 3 条怎么说？' },
  { key: 'table', label: '表格题', q: 'Q3 华东区营收环比多少？' },
  { key: 'chart', label: '图表题', q: '哪两个季度增速最快？' },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.85, 8.7), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { mode: 'text', query: 'table' };

  const head = makeLabel('一页财报：文本、表格、图表在同一张纸上', {
    className: 'note', position: new THREE.Vector3(-2.25, 2.55, 0),
  });
  root.add(head);

  /* ---------------- 左：页面 ---------------- */
  const page = new THREE.Group();
  page.position.set(-2.35, 0.55, 0);
  page.add(paperCard(2.6, 3.25, { color: 0xfdfaf0, radius: 0.04 }));
  root.add(page);

  const block = (w, h, color, x, y, ink = false) => {
    const c = paperCard(w, h, { color, ink, radius: 0.01 });
    c.position.set(x, y, 0.02);
    return c;
  };

  const elems = {};

  // 文字块：标题 + 副标题 + 4 行正文
  const text = new THREE.Group();
  text.add(block(1.9, 0.1, 0x2b2723, 0, 1.55));
  text.add(block(1.1, 0.05, 0xa89c85, 0, 1.38));
  for (let i = 0; i < 4; i += 1) text.add(block(1.9, 0.05, 0xcfc4ad, 0, 1.18 - i * 0.17));
  const tl = makeLabel('文字', { className: 'year', position: new THREE.Vector3(-1.05, 1.02, 0.05) });
  tl.userData.el.style.fontSize = '7.5px';
  text.add(tl);
  page.add(text);
  elems.text = text;

  // 表格：底色 + 3×3 网格
  const table = new THREE.Group();
  table.position.set(-0.42, -0.5, 0);
  table.add(block(1.15, 0.75, 0xf6ecc9, 0, 0));
  for (let i = 0; i <= 3; i += 1) table.add(block(1.15, 0.012, 0x2b2723, 0, -0.375 + i * 0.25));
  for (let i = 0; i <= 3; i += 1) table.add(block(0.012, 0.75, 0x2b2723, -0.575 + i * 0.383, 0));
  const tbl = makeLabel('表格', { className: 'year', position: new THREE.Vector3(0, -0.52, 0.05) });
  tbl.userData.el.style.fontSize = '7.5px';
  table.add(tbl);
  page.add(table);
  elems.table = table;

  // 图表：4 根柱子 + 基线
  const chart = new THREE.Group();
  chart.position.set(0.68, -0.5, 0);
  [0.3, 0.5, 0.38, 0.62].forEach((h, i) => {
    chart.add(block(0.15, h, 0x2f5b8f, -0.35 + i * 0.24, -0.36 + h / 2));
  });
  chart.add(block(1.0, 0.012, 0x2b2723, 0, -0.37));
  const chl = makeLabel('图表', { className: 'year', position: new THREE.Vector3(0, -0.55, 0.05) });
  chl.userData.el.style.fontSize = '7.5px';
  chart.add(chl);
  page.add(chart);
  elems.chart = chart;

  const pageNo = makeLabel('第 3 页 · 1 页 ≈ 1024 patch', { className: 'year', position: new THREE.Vector3(-2.35, -1.18, 0.03) });
  pageNo.userData.el.style.fontSize = '7.5px';
  root.add(pageNo);

  /* ---------------- 右：recall 面板 ---------------- */
  const recallTitle = makeLabel('recall@5（按题型拆）', { className: 'year', position: new THREE.Vector3(0.75, 2.1, 0.02) });
  recallTitle.userData.el.style.fontSize = '9px';
  root.add(recallTitle);

  QUERIES.forEach((q, i) => {
    const lab = makeLabel(q.label, { position: new THREE.Vector3(0.05, 1.55 - i * 0.62, 0.02) });
    lab.center.set(0, 0.5);
    lab.userData.el.style.fontSize = '10px';
    root.add(lab);
  });

  const bars = new THREE.Group();
  root.add(bars);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(1.2, -0.55, 0.02) });
  root.add(note);
  const cost = makeLabel('', { className: 'year', position: new THREE.Vector3(0.8, -1.05, 0.02) });
  cost.userData.el.style.fontSize = '9px';
  root.add(cost);

  const qLabel = makeLabel('', { position: new THREE.Vector3(0.9, 2.65, 0.02) });
  qLabel.userData.el.style.fontSize = '10px';
  qLabel.userData.el.style.color = '#bf4327';
  root.add(qLabel);

  function drawBars() {
    while (bars.children.length) {
      const c = bars.children[0];
      bars.remove(c);
      disposeObject(c);
    }
    const baseX = 0.95;
    const maxW = 2.35;
    MODES[state.mode].recall.forEach((v, i) => {
      const y = 1.55 - i * 0.62;
      const track = new THREE.Mesh(new THREE.PlaneGeometry(maxW, 0.16), new THREE.MeshBasicMaterial({ color: 0xece2cc }));
      track.position.set(baseX + maxW / 2, y, 0.01);
      bars.add(track);
      const w = Math.max(0.03, v * maxW);
      const selected = QUERIES[i].key === state.query;
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 0.16),
        new THREE.MeshBasicMaterial({ color: selected ? C.red : C.blue }),
      );
      fill.position.set(baseX + w / 2, y, 0.02);
      bars.add(fill);
      const val = makeLabel(`${Math.round(v * 100)}%`, { className: 'year', position: new THREE.Vector3(baseX + maxW + 0.22, y, 0.03) });
      val.userData.el.style.fontSize = '9px';
      bars.add(val);
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.26), new THREE.MeshBasicMaterial({ color: 0x8a7f6c }));
      tick.position.set(baseX + maxW * 0.5, y, 0.015);
      bars.add(tick);
    });
    const m = MODES[state.mode];
    cost.userData.el.textContent = `存储 ${m.store}/页 · 检索 ${m.latency} · 生成：VLM 读整页`;
    note.userData.el.textContent = state.query === 'text'
      ? '文字题：三种模式都行，文本 chunk 最便宜'
      : state.query === 'table'
        ? '表格题：文本抽取压平行列，页面/晚交互才稳'
        : '图表题：趋势在图形里，文本 chunk 基本抓不到';
    controls.text('store', m.store);
    controls.text('lat', m.latency);
  }

  const selBox = new THREE.Group();
  page.add(selBox);

  function drawBox() {
    while (selBox.children.length) {
      const c = selBox.children[0];
      selBox.remove(c);
      disposeObject(c);
    }
    page.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(elems[state.query]);
    box.applyMatrix4(new THREE.Matrix4().copy(page.matrixWorld).invert());
    const pad = 0.05;
    const x0 = box.min.x - pad;
    const x1 = box.max.x + pad;
    const y0 = box.min.y - pad;
    const y1 = box.max.y + pad;
    selBox.add(sketchCurve(
      [new THREE.Vector3(x0, y0, 0.06), new THREE.Vector3(x1, y0, 0.06), new THREE.Vector3(x1, y1, 0.06),
        new THREE.Vector3(x0, y1, 0.06), new THREE.Vector3(x0, y0, 0.06)],
      { color: C.red, radius: 0.008, dashed: true, opacity: 0.75, segments: 60 },
    ));
  }

  controls.seg('mode', {
    label: '索引',
    options: [
      { v: 'text', label: '文本 chunk' },
      { v: 'page', label: '页面图' },
      { v: 'hybrid', label: '混合' },
    ],
    value: state.mode,
    onChange: (v) => { state.mode = v; drawBars(); },
  });
  controls.seg('query', {
    label: '题型',
    options: QUERIES.map((q) => ({ v: q.key, label: q.label })),
    value: state.query,
    onChange: (v) => {
      state.query = v;
      qLabel.userData.el.textContent = `Q：${QUERIES.find((q) => q.key === v).q}`;
      drawBars();
      drawBox();
    },
  });
  controls.readout('store', { label: '存储/页' });
  controls.readout('lat', { label: '检索' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#dfe7f2"></span>recall@5</span>
    <span class="lg"><span class="sw" style="background:#bf4327"></span>红框 = 这道题需要的版面</span>
    <span class="lg" style="color:var(--ink-faint)">竖向刻度 = 50% 参考线</span>`;

  qLabel.userData.el.textContent = `Q：${QUERIES.find((q) => q.key === state.query).q}`;
  drawBars();
  drawBox();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'mmrag', label: 'Multimodal RAG' };
