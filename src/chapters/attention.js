import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arcBetween, disposeObject } from '../core/sketch.js';
import { h, renderLegend } from '../core/ui.js';

/* ---------------------------------------------------------------- 数据
   猫 追 老鼠 因为 它 饿 了
   每个头一套「查询/键」角度：分数 = cos(q_i − k_j)，再 softmax。
   ---------------------------------------------------------------- */
const TOKENS = ['猫', '追', '老鼠', '因为', '它', '饿', '了'];
const KEYS = [0, 40, 80, 120, 160, 200, 240].map((d) => (d * Math.PI) / 180);

const HEADS = [
  {
    id: 1,
    short: 'H1 指代',
    name: '头 1 · 指代追踪',
    color: C.red,
    desc: '它 → 猫，饿 → 它：代词与谓词各自找到论元',
    q: [40, 0, 40, 200, 0, 160, 200],
  },
  {
    id: 2,
    short: 'H2 局部',
    name: '头 2 · 邻接窗口',
    color: C.blue,
    desc: '每个词主要看它前一个词：典型的位置/局部特征头',
    q: [0, 0, 40, 80, 120, 160, 200],
  },
  {
    id: 3,
    short: 'H3 句法',
    name: '头 3 · 谓词中心',
    color: C.green,
    desc: '实词向动词汇聚：句法中心词偏好',
    q: [40, 40, 40, 40, 200, 200, 200],
  },
];

const SPACING = 1.02;
const CARD_Y = 0.78;

function softmax(arr, T) {
  const m = Math.max(...arr);
  const ex = arr.map((x) => Math.exp((x - m) / T));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((x) => x / s);
}

export function weights(head, T, causal) {
  const rows = [];
  for (let i = 0; i < TOKENS.length; i++) {
    const scores = TOKENS.map((_, j) => {
      if (causal && j > i) return -Infinity;
      const d = head.q[i] - KEYS[j];
      return Math.cos(d) / Math.SQRT2;
    });
    rows.push(softmax(scores, T));
  }
  return rows;
}

