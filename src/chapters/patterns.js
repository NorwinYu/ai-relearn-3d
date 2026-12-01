import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { createBoard } from '../core/board.js';
import { renderLegend } from '../core/ui.js';

/* 六种常见的 agent / workflow 结构，用同一套图元画出来 */
function chaining(b) {
  b.box('in', { x: -2.8, y: 0.8, w: 0.8, h: 0.55, title: '输入', kind: 'data' });
  b.box('s1', { x: -1.55, y: 0.8, w: 1.15, h: 0.55, title: '调用 1', sub: '抽取', kind: 'op' });
  b.box('g1', { x: -0.35, y: 0.8, w: 0.6, h: 0.55, title: '校验', kind: 'norm' });
  b.box('s2', { x: 0.85, y: 0.8, w: 1.15, h: 0.55, title: '调用 2', sub: '改写', kind: 'op' });
  b.box('g2', { x: 1.95, y: 0.8, w: 0.6, h: 0.55, title: '校验', kind: 'norm' });
  b.box('out', { x: 2.95, y: 0.8, w: 0.7, h: 0.55, title: '输出', kind: 'out' });
  ['in', 's1', 'g1', 's2', 'g2', 'out'].reduce((p, c) => { b.link(p, c); return c; });
  b.note(-1.0, 1.55, '每一步的输出是下一步的输入；每个 gate 都能提前止损', { size: 10.5 });
  b.note(-1.0, -0.2, '适合：步骤固定、每步可验证的任务（报告流水线、ETL）', { size: 10.5 });
}

function routing(b) {
  b.box('in', { x: -2.8, y: 0.8, w: 0.85, h: 0.55, title: '输入', kind: 'data' });
  b.box('cls', { x: -1.45, y: 0.8, w: 1.0, h: 0.55, title: '分类器', sub: '小模型', kind: 'attn' });
  const ys = [1.65, 0.8, -0.05];
  ['退款', '技术', '闲聊'].forEach((t, i) => {
    b.box(`b${i}`, { x: 0.35, y: ys[i], w: 1.3, h: 0.5, title: t, sub: i === 0 ? '走 RAG' : i === 1 ? '走工具' : '直接答', kind: 'op' });
    b.link('cls', `b${i}`, { fromSide: 'r', toSide: 'l' });
  });
  b.link('in', 'cls');
  b.note(-0.2, -1.0, '分类错了，后面全错：路由器的评测要看混淆矩阵，不只看准确率', { size: 10.5 });
  b.note(-1.2, 2.2, 'Routing：先判断「这是什么任务」，再决定走哪条链', { size: 10.5 });
}

function parallel(b) {
  b.box('in', { x: -2.8, y: 0.8, w: 0.85, h: 0.55, title: '输入', kind: 'data' });
  const ys = [1.65, 0.8, -0.05];
  ['检索 A', '检索 B', '调用 C'].forEach((t, i) => {
    b.box(`p${i}`, { x: -0.6, y: ys[i], w: 1.3, h: 0.5, title: t, kind: 'op' });
    b.link('in', `p${i}`, { fromSide: 'r', toSide: 'l' });
  });
  b.box('agg', { x: 1.15, y: 0.8, w: 1.05, h: 0.55, title: '聚合', sub: '去重 / 投票', kind: 'norm' });
  ['p0', 'p1', 'p2'].forEach((p) => b.link(p, 'agg', { fromSide: 'r', toSide: 'l' }));
  b.box('out', { x: 2.6, y: 0.8, w: 0.75, h: 0.55, title: '输出', kind: 'out' });
  b.link('agg', 'out');
  b.note(-0.8, -1.0, '并行省的是延迟，不是 token；聚合逻辑（投票/去重）决定质量', { size: 10.5 });
  b.note(-1.3, 2.2, 'Parallelization：同一输入拆成互不依赖的几路', { size: 10.5 });
}

