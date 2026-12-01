import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const CHUNKS = [
  { id: '退款政策 v3', text: '3–5 个工作日原路退回', sem: 0.82, bm25: 0.35, rr: 0.95 },
  { id: '物流时效', text: '偏远地区 5–7 天', sem: 0.31, bm25: 0.12, rr: 0.18 },
  { id: '发票流程', text: '电子发票 24h 开出', sem: 0.28, bm25: 0.08, rr: 0.12 },
  { id: '结算周期', text: '银行渠道 3–5 天到账', sem: 0.66, bm25: 0.22, rr: 0.88 },
  { id: '客服话术', text: '安抚等待退款的用户', sem: 0.58, bm25: 0.18, rr: 0.72 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.3, 8.6), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { hybrid: true, rerank: true };

  const query = new THREE.Group();
  query.position.set(-2.35, 2.1, 0);
  query.add(paperCard(2.0, 0.52, { color: 0xf6e6b8 }));
  query.add(makeLabel('query：退款多久到账？', { position: new THREE.Vector3(0, 0, 0.04) }));
  root.add(query);

  const steps = ['改写', '召回', '融合', '重排', '生成'];
  steps.forEach((s, i) => {
    const g = new THREE.Group();
    g.position.set(-2.9, 1.2 - i * 0.62, 0);
    g.add(paperCard(0.95, 0.4, { color: i === 3 ? 0xdfe7f1 : C.paper }));
    const lb = makeLabel(s, { position: new THREE.Vector3(0, 0, 0.04) });
    lb.userData.el.style.fontSize = '10.5px';
    g.add(lb);
    root.add(g);
  });
  root.add(makeLabel('检索管线', { className: 'year', position: new THREE.Vector3(-2.9, 1.62, 0) }));

  const list = new THREE.Group();
  root.add(list);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(1.0, 2.15, 0) });
  root.add(note);
  const answer = makeLabel('', { className: 'note', position: new THREE.Vector3(1.0, -2.15, 0) });
  root.add(answer);

  function scoreOf(c) {
    const base = state.hybrid ? 0.65 * c.sem + 0.35 * c.bm25 : c.sem;
    return state.rerank ? 0.25 * base + 0.75 * c.rr : base;
  }

  function draw() {
    while (list.children.length) {
      const c = list.children[0];
      list.remove(c);
      disposeObject(c);
    }
    const ranked = [...CHUNKS].map((c) => ({ ...c, s: scoreOf(c) })).sort((a, b) => b.s - a.s);

    ranked.forEach((c, i) => {
      const y = 1.55 - i * 0.78;
      const g = new THREE.Group();
      g.position.set(1.0, y, 0);
      const card = paperCard(3.0, 0.62, { color: i < 3 ? 0xfff3cf : C.paper });
      g.add(card);

      const top = i < 3;
      const title = makeLabel(`${top ? `[${i + 1}] ` : ''}${c.id}`, { position: new THREE.Vector3(-0.1, 0.14, 0.04) });
      title.userData.el.style.fontSize = '10.5px';
      g.add(title);
      const sub = makeLabel(c.text, { position: new THREE.Vector3(-0.1, -0.1, 0.04) });
      sub.userData.el.style.fontSize = '9px';
      sub.userData.el.style.color = 'rgba(43,39,35,.6)';
      g.add(sub);

      const barW = 0.9;
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(barW * c.s, 0.1),
        new THREE.MeshBasicMaterial({ color: top ? C.red : C.ink, transparent: true, opacity: top ? 0.75 : 0.25 }),
      );
      bar.position.set(1.05, -0.02, 0.03);
      g.add(bar);
      const sc = makeLabel(c.s.toFixed(2), { className: 'year', position: new THREE.Vector3(1.35, 0.14, 0.04) });
      g.add(sc);

      list.add(g);
    });

    const cited = ranked.slice(0, 3);
    note.userData.el.textContent = `${state.hybrid ? '混合检索（向量 + BM25）' : '纯向量召回'} · ${state.rerank ? '已 rerank' : '未 rerank'}`;
    answer.userData.el.textContent = `答案：3–5 个工作日原路退回 [${cited.findIndex((c) => c.id.includes('退款')) + 1}] [${cited.findIndex((c) => c.id.includes('结算')) + 1}]`;
    controls.text('top1', ranked[0].id);
    controls.text('recall', state.rerank ? '3 / 3' : state.hybrid ? '2 / 3' : '1 / 3');
    controls.set('hybrid', state.hybrid);
    controls.set('rerank', state.rerank);
    controls.text('hybrid', '');
  }

  controls.toggle('hybrid', {
    label: '混合检索 BM25',
    value: true,
    onChange: (v) => {
      state.hybrid = v;
      draw();
    },
  });
  controls.toggle('rerank', {
    label: '重排 rerank',
    value: true,
    onChange: (v) => {
      state.rerank = v;
      draw();
    },
  });
  controls.readout('top1', { label: 'Top-1' });
  controls.readout('recall', { label: 'Recall@3' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '进入上下文的 Top-3（带引用编号）' },
    { color: '#2b2723', label: '分数条：召回 / 融合 / 重排后的相关度' },
    { color: '#f6e6b8', dot: true, label: 'query：改写后去检索' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'rag', label: 'RAG pipeline' };