export function mount({ stage, controls, legend, hoverEl, onNavigate }) {
  const layout = TOKENS.map((_, i) => new THREE.Vector3((i - (TOKENS.length - 1) / 2) * SPACING, CARD_Y, 0));

  const state = {
    head: 1,
    temp: 0.55,
    causal: true,
    multi: false,
    playing: true,
    phase: 2,
    hover: null,
    pinned: null,
  };

  stage.scene.fog = null;
  stage.setCamera(new THREE.Vector3(0, 2.9, 12.2), new THREE.Vector3(0, 0.95, 0));

  /* ---------------- 静态：卡片 + 序号 + 底部说明 ---------------- */
  const root = stage.root;

  const cards = [];
  const cardGroup = new THREE.Group();
  root.add(cardGroup);

  TOKENS.forEach((tok, i) => {
    const g = new THREE.Group();
    g.position.copy(layout[i]);
    g.rotation.y = i % 2 ? 0.05 : -0.04;

    const card = paperCard(0.86, 0.56, { color: C.paper });
    card.position.y = 0;
    g.add(card);

    g.userData.pickId = i;
    g.userData.baseY = CARD_Y;

    const label = makeLabel(tok, {
      className: 'card-label',
      position: new THREE.Vector3(0, 0.02, 0.06),
    });
    label.userData.el.style.fontSize = '22px';
    g.add(label);

    const idx = makeLabel(`t=${i}`, {
      className: 'year',
      position: new THREE.Vector3(0, -0.44, 0),
    });
    g.add(idx);

    cardGroup.add(g);
    cards.push(g);
  });

  /* 说明性批注 */
  const formula = makeLabel('Attention(Q,K,V) = softmax(QKᵀ/√d_k)·V', {
    className: 'year',
    position: new THREE.Vector3(0, 3.3, 0),
  });
  formula.userData.el.style.fontSize = '13px';
  formula.userData.el.style.color = 'rgba(43,39,35,.75)';
  root.add(formula);
  root.add(makeLabel('Q 找谁 · K 我是谁 · V 搬什么', {
    className: 'note',
    position: new THREE.Vector3(-3.15, -0.95, 0),
  }));
  const headLabel = makeLabel('', {
    className: 'note',
    position: new THREE.Vector3(0, -1.72, 0),
  });
  root.add(headLabel);
  headLabel.userData.el.style.fontSize = '12px';
  headLabel.userData.el.style.color = 'var(--ink-soft)';

  /* 阶段提示 */
  const phaseLabel = makeLabel('', {
    className: 'note',
    position: new THREE.Vector3(0, -0.95, 0),
  });
  phaseLabel.userData.el.style.fontSize = '13px';
  phaseLabel.userData.el.style.textAlign = 'center';
  root.add(phaseLabel);

  /* ---------------- 连线层 ---------------- */
  const edgeGroup = new THREE.Group();
  root.add(edgeGroup);

  let edges = [];
  let particles = [];
  const particleGroup = new THREE.Group();
  root.add(particleGroup);

  function headList() {
    return state.multi ? HEADS : HEADS.filter((x) => x.id === state.head);
  }

  function clearEdges() {
    while (edgeGroup.children.length) {
      const c = edgeGroup.children[0];
      edgeGroup.remove(c);
      disposeObject(c);
    }
    while (particleGroup.children.length) {
      const c = particleGroup.children[0];
      particleGroup.remove(c);
      c.geometry?.dispose();
      c.material?.dispose();
    }
    edges = [];
    particles = [];
  }

  function buildEdges() {
    clearEdges();
    const heads = headList();
    let maxW = { v: 0, i: 0, j: 0 };

    heads.forEach((head, hi) => {
      const W = weights(head, state.temp, state.causal);
      const liftBase = state.multi ? 0.35 + hi * 0.26 : 0.45;
      W.forEach((row, i) => {
        // 每个 token 只画权重最高的 3 条（多头时 2 条），否则图会变成一团毛线
        const keep = new Set(
          row
            .map((w, j) => ({ w, j }))
            .filter((o) => !(state.causal && o.j > i))
            .sort((a, b) => b.w - a.w)
            .slice(0, state.multi ? 2 : 3)
            .map((o) => o.j),
        );
        row.forEach((w, j) => {
          if (!keep.has(j)) return;
          if (state.causal && j > i) return;

          const a = layout[i].clone().add(new THREE.Vector3(0, 0.32, 0.02));
          const b = layout[j].clone().add(new THREE.Vector3(0, 0.32, 0.02));
          let pts;
          if (i === j) {
            pts = [];
            const cx = a.x;
            for (let k = 0; k <= 14; k++) {
              const t = (k / 14) * Math.PI * 2;
              pts.push(new THREE.Vector3(cx + Math.sin(t) * 0.2, a.y + 0.22 - Math.cos(t) * 0.2, 0.02));
            }
          } else {
            pts = arcBetween(a, b, liftBase + Math.abs(i - j) * 0.14, state.multi ? 0.1 : 0.16);
          }

          const radius = Math.min(0.062, 0.0035 + Math.pow(w, 1.4) * 0.09);
          const color = head.color;
          const mesh = sketchCurve(pts, {
            color,
            radius,
            opacity: 0.12 + w * 0.85,
            amp: 0.006,
            segments: 26,
            seed: i * 7 + j + 11,
          });
          mesh.userData.edge = { i, j, w, head, baseOpacity: 0.12 + w * 0.85 };
          edgeGroup.add(mesh);
          edges.push(mesh);

          if (i !== j && w > maxW.v) maxW = { v: w, i, j };

          if (w > 0.12) {
            const sph = new THREE.Mesh(
              new THREE.SphereGeometry(state.multi ? 0.024 : 0.03, 8, 6),
              new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }),
            );
            sph.userData.edge = { curve: new THREE.CatmullRomCurve3(pts), speed: 0.18 + w * 0.55, offset: Math.random(), i };
            particleGroup.add(sph);
            particles.push(sph);
          }
        });
      });
    });

    return maxW;
  }

  /* ---------------- 阶段 ---------------- */
  const PHASES = [
    { t: '① 打分：score = Q·Kᵀ / √d', f: 0.32 },
    { t: '② softmax：每个词分到一份注意力，总和为 1', f: 0.62 },
    { t: '③ 加权求和：按权重把 V 搬回自己', f: 1.0 },
  ];

  function applyPhase() {
    const p = PHASES[state.phase];
    phaseLabel.userData.el.textContent = p.t;
    edges.forEach((e) => {
      const base = e.userData.edge.baseOpacity;
      const hoverFade = state.hover == null || state.hover === e.userData.edge.i ? 1 : 0.1;
      e.material.opacity = base * p.f * hoverFade;
    });
    particles.forEach((s) => {
      s.visible = state.phase === 2;
    });
  }

  /* ---------------- 悬停提示 ---------------- */
  function updateHover() {
    const hit = stage.pick(cards);
    const id = hit ? hit.id : null;
    if (id !== state.hover) {
      state.hover = id;
      applyPhase();
      cards.forEach((c, i) => {
        const on = i === id;
        c.scale.setScalar(on ? 1.07 : 1);
      });
    }
    const showId = state.pinned ?? state.hover;
    if (showId == null) {
      hoverEl.classList.remove('show');
      return;
    }
    const head = HEADS.find((x) => x.id === state.head) || HEADS[0];
    const W = weights(head, state.temp, state.causal);
    const row = W[showId];
    const top = row
      .map((w, j) => ({ w, j }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 3);

    hoverEl.innerHTML = `
      <div class="h-title">「${TOKENS[showId]}」的注意力 · ${head.short}</div>
      ${top
        .map(
          (t) => `
        <div class="h-row">
          <span style="width:26px">→ ${TOKENS[t.j]}</span>
          <span class="h-bar" style="width:${Math.max(3, t.w * 74)}px;background:${'#' + head.color.toString(16)}"></span>
          <span class="h-val">${t.w.toFixed(2)}</span>
        </div>`,
        )
        .join('')}
      <div class="h-note">点击可钉住 · 再点一次取消</div>`;

    const v = new THREE.Vector3(...layout[showId].toArray()).project(stage.camera);
    const rect = stage.renderer.domElement.getBoundingClientRect();
    const px = (v.x * 0.5 + 0.5) * rect.width;
    const py = (-v.y * 0.5 + 0.5) * rect.height;
    const flip = px > rect.width * 0.6;
    hoverEl.style.left = `${flip ? px - 205 : px + 24}px`;
    hoverEl.style.top = `${Math.max(10, py - 56)}px`;
    hoverEl.classList.add('show');
  }

  stage.renderer.domElement.addEventListener('click', () => {
    state.pinned = state.hover;
  });

  /* ---------------- 控件 ---------------- */
  controls.seg('head', {
    label: '注意力头',
    options: HEADS.map((x) => ({ v: x.id, label: x.short })),
    value: state.head,
    onChange: (v) => {
      state.head = v;
      refresh();
    },
  });
  // 允许在多头与单头之间切换：双击头切换按钮太隐蔽，单独一个开关
  const multiBtn = h('button', { class: 'pill' }, '多头叠加');
  multiBtn.addEventListener('click', () => {
    state.multi = !state.multi;
    multiBtn.classList.toggle('on', state.multi);
    refresh();
  });
  controls.group(null, multiBtn);

  controls.range('temp', {
    label: '温度 T',
    min: 0.3,
    max: 2.4,
    step: 0.05,
    value: state.temp,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.temp = v;
      refresh(false);
      scheduleEdgeRebuild();
    },
  });

  controls.toggle('mask', {
    label: 'causal mask',
    value: state.causal,
    onChange: (v) => {
      state.causal = v;
      refresh();
    },
  });

  const playBtn = h('button', { class: 'btn tiny' }, '⏸ 暂停');
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
  });
  controls.group(null, playBtn);

  controls.readout('max', { label: '最强注意力' });
  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/attnDetail') });

  /* ---------------- 刷新 ---------------- */
  function headInfo() {
    const head = HEADS.find((x) => x.id === state.head) || HEADS[0];
    headLabel.userData.el.textContent = state.multi ? '多头叠加：三种颜色 = 三个子空间' : head.desc;

    renderLegend(legend, [
      { color: '#bf4327', label: '头 1 · 指代' },
      { color: '#2f5b8f', label: '头 2 · 局部' },
      { color: '#3d7a52', label: '头 3 · 句法' },
      { color: '#bf4327', dash: true, label: '线宽 = 权重（行内和 = 1）' },
    ]);
    return head;
  }

  let lastMax = null;
  function refresh(rebuild = true) {
    const head = headInfo();
    if (rebuild) lastMax = buildEdges();
    if (lastMax) {
      const { v, i, j } = lastMax;
      controls.text('max', `「${TOKENS[i]}」→「${TOKENS[j]}」 ${v.toFixed(2)}`);
    }
    applyPhase();
  }

  /* 温度拖动时限制重建频率 */
  let scheduled = false;
  function scheduleEdgeRebuild() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      lastMax = buildEdges();
      applyPhase();
      if (lastMax) {
        const { v, i, j } = lastMax;
        controls.text('max', `「${TOKENS[i]}」→「${TOKENS[j]}」 ${v.toFixed(2)}`);
      }
    }, 110);
  }

  refresh();

  /* ---------------- 帧循环 ---------------- */
  let t = 0;
  const off = stage.onFrame((dt) => {
    t += dt;

    // 卡片轻微起伏
    cards.forEach((c, i) => {
      c.position.y = CARD_Y + Math.sin(t * 0.9 + i * 0.7) * 0.018;
    });

    // 阶段自动推进
    if (state.playing) {
      state._phaseT = (state._phaseT || 0) + dt;
      if (state._phaseT > 3.6) {
        state._phaseT = 0;
        state.phase = (state.phase + 1) % 3;
        applyPhase();
      }
    }

    // 粒子沿弧线流动
    if (state.phase === 2) {
      particles.forEach((s) => {
        const e = s.userData.edge;
        const tt = (t * e.speed + e.offset) % 1;
        const p = e.curve.getPoint(tt);
        s.position.copy(p);
        const fade = state.hover == null || state.hover === e.i ? 1 : 0.12;
        s.material.opacity = (0.35 + Math.sin(tt * Math.PI) * 0.6) * fade;
      });
    }

    updateHover();
  });

  return () => {
    off();
    clearEdges();
    cards.forEach((c) => c.scale.setScalar(1));
  };
}

export const meta = { id: 'attention', label: 'Self-Attention' };
