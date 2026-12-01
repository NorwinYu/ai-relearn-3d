import * as THREE from 'three';
import { C, makeLabel, paperCard, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const NODES = [
  { id: 'a', x: -2.6, y: 0.9, t: '调研', s: '检索竞品' },
  { id: 'b', x: -0.9, y: 0.9, t: '写作', s: '生成初稿' },
  { id: 'r', x: -0.9, y: -0.7, t: '重试', s: '换数据源' },
  { id: 'c', x: 0.9, y: 0.9, t: '审核', s: '查事实' },
  { id: 'd', x: 2.6, y: 0.9, t: '发布', s: '交付' },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.6, 8.4), new THREE.Vector3(0, 0.3, 0));
  const root = stage.root;
  const state = { replan: true, step: -1, running: false, t: 0, failed: false };

  const objs = {};
  NODES.forEach((n) => {
    const g = new THREE.Group();
    g.position.set(n.x, n.y, 0);
    const card = paperCard(1.25, 0.62, { color: C.paper });
    g.add(card);
    const t = makeLabel(n.t, { position: new THREE.Vector3(0, 0.1, 0.04) });
    t.userData.el.style.fontSize = '12px';
    g.add(t);
    const s = makeLabel(n.s, { position: new THREE.Vector3(0, -0.14, 0.04) });
    s.userData.el.style.fontSize = '9px';
    s.userData.el.style.color = 'rgba(43,39,35,.6)';
    g.add(s);
    root.add(g);
    objs[n.id] = { g, card };
  });

  const edges = [
    ['a', 'b'], ['b', 'c'], ['c', 'd'], ['b', 'r'], ['r', 'c'],
  ];
  edges.forEach(([f, t]) => {
    const A = NODES.find((n) => n.id === f);
    const B = NODES.find((n) => n.id === t);
    const a = new THREE.Vector3(A.x + 0.65, A.y, 0);
    const b = new THREE.Vector3(B.x - 0.65, B.y, 0);
    root.add(arrowLine(a, b, { color: C.ink, radius: 0.008, opacity: 0.4, head: 0.05 }));
  });

  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: C.red }));
  packet.visible = false;
  root.add(packet);

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.15, 0) });
  root.add(note);

  function reset() {
    state.step = -1;
    state.running = false;
    state.failed = false;
    state.t = 0;
    packet.visible = false;
    NODES.forEach((n) => {
      objs[n.id].card.children[0].material.color.set(C.paper);
    });
    note.userData.el.textContent = state.replan ? '允许重规划：中途失败会插入恢复步骤' : '不重规划：一步失败，整条任务失败';
    note.userData.el.style.color = '';
    controls.text('steps', '0');
    controls.text('status', '待运行');
  }

  function mark(id, color) {
    objs[id].card.children[0].material.color.set(color);
  }

  function next() {
    state.step++;
    const seq = ['a', 'b', 'fail', 'r', 'c', 'd'];
    const cur = seq[state.step];
    if (!cur) {
      state.running = false;
      note.userData.el.textContent = '✓ 完成：失败被重规划吸收，任务继续';
      controls.text('status', '成功');
      return;
    }
    if (cur === 'fail') {
      mark('b', 0xf3d3c9);
      if (!state.replan) {
        state.running = false;
        state.failed = true;
        note.userData.el.textContent = '✗ 写作步骤失败：没有重规划，任务终止';
        note.userData.el.style.color = 'var(--red)';
        controls.text('status', '失败');
        return;
      }
      note.userData.el.textContent = '写作失败（数据源超时）→ 重规划：插入「换数据源重试」';
      packet.visible = false;
      return;
    }
    mark(cur, cur === 'r' ? 0xf6e6b8 : 0xd9e6d3);
    packet.visible = true;
    controls.text('steps', `${state.step}`);
    controls.text('status', '运行中');
  }

  controls.toggle('replan', {
    label: '允许重规划',
    value: true,
    onChange: (v) => {
      state.replan = v;
      reset();
    },
  });
  controls.button({
    label: '▶ 运行',
    solid: true,
    onClick: () => {
      reset();
      state.running = true;
    },
  });
  controls.button({ label: '重置', onClick: () => reset() });

  controls.readout('steps', { label: '步数' });
  controls.readout('status', { label: '状态' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '已完成' },
    { color: '#f6e6b8', dot: true, label: '重规划插入的步骤' },
    { color: '#bf4327', dot: true, label: '失败' },
  ]);

  reset();

  let acc = 0;
  const off = stage.onFrame((dt, t) => {
    if (state.running) {
      acc += dt;
      if (acc > 0.85) {
        acc = 0;
        next();
      }
    }
    if (packet.visible) {
      const seq = ['a', 'b', 'r', 'c', 'd'];
      const cur = seq[Math.min(seq.length - 1, Math.max(0, state.step))];
      const n = NODES.find((x) => x.id === cur);
      packet.position.set(n.x + Math.sin(t * 4) * 0.12, n.y + 0.42, 0.05);
    }
  });

  return () => off();
}

export const meta = { id: 'planning', label: 'Planning' };
