import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ROUTES = [
  { id: 'sft', name: 'SFT', sub: '示范数据', data: '几万条高质量问答', cost: '低', risk: '只学格式，不学偏好' },
  { id: 'dpo', name: 'DPO', sub: '偏好对', data: '几万对好/坏', cost: '低', risk: '依赖偏好数据质量' },
  { id: 'ppo', name: 'PPO', sub: '奖励模型 + RL', data: 'RM + 采样', cost: '高', risk: '不稳，需调 KL' },
  { id: 'grpo', name: 'GRPO', sub: '组内相对优势', data: '同题多采样', cost: '中', risk: '需要可验证奖励' },
];

const WEIGHTS = [0.8, -0.4, 1.6, -2.2, 0.3, 3.1, -6.0, 0.9];
const FMTS = {
  fp8: { label: 'FP8 · E4M3', qmax: 448, mem: 0.5, layout: ['s', 'e', 'e', 'e', 'e', 'm', 'm', 'm'] },
  int8: { label: 'INT8', qmax: 127, mem: 0.5, layout: ['s', 'v', 'v', 'v', 'v', 'v', 'v', 'v'] },
  int4: { label: 'INT4', qmax: 7, mem: 0.28, layout: ['s', 'm', 'm', 'm'] },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { mode: 'quant', route: 'dpo', fmt: 'fp8', perChannel: false };

  // 路线视图
  const routeView = new THREE.Group();
  root.add(routeView);
  const cards = [];
  ROUTES.forEach((r, i) => {
    const g = new THREE.Group();
    g.position.set(-2.85 + i * 1.9, 1.75, 0);
    const card = paperCard(1.7, 1.2, { color: C.paper });
    g.add(card);
    const n = makeLabel(r.name, { position: new THREE.Vector3(0, 0.4, 0.04) });
    n.userData.el.style.fontSize = '14px';
    g.add(n);
    const s = makeLabel(r.sub, { className: 'year', position: new THREE.Vector3(0, 0.12, 0.04) });
    s.userData.el.style.fontSize = '9px';
    g.add(s);
    const d = makeLabel(`数据：${r.data}`, { className: 'year', position: new THREE.Vector3(0, -0.16, 0.04) });
    d.userData.el.style.fontSize = '8px';
    g.add(d);
    const c = makeLabel(`成本 ${r.cost} · ${r.risk}`, { className: 'year', position: new THREE.Vector3(0, -0.42, 0.04) });
    c.userData.el.style.fontSize = '7.5px';
    g.add(c);
    routeView.add(g);
    cards.push({ g, card });
  });
  const detail = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 0.75, 0) });
  routeView.add(detail);
  const memGroup = new THREE.Group();
  routeView.add(memGroup);

  // 量化视图
  const quantView = new THREE.Group();
  root.add(quantView);
  const qNote = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.9, 0) });
  quantView.add(qNote);

  function scalesFor() {
    const abs = WEIGHTS.map(Math.abs);
    if (!state.perChannel) {
      const s = Math.max(...abs) / FMTS[state.fmt].qmax;
      return { s: [s, s], one: s };
    }
    const a = Math.max(...abs.slice(0, 4)) / FMTS[state.fmt].qmax;
    const b = Math.max(...abs.slice(4)) / FMTS[state.fmt].qmax;
    return { s: [a, b], one: null };
  }

  function drawQuant() {
    while (quantView.children.length) {
      const c = quantView.children[0];
      quantView.remove(c);
      if (c !== qNote) disposeObject(c);
    }
    quantView.add(qNote);

    const fmt = FMTS[state.fmt];
    const { s: scales, one } = scalesFor();
    const qmax = fmt.qmax;

    // 位布局
    const bw = 0.3;
    const n = fmt.layout.length;
    fmt.layout.forEach((k, i) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(bw * 0.9, 0.3),
        new THREE.MeshBasicMaterial({ color: k === 's' ? 0xf3d3c9 : k === 'e' ? 0xdfe7f1 : k === 'v' ? 0xe6e1d4 : 0xe9f0e4 }),
      );
      m.position.set(-(n * bw) / 2 + bw / 2 + i * bw, 2.02, 0.02);
      quantView.add(m);
    });
    quantView.add(makeLabel(`${fmt.label}：${fmt.layout.length} 位：1 符号 + ${fmt.layout.filter((x) => x === 'e').length} 指数 + ${fmt.layout.filter((x) => x === 'm').length} 尾数`, {
      className: 'year', position: new THREE.Vector3(0, 2.42, 0),
    }));

    // 权重列（先算一遍最大误差用于归一化）
    const qmaxNow = qmax;
    const errs = WEIGHTS.map((w, i) => {
      const s = scales[i < 4 ? 0 : 1];
      const code = Math.max(-qmaxNow, Math.min(qmaxNow, Math.round(w / s)));
      return code * s - w;
    });
    const errMaxRef = Math.max(...errs.map(Math.abs));
    let errSum = 0, errMax = 0;
    WEIGHTS.forEach((w, i) => {
      const x = -2.15 + i * 0.73;
      const s = scales[i < 4 ? 0 : 1];
      const code = Math.max(-qmax, Math.min(qmax, Math.round(w / s)));
      const deq = code * s;
      const err = deq - w;
      errSum += Math.abs(err);
      errMax = Math.max(errMax, Math.abs(err));

      const card = paperCard(0.7, 0.5, { color: C.paper });
      card.position.set(x, 1.35, 0);
      quantView.add(card);
      const lb = makeLabel(w.toFixed(1), { position: new THREE.Vector3(x, 1.35, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      quantView.add(lb);

      const codeLb = makeLabel(`${code}`, { className: 'year', position: new THREE.Vector3(x, 0.95, 0.04) });
      codeLb.userData.el.style.fontSize = '8px';
      quantView.add(codeLb);
      const deqLb = makeLabel(`${deq.toFixed(2)}`, { className: 'year', position: new THREE.Vector3(x, 0.72, 0.04) });
      deqLb.userData.el.style.fontSize = '8px';
      quantView.add(deqLb);
      const eLb = makeLabel(`${err >= 0 ? '+' : ''}${err.toFixed(3)}`, { position: new THREE.Vector3(x, 0.45, 0.04) });
      eLb.userData.el.style.fontSize = '8px';
      eLb.userData.el.style.color = Math.abs(err) > 0.25 ? '#bf4327' : '#3d7a52';
      quantView.add(eLb);

      const h = Math.max(0.02, (Math.abs(err) / Math.max(0.0001, errMaxRef)) * 0.5);
      if (h > 0.01) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.14, h), new THREE.MeshBasicMaterial({ color: Math.abs(err) > 0.25 ? C.red : C.green }));
        bar.position.set(x, -0.2 + h / 2, 0.03);
        quantView.add(bar);
      }
    });

    quantView.add(makeLabel('w', { className: 'year', position: new THREE.Vector3(-2.8, 1.35, 0.04) }));
    quantView.add(makeLabel('code', { className: 'year', position: new THREE.Vector3(-2.85, 0.95, 0.04) }));
    quantView.add(makeLabel('反量化', { className: 'year', position: new THREE.Vector3(-2.9, 0.72, 0.04) }));
    quantView.add(makeLabel('误差', { className: 'year', position: new THREE.Vector3(-2.85, 0.45, 0.04) }));

    const scaleTxt = one ? `scale = max|w| / ${qmax} = ${one.toFixed(4)}` : `per-channel：前 4 列 scale ${scales[0].toFixed(3)}，后 4 列 ${scales[1].toFixed(3)}`;
    quantView.add(makeLabel(scaleTxt, { className: 'year', position: new THREE.Vector3(0, -0.55, 0) }));

    const avg = errSum / WEIGHTS.length;
    qNote.userData.el.textContent = `平均误差 ${avg.toFixed(3)}，最大 ${errMax.toFixed(3)}（误差条按最大值归一化）；${state.fmt === 'int4' ? 'INT4 只有 16 档，outlier 会把整体精度拉垮' : state.fmt === 'int8' ? 'INT8 是整数，要 scale + zero-point 校准' : 'FP8 有指数，动态范围大；outlier 也能表示'}${state.perChannel ? '；per-channel 让每段用自己的 scale，误差更小' : ''}`;
    controls.text('scale', one ? one.toFixed(4) : `${scales[0].toFixed(3)} / ${scales[1].toFixed(3)}`);
    controls.text('err', avg.toFixed(3));
    controls.text('maxerr', errMax.toFixed(3));
  }

  function drawRoute() {
    const r = ROUTES.find((x) => x.id === state.route);
    cards.forEach((c, i) => {
      c.g.scale.setScalar(ROUTES[i].id === state.route ? 1.06 : 1);
      c.card.children[0].material.color.set(ROUTES[i].id === state.route ? 0xfff3cf : C.paper);
    });
    detail.userData.el.textContent = `${r.name}：${r.sub} · 数据 ${r.data} · 成本 ${r.cost} · 风险：${r.risk}`;

    while (memGroup.children.length) {
      const c = memGroup.children[0];
      memGroup.remove(c);
      disposeObject(c);
    }
    const factor = FMTS[state.fmt].mem;
    const baseW = 4.2;
    const track = paperCard(baseW, 0.32, { color: 0xefe7d4 });
    track.position.set(0, -0.4, 0);
    memGroup.add(track);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(baseW * factor, 0.26), new THREE.MeshBasicMaterial({ color: state.fmt === 'int4' ? C.red : C.green }));
    fill.position.set(-baseW / 2 + (baseW * factor) / 2, -0.4, 0.03);
    memGroup.add(fill);
    memGroup.add(makeLabel(`${FMTS[state.fmt].label} · 显存 ${(factor * 100).toFixed(0)}%`, { className: 'year', position: new THREE.Vector3(0, -0.05, 0) }));
    controls.text('scale', '—');
    controls.text('err', '—');
    controls.text('maxerr', '—');
  }

  function draw() {
    routeView.visible = state.mode === 'route';
    quantView.visible = state.mode === 'quant';
    if (state.mode === 'route') drawRoute();
    else drawQuant();
    controls.set('mode', state.mode);
  }

  controls.seg('mode', {
    label: '视图',
    options: [{ v: 'route', label: '后训练路线' }, { v: 'quant', label: '量化细节' }],
    value: 'quant',
    onChange: (v) => { state.mode = v; draw(); },
  });
  controls.seg('route', {
    label: '路线',
    options: ROUTES.map((r) => ({ v: r.id, label: r.name })),
    value: 'dpo',
    onChange: (v) => { state.route = v; draw(); },
  });
  controls.seg('fmt', {
    label: '格式',
    options: [{ v: 'fp8', label: 'FP8' }, { v: 'int8', label: 'INT8' }, { v: 'int4', label: 'INT4' }],
    value: 'fp8',
    onChange: (v) => { state.fmt = v; draw(); },
  });
  controls.toggle('perChannel', { label: 'per-channel', value: false, onChange: (v) => { state.perChannel = v; draw(); } });

  controls.readout('scale', { label: 'scale' });
  controls.readout('err', { label: '平均误差' });
  controls.readout('maxerr', { label: '最大误差' });

  renderLegend(legend, [
    { color: '#f3d3c9', dot: true, label: '符号位 / 大误差' },
    { color: '#dfe7f1', dot: true, label: '指数位（FP8 的动态范围）' },
    { color: '#e9f0e4', dot: true, label: '尾数位（精度）' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'posttrain', label: 'Post-training' };
