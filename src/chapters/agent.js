import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject, ease } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* ---------------------------------------------------------------- 轨迹
   一轮真实的 ReAct：思考 → 调工具 → 报错 → 重试 → 观察 → 思考 → 回答
   ---------------------------------------------------------------- */
const TRACE = [
  { type: 'thought', text: '用户问北京今天适不适合跑步。需要天气 + 空气质量两个事实。', tokens: 420 },
  { type: 'action', text: 'weather.get(city="北京", date="today")', tokens: 160, tool: 'weather' },
  { type: 'observation', text: 'ERROR 429: rate limit exceeded（外部 API 限流）', tokens: 120, error: true },
  { type: 'thought', text: '天气接口限流了。换个数据源，先拿空气质量，重试一次。', tokens: 260 },
  { type: 'action', text: 'aqi.get(city="北京")', tokens: 150, tool: 'aqi' },
  { type: 'observation', text: '{ temp: 12°C, aqi: 42, wind: 3级, humidity: 46% }', tokens: 240 },
  { type: 'thought', text: '12°C、AQI 42 属良、风力不大 → 适合跑步，提醒保暖。', tokens: 310 },
  { type: 'answer', text: '适合跑步。12°C，空气质量良（AQI 42），建议薄外套 + 热身。', tokens: 180 },
];

const NODES = {
  thought: { pos: new THREE.Vector3(0, 1.95, 0), char: '想', label: 'Thought 思考', color: C.red },
  action: { pos: new THREE.Vector3(2.15, -0.45, 0), char: '做', label: 'Action 动作', color: C.blue },
  observation: { pos: new THREE.Vector3(-2.15, -0.45, 0), char: '看', label: 'Observation 观察', color: C.green },
};

const TOOLS = [
  { id: 'weather', label: 'weather API', y: 1.15 },
  { id: 'aqi', label: 'air quality', y: 0.42 },
  { id: 'search', label: 'web search', y: -0.31 },
  { id: 'code', label: 'python sandbox', y: -1.04 },
];

const STEP_TIME = 1.5;

