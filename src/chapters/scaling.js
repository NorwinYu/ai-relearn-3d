import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject, ease, lerp } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* ------------------------------------------------------------------
   损失地形：L(N,D) = E + A/N^α + B/D^β   （Chinchilla 形式）
   横轴 log10 参数量，纵轴（深度方向）log10 token 数，高度 = loss
   ------------------------------------------------------------------ */
const E = 1.69;
const A = 406.4;
const B = 410.7;
const ALPHA = 0.34;
const BETA = 0.28;

const N_MIN = 8.5, N_MAX = 12.5;
const D_MIN = 9.5, D_MAX = 13.5;
const XS = 6.0, ZS = 4.4;

const loss = (ln, ld) => E + A / Math.pow(10, ln * ALPHA) + B / Math.pow(10, ld * BETA);

/* 固定算力 C=6ND 下的解析最优解（拉格朗日） */
const OPT_K = (ALPHA * A) / (BETA * B);
function optimum(Cv) {
  const n = Math.pow(OPT_K * Math.pow(Cv / 6, BETA), 1 / (ALPHA + BETA));
  return { n, d: Cv / (6 * n) };
}
const height = (L) => Math.max(0, (L - 1.62) * 1.75);
const X = (ln) => ((ln - (N_MIN + N_MAX) / 2) / ((N_MAX - N_MIN) / 2)) * (XS / 2);
const Z = (ld) => ((ld - (D_MIN + D_MAX) / 2) / ((D_MAX - D_MIN) / 2)) * (ZS / 2);
const xToLn = (x) => ((x / (XS / 2)) * ((N_MAX - N_MIN) / 2)) + (N_MIN + N_MAX) / 2;
const zToLd = (z) => ((z / (ZS / 2)) * ((D_MAX - D_MIN) / 2)) + (D_MIN + D_MAX) / 2;

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
const sci = (v) => {
  const e = Math.floor(Math.log10(v));
  const m = v / Math.pow(10, e);
  return `${m.toFixed(1)} × 10${sup(e)}`;
};