function orchestrator(b) {
  b.box('in', { x: -2.8, y: 0.8, w: 0.8, h: 0.55, title: '任务', kind: 'data' });
  b.box('orc', { x: -1.5, y: 0.8, w: 1.0, h: 0.55, title: '编排者', sub: '拆任务', kind: 'attn' });
  const ys = [1.65, 0.8, -0.05];
  ['worker 1', 'worker 2', 'worker 3'].forEach((t, i) => {
    b.box(`w${i}`, { x: 0.2, y: ys[i], w: 1.1, h: 0.5, title: t, kind: 'op' });
    b.link('orc', `w${i}`, { fromSide: 'r', toSide: 'l' });
  });
  b.box('syn', { x: 1.75, y: 0.8, w: 0.95, h: 0.55, title: '汇总', kind: 'norm' });
  ['w0', 'w1', 'w2'].forEach((w) => b.link(w, 'syn', { fromSide: 'r', toSide: 'l' }));
  b.link('in', 'orc');
  b.note(-1.1, -1.0, 'worker 之间不共享上下文：token 更省，但交接信息要写清楚', { size: 10.5 });
  b.note(-1.2, 2.2, 'Orchestrator-Workers：动态拆解，worker 可并行', { size: 10.5 });
}

function evaluator(b) {
  b.box('in', { x: -2.8, y: 0.8, w: 0.8, h: 0.55, title: '任务', kind: 'data' });
  b.box('gen', { x: -1.45, y: 0.8, w: 1.1, h: 0.55, title: '生成器', kind: 'op' });
  b.box('eval', { x: 0.15, y: 0.8, w: 1.1, h: 0.55, title: '评估器', sub: '打分 / 找错', kind: 'norm' });
  b.box('out', { x: 1.75, y: 0.8, w: 0.9, h: 0.55, title: '通过 → 输出', kind: 'out' });
  b.link('in', 'gen');
  b.link('gen', 'eval');
  b.link('eval', 'out', { label: '≥ 阈值' });
  b.skip('eval', 'gen', { side: 'b', label: '不通过：带着反馈重写' });
  b.note(-0.9, 1.85, '循环次数要有上限，否则会反复改同一处', { size: 10.5 });
  b.note(-0.9, -1.55, '适合：写作、代码修复这类「有明确好坏标准」的任务', { size: 10.5 });
}

function react(b) {
  b.box('t', { x: 0, y: 1.75, w: 1.4, h: 0.55, title: 'Thought', sub: '决定下一步', kind: 'attn' });
  b.box('a', { x: 2.0, y: 0.65, w: 1.3, h: 0.55, title: 'Action', sub: '调用工具', kind: 'op' });
  b.box('o', { x: 0, y: -0.5, w: 1.4, h: 0.55, title: 'Observation', sub: '外部事实', kind: 'norm' });
  b.box('ans', { x: -2.2, y: 0.65, w: 1.0, h: 0.55, title: 'Answer', kind: 'out' });
  b.link('t', 'a', { fromSide: 'r', toSide: 't', label: '' });
  b.link('a', 'o', { fromSide: 'b', toSide: 'r' });
  b.link('o', 't', { fromSide: 'l', toSide: 'b' });
  b.link('t', 'ans', { fromSide: 'l', toSide: 'r', label: '想清楚了' });
  b.note(-1.5, 1.75, '没有固定流程图：下一步由模型自己决定', { size: 10.5 });
  b.note(1.2, -1.2, '代价：步数不可预测，需要显式的终止条件与预算', { size: 10.5 });
}

const PATTERNS = {
  chaining: { label: 'Chaining', draw: chaining, note: '固定流水线：每步可验证，最可控', chapter: 'agent' },
  routing: { label: 'Routing', draw: routing, note: '先分类再分流，省成本也省上下文', chapter: 'tools' },
  parallel: { label: 'Parallel', draw: parallel, note: '互不依赖的分支并行，聚合结果', chapter: 'tracing' },
  orchestrator: { label: 'Orchestrator', draw: orchestrator, note: '动态拆解给多个 worker', chapter: 'multiagent' },
  evaluator: { label: 'Evaluator', draw: evaluator, note: '生成—评估循环，直到达标', chapter: 'planning' },
  react: { label: 'ReAct', draw: react, note: '由模型自己决定下一步（最灵活也最不可控）', chapter: 'agent' },
};

