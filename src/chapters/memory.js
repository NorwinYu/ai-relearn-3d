import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';

const MEMS = [
  { id: 'old', text: '偏好：回答尽量短', day: 0, kind: 'pref', until: 11 },
  { id: 'new', text: '偏好：答案要引用来源', day: 12, kind: 'pref', needsWrite: true },
  { id: 'fact', text: '项目用 pnpm，不用 npm', day: 2, kind: 'fact' },
  { id: 'task', text: '正在迁移计费服务', day: 5, kind: 'task' },
  { id: 'skill', text: '流程：先跑测试再提交', day: 7, kind: 'skill', needsWrite: true },
];

const KIND_COLOR = { pref: 0xf6e6b8, fact: 0xdfe7f2, task: 0xe4efdf, skill: 0xe8e0f2 };

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.8, 8.7), new THREE.Vector3(0, 0.35, 0));
  const root = stage.root;
  const state = { day: 14, ttl: 20, write: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.2, 0) });
  root.add(note);

  function alive() {
    return MEMS.filter((m) => {
      if (m.day > state.day) return false;
      if (m.needsWrite && !state.write) return false;
      if (m.until !== undefined && state.day > m.until) return false;
      return state.day - m.day <= state.ttl;
    });
  }

  function retrieved(list) {
    const rank = (m) => (m.kind === 'pref' ? 0 : m.kind === 'task' ? 1 : 2);
    return [...list].sort((a, b) => rank(a) - rank(b) || b.day - a.day).slice(0, 3);
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    group.add(makeLabel('对话 / 事件', { className: 'note', position: new THREE.Vector3(-3.0, 2.45, 0) }));
    group.add(makeLabel('记忆库（写入 / 淘汰）', { className: 'note', position: new THREE.Vector3(-0.35, 2.45, 0) }));
    group.add(makeLabel('上下文窗口', { className: 'note', position: new THREE.Vector3(2.55, 2.45, 0) }));

    // 事件流
    const events = [
      { d: 0, t: '用户：以后回答短一点' },
      { d: 2, t: '用户：这个仓库用 pnpm' },
      { d: 5, t: '任务：迁移计费服务' },
      { d: 12, t: '用户：要引用来源' },
    ];
    events.forEach((e, i) => {
      const y = 1.65 - i * 0.72;
      const recent = e.d <= state.day;
      const g = new THREE.Group();
      g.position.set(-3.0, y, 0.02);
      g.add(paperCard(1.55, 0.52, { color: recent ? 0xf7f1e1 : 0xefe9da }));
      const t = makeLabel(e.t, { position: new THREE.Vector3(0, 0.04, 0.04) });
      t.userData.el.style.fontSize = '8.2px';
      t.userData.el.style.color = recent ? '#2b2723' : '#b3a891';
      g.add(t);
      const d = makeLabel(`day ${e.d}`, { className: 'year', position: new THREE.Vector3(0, -0.15, 0.04) });
      d.userData.el.style.fontSize = '7px';
      g.add(d);
      group.add(g);
    });

    // 记忆库
    const list = alive();
    const rows = MEMS.filter((m) => m.day <= state.day);
    rows.slice(0, 5).forEach((m, i) => {
      const y = 1.55 - i * 0.68;
      const live = list.includes(m);
      const g = new THREE.Group();
      g.position.set(-0.35, y, 0.02);
      g.add(paperCard(2.35, 0.58, { color: live ? KIND_COLOR[m.kind] : 0xefe9da }));
      const t = makeLabel(m.text, { position: new THREE.Vector3(-1.0, 0.08, 0.04) });
      t.center.set(0, 0.5);
      t.userData.el.style.fontSize = '9px';
      t.userData.el.style.color = live ? '#2b2723' : '#b3a891';
      g.add(t);
      const meta = makeLabel(live ? `day ${m.day} · ${m.kind}` : '已淘汰', {
        className: 'year', position: new THREE.Vector3(-1.0, -0.16, 0.04),
      });
      meta.center.set(0, 0.5);
      meta.userData.el.style.fontSize = '7px';
      g.add(meta);
      if (live) {
        const age = state.day - m.day;
        const w = 2.0 * Math.max(0.05, 1 - age / state.ttl);
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.045), new THREE.MeshBasicMaterial({ color: C.faint, transparent: true, opacity: 0.55 }));
        bar.position.set(-1.0 + w / 2, -0.22, 0.03);
        g.add(bar);
      }
      group.add(g);
    });
    if (!rows.length) {
      group.add(makeLabel('（还没有记忆）', { className: 'year', position: new THREE.Vector3(-0.35, 0.6, 0.03) }));
    }

    // 上下文槽位
    const picked = retrieved(list);
    for (let i = 0; i < 4; i += 1) {
      const y = 1.55 - i * 0.68;
      const m = picked[i];
      const g = new THREE.Group();
      g.position.set(2.55, y, 0.02);
      g.add(paperCard(1.7, 0.58, { color: m ? KIND_COLOR[m.kind] : 0xf4eddd }));
      const t = makeLabel(m ? m.text : '空', { position: new THREE.Vector3(0, 0.02, 0.04) });
      t.userData.el.style.fontSize = '8.2px';
      t.userData.el.style.color = m ? '#2b2723' : '#b3a891';
      g.add(t);
      group.add(g);
    }

    // 连线
    group.add(arrowLine(new THREE.Vector3(-2.2, 0.85, 0.01), new THREE.Vector3(-1.55, 0.85, 0.01), { color: C.blue, radius: 0.008, head: 0.05, opacity: 0.5, dashed: true }));
    group.add(arrowLine(new THREE.Vector3(0.85, 0.85, 0.01), new THREE.Vector3(1.65, 0.85, 0.01), { color: C.green, radius: 0.008, head: 0.05, opacity: 0.5, dashed: true }));
    group.add(makeLabel('抽取 / 写入', { className: 'year', position: new THREE.Vector3(-2.05, 1.02, 0.03) }));
    group.add(makeLabel('检索 top-3', { className: 'year', position: new THREE.Vector3(1.25, 1.02, 0.03) }));

    const hasNew = picked.some((m) => m.id === 'new');
    const hasOld = picked.some((m) => m.id === 'old');
    controls.text('alive', `${list.length} 条`);
    controls.text('hit', hasNew ? '新偏好' : hasOld ? '旧偏好' : '无偏好');
    note.userData.el.textContent = !state.write && state.day >= 12
      ? hasOld
        ? '写入关闭：用户的改口没有落库，agent 还在用旧偏好'
        : '写入关闭且旧偏好已过期：改口没落库，上下文里没有偏好'
      : hasNew
        ? `第 ${state.day} 天：旧偏好已失效 / 被新事实取代，上下文命中「引用来源」`
        : hasOld
          ? `第 ${state.day} 天：命中的还是旧偏好——改口发生在第 12 天`
          : '记忆都过期了：TTL 内没有可用事实，agent 只能重新问';
  }

  controls.range('day', {
    label: '时间', min: 0, max: 30, step: 1, value: state.day,
    fmt: (v) => `day ${v}`,
    onInput: (v) => { state.day = v; draw(); },
  });
  controls.range('ttl', {
    label: 'TTL', min: 5, max: 30, step: 1, value: state.ttl,
    fmt: (v) => `${v} 天`,
    onInput: (v) => { state.ttl = v; draw(); },
  });
  controls.toggle('write', {
    label: '写入', value: state.write,
    onChange: (v) => { state.write = v; draw(); },
  });
  controls.readout('alive', { label: '存活' });
  controls.readout('hit', { label: '命中' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#f6e6b8"></span>偏好</span>
    <span class="lg"><span class="sw" style="background:#dfe7f2"></span>事实</span>
    <span class="lg"><span class="sw" style="background:#e4efdf"></span>任务</span>
    <span class="lg"><span class="sw" style="background:#e8e0f2"></span>流程</span>
    <span class="lg" style="color:var(--ink-faint)">灰条 = 剩余 TTL</span>`;

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'memory', label: 'Memory lifecycle' };
