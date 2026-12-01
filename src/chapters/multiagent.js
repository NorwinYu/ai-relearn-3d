import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const AGENTS = [
  { id: 'Planner', x: -2.7 },
  { id: 'Researcher', x: -0.9 },
  { id: 'Writer', x: 0.9 },
  { id: 'Reviewer', x: 2.7 },
];

const MSGS = [
  { a: 0, b: 1, t: '拆成 3 个子问题，先查退款政策', tok: 120 },
  { a: 1, b: 2, t: '资料包：[政策 v3, 工单 2 条]，引用已标', tok: 800 },
  { a: 2, b: 3, t: '初稿 v1，请按事实性审查', tok: 600 },
  { a: 3, b: 2, t: '第 2 段缺数据，补一条工单', tok: 90 },
  { a: 2, b: 3, t: 'v2 已补，请复审', tok: 620 },
  { a: 3, b: 0, t: '通过，可以发出', tok: 40 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.6), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { step: -1, running: false, t: 0, shared: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    AGENTS.forEach((a, i) => {
      const g = new THREE.Group();
      g.position.set(a.x, 2.0, 0);
      const active = state.step >= 0 && MSGS.slice(0, state.step + 1).some((m) => m.a === i || m.b === i);
      g.add(paperCard(1.45, 0.5, { color: active ? 0xfff3cf : C.paper }));
      const lb = makeLabel(a.id, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      g.add(lb);
      group.add(g);
    });

    MSGS.forEach((m, i) => {
      const y = 1.3 - i * 0.52;
      const active = i === state.step;
      const done = i < state.step;
      const g = new THREE.Group();
      g.position.set(0, y, 0);
      g.add(paperCard(6.3, 0.44, { color: active ? 0xf6e6b8 : done ? 0xe9f0e4 : 0xf7f1e2 }));
      const from = makeLabel(`${AGENTS[m.a].id} → ${AGENTS[m.b].id}`, { position: new THREE.Vector3(-2.85, 0.05, 0.04) });
      from.userData.el.style.fontSize = '8.5px';
      from.center.set(0, 0.5);
      g.add(from);
      const txt = makeLabel(m.t, { position: new THREE.Vector3(-1.5, -0.11, 0.04) });
      txt.userData.el.style.fontSize = '8px';
      txt.center.set(0, 0.5);
      txt.userData.el.style.opacity = active || done ? '1' : '0.7';
      g.add(txt);
      const tok = makeLabel(`${m.tok} tok`, { className: 'year', position: new THREE.Vector3(2.85, 0.05, 0.04) });
      tok.userData.el.style.fontSize = '7.5px';
      tok.center.set(1, 0.5);
      g.add(tok);
      group.add(g);
    });

    const sent = Math.max(0, state.step + 1);
    const tokens = MSGS.slice(0, sent).reduce((s, m) => s + m.tok, 0) * (state.shared ? 0.6 : 1);
    note.userData.el.textContent = state.step < 0
      ? '点「播放」看四个角色怎么交接；共享状态能省掉重复传资料'
      : `第 ${state.step + 1}/6 条消息 · 累计 ${Math.round(tokens)} token · ${state.shared ? '共享状态（省 40%）' : '各自维护上下文'}`;
    controls.text('msg', `${sent}/6`);
    controls.text('tok', `${Math.round(tokens)}`);
    controls.set('shared', state.shared);
  }

  controls.button({ label: '▶ 播放', solid: true, onClick: () => { state.step = -1; state.running = true; state.t = 0; draw(); } });
  controls.button({ label: '单步', onClick: () => { state.running = false; state.step = Math.min(5, state.step + 1); draw(); } });
  controls.button({ label: '重置', onClick: () => { state.running = false; state.step = -1; draw(); } });
  controls.toggle('shared', { label: '共享状态', value: true, onChange: (v) => { state.shared = v; draw(); } });
  controls.readout('msg', { label: '消息' });
  controls.readout('tok', { label: 'token' });

  renderLegend(legend, [
    { color: '#f6e6b8', dot: true, label: '当前消息' },
    { color: '#e9f0e4', dot: true, label: '已完成' },
  ]);

  draw();
  const off = stage.onFrame((dt) => {
    if (!state.running) return;
    state.t += dt;
    if (state.t < 0.8) return;
    state.t = 0;
    state.step += 1;
    if (state.step >= 6) { state.step = 5; state.running = false; }
    draw();
  });
  return () => off();
}

export const meta = { id: 'multiagent', label: 'Multi-agent' };