const META = {
  chaining: { steps: 6, tokens: 900, lat: 3.2 },
  routing: { steps: 2, tokens: 300, lat: 0.8 },
  parallel: { steps: 3, tokens: 700, lat: 1.4 },
  orchestrator: { steps: 8, tokens: 2400, lat: 6.5 },
  evaluator: { steps: 6, tokens: 1800, lat: 5.0 },
  react: { steps: 10, tokens: 3000, lat: 8.0 },
};

export function mount({ stage, controls, legend, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0.3, 1.3, 9.0), new THREE.Vector3(0, 0.3, 0));
  const board = createBoard(stage);
  let current = 'chaining';
  const state = { chapter: 'agent', step: 0, running: false, t: 0, fail: false };

  const caption = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.85, 0) });
  stage.root.add(caption);
  const stats = new THREE.Group();
  stage.root.add(stats);

  function drawStats() {
    while (stats.children.length) {
      const c = stats.children[0];
      stats.remove(c);
      disposeObject(c);
    }
    const m = META[current];
    const total = m.steps + (state.fail ? 2 : 0);
    const p = state.step / total;
    const rows = [
      { label: '步数', v: state.step, max: 12, fmt: `${state.step}/${total}` },
      { label: 'token', v: Math.round(m.tokens * p + (state.fail ? 300 * p : 0)), max: 3500, fmt: `${Math.round(m.tokens * p + (state.fail ? 300 * p : 0))}` },
      { label: '延迟', v: m.lat * p + (state.fail ? 1.2 * p : 0), max: 9, fmt: `${(m.lat * p + (state.fail ? 1.2 * p : 0)).toFixed(1)}s` },
    ];
    rows.forEach((r, i) => {
      const y = -1.35 - i * 0.42;
      const lb = makeLabel(r.label, { className: 'year', position: new THREE.Vector3(-2.95, y, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      stats.add(lb);
      const track = paperCard(4.6, 0.16, { color: 0xefe7d4 });
      track.position.set(0.1, y, 0);
      stats.add(track);
      const w = Math.max(0.02, (r.v / r.max) * 4.6);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshBasicMaterial({ color: r.v / r.max > 0.75 ? C.red : C.blue }));
      fill.position.set(-2.2 + w / 2, y, 0.03);
      stats.add(fill);
      const val = makeLabel(r.fmt, { className: 'year', position: new THREE.Vector3(2.95, y, 0.04) });
      val.userData.el.style.fontSize = '9px';
      stats.add(val);
    });
  }

  function draw(key) {
    current = key;
    board.clear();
    PATTERNS[key].draw(board);
    const p = PATTERNS[key];
    caption.userData.el.textContent = p.note;
    state.chapter = p.chapter;
    state.step = 0;
    state.running = false;
    controls.set('pattern', key);
    if (goBtn) goBtn.textContent = '去对应 3D 演示 →';
    drawStats();
  }

  controls.seg('pattern', {
    label: '结构',
    options: Object.entries(PATTERNS).map(([v, p]) => ({ v, label: p.label })),
    value: current,
    onChange: (v) => draw(v),
  });
  const goBtn = controls.button({ label: '去对应 3D 演示 →', onClick: () => onNavigate(state.chapter) });
  controls.button({ label: '▶ 执行', solid: true, onClick: () => { state.step = 0; state.running = true; state.t = 0; drawStats(); } });
  controls.toggle('fail', { label: '第 2 步失败重试', value: false, onChange: (v) => { state.fail = v; state.step = 0; drawStats(); } });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: 'LLM 决策 / 分类' },
    { color: '#2f5b8f', dot: true, label: '调用（工具 / 子任务）' },
    { color: '#8a6a1f', dot: true, label: '校验 / 聚合' },
    { color: '#2b2723', label: '越往下越像「workflow」，越往上越像「agent」' },
  ]);

  draw(current);

  const off = stage.onFrame((dt) => {
    if (!state.running) return;
    state.t += dt;
    if (state.t < 0.5) return;
    state.t = 0;
    const total = META[current].steps + (state.fail ? 2 : 0);
    state.step = Math.min(total, state.step + 1);
    if (state.step >= total) state.running = false;
    drawStats();
  });

  return () => {
    off();
    caption.userData.el.remove();
    board.dispose();
  };
}

export const meta = { id: 'patterns', label: 'Agent patterns' };
