import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 编排运行时：一个 ReAct 图的执行过程。
   节点边界 = 检查点；到达 tools 时可以中断等人；tools 之后是条件边（回到 agent 或去 END）。 */

const POS = {
  plan: new THREE.Vector3(-3.0, 1.0, 0),
  act: new THREE.Vector3(0, 1.0, 0),
  tool: new THREE.Vector3(3.0, 1.0, 0),
  end: new THREE.Vector3(0, -1.7, 0),
};
const LABEL = { plan: 'planner', act: 'agent', tool: 'tools', end: 'END' };

const LOOP_CURVE = new THREE.QuadraticBezierCurve3(
  POS.tool.clone(),
  new THREE.Vector3(1.5, 2.5, 0),
  POS.act.clone(),
);

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.0, 10.2), new THREE.Vector3(0, 0.1, 0));
  const root = stage.root;
  const state = { interrupt: false, loop: true, paused: false, done: false };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.4, 0) });
  root.add(note);

  // 节点
  for (const id of ['plan', 'act', 'tool', 'end']) {
    const p = POS[id];
    const w = id === 'end' ? 1.0 : 1.5;
    const card = paperCard(w, 0.66, { color: id === 'end' ? 0xefe7d4 : C.paper });
    card.position.set(p.x, p.y, 0.02);
    group.add(card);
    group.add(makeLabel(LABEL[id], { position: new THREE.Vector3(p.x, p.y, 0.06) }));
  }

  // 边
  function edge(a, b, color, opacity = 0.5) {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  }
  group.add(edge(POS.plan, POS.act, C.ink, 0.35));
  group.add(edge(POS.act, POS.tool, C.ink, 0.35));
  group.add(edge(POS.tool, POS.end, C.ink, 0.35));
  {
    const g = new THREE.BufferGeometry().setFromPoints(LOOP_CURVE.getPoints(36));
    group.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: C.green, transparent: true, opacity: 0.55 })));
  }
  group.add(makeLabel('条件边', { className: 'year', position: new THREE.Vector3(1.6, 2.15, 0) }));
  group.add(makeLabel('到达 END = 终止', { className: 'year', position: new THREE.Vector3(1.55, -1.15, 0) }));

  // 游标
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: C.green }));
  dot.position.copy(POS.plan);
  group.add(dot);

  let cur = 'plan';
  let nxt = 'act';
  let t = 0;
  let steps = 0;
  let ckpt = 1;
  let lastNote = '';

  function pointOf(from, to, k) {
    if (from === 'tool' && to === 'act') return LOOP_CURVE.getPoint(k);
    const a = POS[from];
    const b = POS[to];
    return new THREE.Vector3().lerpVectors(a, b, k);
  }

  function nextOf(node) {
    if (node === 'plan') return 'act';
    if (node === 'act') return 'tool';
    if (node === 'tool') return state.loop ? 'act' : 'end';
    return null;
  }

  function setNote(text) {
    if (text === lastNote) return;
    lastNote = text;
    note.userData.el.textContent = text;
  }

  const off = stage.onFrame((dt) => {
    if (!state.paused && !state.done) {
      t += Math.min(dt, 0.05) * 0.85;
      if (t >= 1) {
        t = 0;
        cur = nxt;
        ckpt += 1; // 每个节点结束落一次检查点
        if (cur === 'tool') steps += 1;
        if (state.interrupt && cur === 'tool') {
          state.paused = true;
          dot.position.copy(POS.tool);
        } else {
          const n = nextOf(cur);
          if (!n) {
            state.done = true;
            dot.position.copy(POS.end);
          } else {
            nxt = n;
          }
        }
      }
    }

    if (!state.paused && !state.done) dot.position.copy(pointOf(cur, nxt, t));

    controls.text('node', LABEL[state.done ? 'end' : cur]);
    controls.text('steps', String(steps));
    controls.text('ckpt', String(ckpt));

    setNote(
      state.paused
        ? `已中断（interrupt）：状态落盘、进程可退出，几天后用同一个 thread_id 恢复 │ 检查点 ${ckpt}`
        : state.done
          ? `到达 END：图结束 │ 步数 ${steps} │ 检查点 ${ckpt}（每步一次快照）`
          : `执行中：${LABEL[cur]} → ${LABEL[nxt]} │ 步数 ${steps} │ 检查点 ${ckpt}`,
    );
  });

  function restart() {
    cur = 'plan';
    nxt = 'act';
    t = 0;
    steps = 0;
    ckpt = 1;
    state.paused = false;
    state.done = false;
    dot.position.copy(POS.plan);
  }

  controls.toggle('interrupt', {
    label: '在 tools 后中断等人',
    value: false,
    onChange: (v) => {
      state.interrupt = v;
      if (!v && state.paused) {
        state.paused = false;
        const n = nextOf('tool');
        if (!n) state.done = true;
        else nxt = n;
      }
    },
  });
  controls.toggle('loop', {
    label: '条件边：回到 agent',
    value: true,
    onChange: (v) => {
      state.loop = v;
      if (cur === 'tool' && !state.paused) nxt = v ? 'act' : 'end';
    },
  });
  controls.readout('node', { label: '当前节点' });
  controls.readout('steps', { label: '步数' });
  controls.readout('ckpt', { label: '检查点' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '执行游标 / 条件边' },
    { color: '#efe7d4', dot: true, label: '节点（函数：state → 局部更新）' },
  ]);

  restart();
  const poll = setInterval(() => {
    if (state.done) restart();
  }, 4200);

  return () => {
    clearInterval(poll);
    off();
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
  };
}

export const meta = { id: 'orchestration', label: 'Orchestration runtime' };