export function mount({ stage, controls, legend, hoverEl }) {
  const state = { ln: 9.3, ld: 11.35, dragging: false, tween: null };

  stage.setCamera(new THREE.Vector3(0, 8.4, 7.2), new THREE.Vector3(0, 0.45, 0));

  /* ---------------- 底面网格 ---------------- */
  const root = stage.root;
  const ground = new THREE.Group();
  root.add(ground);

  // 半透明损失曲面
  const seg = 70;
  const surfGeo = new THREE.PlaneGeometry(XS, ZS, seg, seg);
  surfGeo.rotateX(-Math.PI / 2);
  const pos = surfGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const L = loss(xToLn(x), zToLd(z));
    pos.setY(i, height(L));
  }
  surfGeo.computeVertexNormals();
  const surf = new THREE.Mesh(
    surfGeo,
    new THREE.MeshBasicMaterial({ color: C.paperLo, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  ground.add(surf);

  /* ---------------- 等损失线 ---------------- */
  const LEVELS = [1.78, 1.82, 1.87, 1.93, 2.0, 2.1, 2.22, 2.38, 2.6, 2.9];
  LEVELS.forEach((L, li) => {
    const pts = [];
    for (let k = 0; k <= 60; k++) {
      const ln = N_MIN + ((N_MAX - N_MIN) * k) / 60;
      const resid = L - E - A / Math.pow(10, ln * ALPHA);
      if (resid <= 0) continue;
      const D = Math.pow(B / resid, 1 / BETA);
      const ld = Math.log10(D);
      if (ld < D_MIN || ld > D_MAX) continue;
      pts.push(new THREE.Vector3(X(ln), height(L) + 0.005, Z(ld)));
    }
    if (pts.length < 2) return;
    const curve = sketchCurve(pts, {
      color: C.ink,
      radius: 0.008,
      opacity: 0.34,
      amp: 0.006,
      seed: li + 4,
      segments: 60,
    });
    ground.add(curve);

    if (li % 2 === 0) {
      const p = pts[Math.floor(pts.length * 0.72)];
      const lab = makeLabel(`L=${L.toFixed(2)}`, { className: 'year', position: p.clone().add(new THREE.Vector3(0.18, 0.09, 0)) });
      lab.userData.el.style.color = 'rgba(43,39,35,.5)';
      ground.add(lab);
    }
  });

  /* ---------------- 等算力线 ---------------- */
  [1e21, 1e23, 1e25].forEach((Cv, ci) => {
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const ln = N_MIN + ((N_MAX - N_MIN) * k) / 40;
      const ld = Math.log10(Cv / (6 * Math.pow(10, ln)));
      if (ld < D_MIN || ld > D_MAX) continue;
      pts.push(new THREE.Vector3(X(ln), 0.02, Z(ld)));
    }
    if (pts.length < 2) return;
    const line = sketchCurve(pts, { color: C.blue, radius: 0.007, opacity: 0.32, dashed: true, dashScale: 0.7, amp: 0.004, seed: ci + 30 });
    ground.add(line);
    const p = pts[Math.floor(pts.length * 0.3)];
    const lab = makeLabel(`等算力 10${sup(Math.round(Math.log10(Cv)))}`, {
      className: 'year',
      position: p.clone().add(new THREE.Vector3(0, 0.05, -0.22)),
    });
    lab.userData.el.style.color = 'rgba(47,91,143,.75)';
    ground.add(lab);
  });

  /* ---------------- 算力最优轨迹 ---------------- */
  {
    const pts = [];
    for (let k = 0; k <= 90; k++) {
      const lgC = 19 + (7.2 * k) / 90;
      const { n, d } = optimum(Math.pow(10, lgC));
      const ln = Math.log10(n);
      const ld = Math.log10(d);
      if (ln < N_MIN || ln > N_MAX || ld < D_MIN || ld > D_MAX) continue;
      pts.push(new THREE.Vector3(X(ln), height(loss(ln, ld)) + 0.03, Z(ld)));
    }
    if (pts.length > 1) {
      ground.add(sketchCurve(pts, { color: C.red, radius: 0.016, opacity: 0.9, dashed: true, dashScale: 0.9, amp: 0.004, seed: 77 }));
    }
  }

  /* ---------------- 轴 ---------------- */
  const frame = new THREE.Group();
  root.add(frame);
  const corner = (x, z) => new THREE.Vector3(x, 0, z);
  frame.add(sketchCurve([corner(-XS / 2, ZS / 2), corner(XS / 2, ZS / 2)], { color: C.ink, radius: 0.012, opacity: 0.65 }));
  frame.add(sketchCurve([corner(-XS / 2, ZS / 2), corner(-XS / 2, -ZS / 2)], { color: C.ink, radius: 0.012, opacity: 0.65 }));

  for (let ln = 9; ln <= 12; ln++) {
    const x = X(ln);
    const lab = makeLabel(`10${sup(ln)}`, { className: 'year', position: new THREE.Vector3(x, 0.02, ZS / 2 + 0.4) });
    frame.add(lab);
  }
  for (let ld = 10; ld <= 13; ld++) {
    const z = Z(ld);
    const lab = makeLabel(`10${sup(ld)}`, { className: 'year', position: new THREE.Vector3(-XS / 2 - 0.42, 0.02, z) });
    frame.add(lab);
  }
  frame.add(makeLabel('参数量 N →', { className: 'note', position: new THREE.Vector3(XS / 2 - 0.9, 0.02, ZS / 2 + 0.85) }));

  frame.add(makeLabel('高度 = 损失 loss（越低越好）', { className: 'note', position: new THREE.Vector3(0, 2.72, -ZS / 2 - 0.1) }));

  /* ---------------- 小球 ---------------- */
  const ball = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshLambertMaterial({ color: C.red }));
  ball.add(sphere);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.17, 0.2, 32),
    new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.24;
  ball.add(halo);
  root.add(ball);

  const ballLabel = makeLabel('你的模型', { className: 'note', position: new THREE.Vector3(0, 0.32, 0) });
  ball.add(ballLabel);

  /* ---------------- 状态 ---------------- */
  function place() {
    const L = loss(state.ln, state.ld);
    const y = height(L);
    state.baseY = y + 0.12;
    ball.position.set(X(state.ln), state.baseY, Z(state.ld));
    halo.position.y = -y - 0.12 + 0.02;

    const n = Math.pow(10, state.ln);
    const d = Math.pow(10, state.ld);
    controls.text('loss', L.toFixed(3));
    controls.text('compute', sci(6 * n * d));
    controls.text('ratio', (d / n).toFixed(1));
    controls.set('n', state.ln);
    controls.set('d', state.ld);

    // 同算力最优点的损失
    const Cv = 6 * n * d;
    const opt = optimum(Cv);
    const lnOpt = Math.log10(opt.n);
    const ldOpt = Math.log10(opt.d);
    if (lnOpt > N_MIN && lnOpt < N_MAX && ldOpt > D_MIN && ldOpt < D_MAX) {
      const lOpt = loss(lnOpt, ldOpt);
      controls.text('gap', `${(((L - lOpt) / lOpt) * 100).toFixed(1)}%`);
    } else {
      controls.text('gap', '—');
    }
  }

  /* ---------------- 拖拽小球 ---------------- */
  const el = stage.renderer.domElement;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function setFromEvent(ev) {
    const rect = el.getBoundingClientRect();
    ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, stage.camera);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, p)) return;
    state.ln = Math.min(N_MAX, Math.max(N_MIN, xToLn(p.x)));
    state.ld = Math.min(D_MAX, Math.max(D_MIN, zToLd(p.z)));
    state.tween = null;
    place();
  }

  el.addEventListener(
    'pointerdown',
    (ev) => {
      const rect = el.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ndc, stage.camera);
      const hit = ray.intersectObject(sphere, true);
      if (hit.length) {
        state.dragging = true;
        stage.controls.enabled = false;
        el.style.cursor = 'grabbing';
        ev.stopPropagation();
        ev.preventDefault();
      }
    },
    true,
  );
  const onPointerMove = (ev) => {
    if (!state.dragging) return;
    setFromEvent(ev);
  };
  const onUp = () => {
    if (!state.dragging) return;
    state.dragging = false;
    stage.controls.enabled = true;
    el.style.cursor = '';
    hoverEl.classList.remove('show');
  };
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onUp);

  /* ---------------- 控件 ---------------- */
  controls.range('n', {
    label: 'log₁₀ N',
    min: N_MIN,
    max: N_MAX,
    step: 0.01,
    value: state.ln,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.ln = v;
      state.tween = null;
      place();
    },
  });
  controls.range('d', {
    label: 'log₁₀ D',
    min: D_MIN,
    max: D_MAX,
    step: 0.01,
    value: state.ld,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.ld = v;
      state.tween = null;
      place();
    },
  });
  controls.readout('loss', { label: 'loss' });
  controls.readout('compute', { label: '训练算力' });
  controls.readout('ratio', { label: 'D/N' });
  controls.readout('gap', { label: '距最优' });

  controls.button({
    label: '跳到算力最优',
    solid: true,
    onClick: () => {
      const Cv = 6 * Math.pow(10, state.ln) * Math.pow(10, state.ld);
      const opt = optimum(Cv);
      const nOpt = Math.min(Math.pow(10, N_MAX), Math.max(Math.pow(10, N_MIN), opt.n));
      const dOpt = Math.min(Math.pow(10, D_MAX), Math.max(Math.pow(10, D_MIN), opt.d));
      state.tween = {
        t: 0,
        dur: 0.9,
        from: { ln: state.ln, ld: state.ld },
        to: { ln: Math.log10(nOpt), ld: Math.log10(dOpt) },
      };
    },
  });

  renderLegend(legend, [
    { color: '#bf4327', dash: true, label: '最优轨迹 N∝C^0.45, D∝C^0.55' },
    { color: '#2f5b8f', dash: true, label: '等算力线 C=6ND' },
    { color: '#2b2723', label: '等损失线 · 横向 N，纵深 D' },
    { color: '#bf4327', dot: true, label: '你的模型（可拖）' },
  ]);

  place();

  const off = stage.onFrame((dt) => {
    if (state.tween) {
      const tw = state.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = ease.inOutCubic(tw.t);
      state.ln = lerp(tw.from.ln, tw.to.ln, k);
      state.ld = lerp(tw.from.ld, tw.to.ld, k);
      place();
      if (tw.t >= 1) state.tween = null;
    }
    ball.position.y = (state.baseY ?? 0.2) + Math.sin(performance.now() / 700) * 0.02;
    halo.material.opacity = 0.35 + Math.sin(performance.now() / 420) * 0.15;
  });

  return () => {
    off();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onUp);
    disposeObject(ground);
    disposeObject(frame);
    sphere.geometry.dispose();
    sphere.material.dispose();
  };
}

export const meta = { id: 'scaling', label: 'Scaling Law' };