export function mount({ stage, controls, legend, hoverEl }) {
  const state = { step: -1, playing: true, speed: 1, timer: 0, packet: null };
  stage.setCamera(new THREE.Vector3(0.4, 3.0, 10.4), new THREE.Vector3(0.2, 1.05, 0));

  const root = stage.root;

  /* ---------------- 顶部：上下文窗口 ---------------- */
  const ctxGroup = new THREE.Group();
  root.add(ctxGroup);
  const CTX_X0 = -2.95;
  const CTX_Y = 3.28;
  ctxGroup.add(makeLabel('上下文窗口', { className: 'note', position: new THREE.Vector3(CTX_X0 + 0.25, CTX_Y + 0.48, 0) }));
  const ctxCount = makeLabel('0 / 128k tokens', { className: 'year', position: new THREE.Vector3(CTX_X0 + 6.35, CTX_Y + 0.46, 0) });
  ctxGroup.add(ctxCount);

  const ctxCards = [];
  for (let i = 0; i < 16; i++) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.44),
      new THREE.MeshBasicMaterial({ color: C.paperLo, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    card.position.set(CTX_X0 + i * 0.4, CTX_Y, 0);
    card.rotation.z = (i % 2 ? 0.05 : -0.04);
    card.visible = false;
    ctxGroup.add(card);
    ctxCards.push(card);
  }
  ctxGroup.add(
    sketchCurve(
      [new THREE.Vector3(CTX_X0 - 0.18, CTX_Y - 0.34, 0), new THREE.Vector3(CTX_X0 + 6.3, CTX_Y - 0.34, 0)],
      { color: C.ink, radius: 0.008, opacity: 0.35 },
    ),
  );

  /* ---------------- 循环：三个节点 ---------------- */
  const nodeGroup = new THREE.Group();
  root.add(nodeGroup);
  const nodeObjs = {};

  Object.entries(NODES).forEach(([key, n]) => {
    const g = new THREE.Group();
    g.position.copy(n.pos);
    g.userData.base = n.pos.clone();

    const card = paperCard(1.16, 0.72, { color: C.paper });
    g.add(card);

    const char = makeLabel(n.char, { className: 'card-label', position: new THREE.Vector3(0, 0.04, 0.05) });
    char.userData.el.style.fontSize = '24px';
    char.userData.el.style.color = `#${n.color.toString(16)}`;
    g.add(char);

    const label = makeLabel(n.label, { position: new THREE.Vector3(0, -0.62, 0) });
    label.userData.el.style.fontSize = '11.5px';
    label.userData.el.style.color = 'var(--ink-soft)';
    g.add(label);

    nodeGroup.add(g);
    nodeObjs[key] = { group: g, card };
  });

  /* 环上的箭头 */
  function arrow(from, to, bow = 0.26, color = C.ink, opacity = 0.6, dashed = false) {
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const dir = to.clone().sub(from);
    const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize().multiplyScalar(bow);
    mid.add(perp);
    const pts = new THREE.CatmullRomCurve3([from.clone(), mid, to.clone()]).getPoints(24);
    const group = new THREE.Group();
    group.add(sketchCurve(pts, { color, radius: 0.011, opacity, dashed, dashScale: 0.6, amp: 0.004 }));
    const p = pts[Math.floor(pts.length * 0.86)];
    const p2 = pts[Math.floor(pts.length * 0.92)];
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.17, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
    cone.position.copy(p);
    const dirv = p2.clone().sub(p).normalize();
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirv);
    group.add(cone);
    return group;
  }

  const edgePoints = {
    thought: NODES.thought.pos.clone().add(new THREE.Vector3(0.6, -0.42, 0)),
    action: NODES.action.pos.clone().add(new THREE.Vector3(-0.5, 0.44, 0)),
    observation: NODES.observation.pos.clone().add(new THREE.Vector3(0.5, 0.44, 0)),
  };

  nodeGroup.add(arrow(edgePoints.thought, edgePoints.action, 0.32));
  nodeGroup.add(arrow(edgePoints.action, edgePoints.observation, -0.34));
  nodeGroup.add(arrow(edgePoints.observation, edgePoints.thought, 0.32));

  root.add(makeLabel('while (没有最终答案)', { className: 'note', position: new THREE.Vector3(0, -0.78, 0) }));

  /* 回答锚点 */
  const answerGroup = new THREE.Group();
  answerGroup.position.set(0, -1.85, 0);
  const ansCard = paperCard(1.9, 0.5, { color: 0xf6e6b8 });
  answerGroup.add(ansCard);
  answerGroup.add(makeLabel('最终答案 → 返回给用户', { position: new THREE.Vector3(0, 0, 0.05) }));
  root.add(answerGroup);

  /* ---------------- 右侧：工具箱 ---------------- */
  const toolGroup = new THREE.Group();
  root.add(toolGroup);
  toolGroup.add(makeLabel('工具（JSON schema）', { className: 'note', position: new THREE.Vector3(3.55, 1.78, 0) }));
  const toolObjs = {};
  TOOLS.forEach((t) => {
    const g = new THREE.Group();
    g.position.set(3.95, t.y, 0);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.34, 0.34),
      new THREE.MeshLambertMaterial({ color: C.paperLo }),
    );
    g.add(box);
    g.add(makeLabel(t.label, { className: 'year', position: new THREE.Vector3(0, -0.36, 0) }));
    toolGroup.add(g);
    toolObjs[t.id] = { group: g, box };
  });

  /* Action 到工具箱的虚线 */
  TOOLS.forEach((t) => {
    const a = NODES.action.pos.clone().add(new THREE.Vector3(0.55, -0.1, 0));
    const b = new THREE.Vector3(3.95 - 0.22, t.y, 0);
    const mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.06, 0));
    toolGroup.add(
      sketchCurve([a, mid, b], { color: C.blue, radius: 0.006, opacity: 0.22, dashed: true, dashScale: 0.55, amp: 0.004 }),
    );
  });

  /* ---------------- 轨迹日志（DOM 叠层） ---------------- */
  const log = document.createElement('div');
  log.className = 'trace-log';
  stage.renderer.domElement.parentElement.appendChild(log);

  const hud = document.createElement('div');
  hud.className = 'trace-hud';
  hud.innerHTML = '<b>step 0</b> / 8';
  stage.renderer.domElement.parentElement.appendChild(hud);

  const errNote = makeLabel('429 也是 Observation：把它写回上下文，模型才会换路', {
    className: 'note',
    position: new THREE.Vector3(-1.7, 2.72, 0),
  });
  errNote.userData.el.style.opacity = '0';
  root.add(errNote);

  /* ---------------- 状态渲染 ---------------- */
  function applyStep(step, animate = true) {
    const item = TRACE[step];
    if (!item) return;

    // 节点高亮
    Object.entries(nodeObjs).forEach(([key, o]) => {
      const active = key === item.type || (item.type === 'answer' && key === 'thought');
      o.group.scale.setScalar(active ? 1.12 : 1);
      o.card.children[0].material.color.set(active ? 0xfff3cf : C.paper);
    });

    // 工具高亮
    Object.entries(toolObjs).forEach(([id, o]) => {
      const active = item.tool === id;
      o.box.material.color.set(active ? C.yellow : C.paperLo);
      o.group.scale.setScalar(active ? 1.25 : 1);
    });

    // 轨迹包
    if (animate && step > 0) {
      const prev = TRACE[step - 1];
      const fromKey = prev.type === 'answer' ? 'thought' : prev.type;
      const toKey = item.type === 'answer' ? 'thought' : item.type;
      const a = NODES[fromKey].pos.clone();
      const b = NODES[toKey].pos.clone();
      state.packet = { a, b, t: 0, color: item.error ? C.red : NODES[toKey].color };
    }

    // 日志
    log.innerHTML = TRACE.slice(0, step + 1)
      .map((t, i) => {
        const cls = t.error ? 'err' : t.type;
        return `<div class="trace-line ${cls} ${i === step ? 'active' : ''}">
          <span class="tag">${t.type === 'answer' ? 'ANSWER' : t.type.toUpperCase()}</span>
          <span class="txt">${escapeHtml(t.text)}</span>
        </div>`;
      })
      .join('');
    log.scrollTop = log.scrollHeight;

    // 上下文卡片
    ctxCards.forEach((c, i) => {
      c.visible = i <= step;
      if (i === step) {
        c.material.color.set(item.error ? 0xf3c9bd : C.paperLo);
      }
    });
    const total = TRACE.slice(0, step + 1).reduce((s, t) => s + t.tokens, 0);
    ctxCount.userData.el.textContent = `${(total / 1000).toFixed(1)}k / 128k tokens`;

    hud.innerHTML = `<b>step ${step + 1}</b> / ${TRACE.length} · ${item.type}`;

    errNote.userData.el.style.opacity = TRACE.slice(0, step + 1).some((t) => t.error) ? '1' : '0';

    if (step === TRACE.length - 1) {
      state.playing = false;
      playBtn.textContent = '▶ 播放';
    }
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------------- 控件 ---------------- */
  const playBtn = document.createElement('button');
  playBtn.className = 'btn tiny';
  playBtn.textContent = '▶ 播放';
  playBtn.addEventListener('click', () => {
    if (state.step >= TRACE.length - 1) {
      reset();
    }
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
  });
  controls.group(null, playBtn);

  controls.button({
    label: '单步 →',
    onClick: () => {
      state.playing = false;
      playBtn.textContent = '▶ 播放';
      if (state.step < TRACE.length - 1) {
        state.step += 1;
        applyStep(state.step);
      }
    },
  });
  controls.button({
    label: '重置',
    onClick: () => reset(),
  });

  controls.range('speed', {
    label: '速度',
    min: 0.5,
    max: 2.5,
    step: 0.1,
    value: 1,
    fmt: (v) => `${v.toFixed(1)}×`,
    onInput: (v) => {
      state.speed = v;
    },
  });

  function reset() {
    state.step = -1;
    state.packet = null;
    state.timer = 0;
    state.playing = false;
    playBtn.textContent = '▶ 播放';
    log.innerHTML = '<div class="trace-line placeholder">点击「播放」，看模型如何想一步、做一步、看一眼。</div>';
    ctxCards.forEach((c) => (c.visible = false));
    ctxCount.userData.el.textContent = '0 / 128k tokens';
    Object.values(nodeObjs).forEach((o) => {
      o.group.scale.setScalar(1);
      o.card.children[0].material.color.set(C.paper);
    });
    Object.values(toolObjs).forEach((o) => {
      o.group.scale.setScalar(1);
      o.box.material.color.set(C.paperLo);
    });
    errNote.userData.el.style.opacity = '0';
    hud.innerHTML = `<b>step 0</b> / ${TRACE.length}`;
  }

  renderLegend(legend, [
    { color: '#bf4327', label: 'Thought · 只产生文本，不改变世界' },
    { color: '#2f5b8f', label: 'Action · 结构化调用，带副作用' },
    { color: '#3d7a52', label: 'Observation · 外部事实回填' },
    { color: '#bf4327', dot: true, label: '上下文每一轮都在变长' },
  ]);

  reset();
  state.step = 0;
  applyStep(0, false);
  state.timer = 0;
  state.playing = true;
  playBtn.textContent = '⏸ 暂停';

  /* ---------------- 帧循环 ---------------- */
  const packetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshBasicMaterial({ color: C.red }),
  );
  packetMesh.visible = false;
  root.add(packetMesh);

  const off = stage.onFrame((dt) => {
    if (state.playing) {
      state.timer += dt * state.speed;
      if (state.timer > STEP_TIME) {
        state.timer = 0;
        if (state.step < TRACE.length - 1) {
          state.step += 1;
          applyStep(state.step);
        } else {
          state.playing = false;
        }
      }
    }

    if (state.packet) {
      const p = state.packet;
      p.t = Math.min(1, p.t + dt * 1.6);
      const k = ease.inOutCubic(p.t);
      const mid = p.a.clone().add(p.b).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.35, 0));
      const curve = new THREE.QuadraticBezierCurve3(p.a, mid, p.b);
      packetMesh.position.copy(curve.getPoint(k));
      packetMesh.material.color.set(p.color);
      packetMesh.visible = true;
      packetMesh.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.5);
      if (p.t >= 1) {
        state.packet = null;
        packetMesh.visible = false;
      }
    }
  });

  return () => {
    off();
    log.remove();
    hud.remove();
  };
}

export const meta = { id: 'agent', label: 'Agent Loop' };
