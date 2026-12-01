import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/* 墨色系：与 CSS 变量保持一致 */
export const C = {
  ink: 0x2b2723,
  red: 0xbf4327,
  blue: 0x2f5b8f,
  green: 0x3d7a52,
  yellow: 0xf0cf68,
  violet: 0x6b4a8f,
  paper: 0xfbf7ec,
  paperLo: 0xece2cc,
  faint: 0x8a7f6c,
};

/* ------------------------------------------------------------------
   手绘感：给点列加低频抖动
   ------------------------------------------------------------------ */
export function jitter(points, amp = 0.012, seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return points.map((p, i) => {
    const a = amp * (i === 0 || i === points.length - 1 ? 0.35 : 1);
    return new THREE.Vector3(p.x + (rnd() - 0.5) * a, p.y + (rnd() - 0.5) * a, p.z + (rnd() - 0.5) * a);
  });
}

/* 一条手绘曲线（管状，带轻微抖动） */
export function sketchCurve(points, {
  color = C.ink,
  radius = 0.012,
  segments = null,
  amp = 0.01,
  opacity = 1,
  closed = false,
  dashed = false,
  dashScale = 1,
  seed = 3,
} = {}) {
  const pts = jitter(points.map((p) => p.clone()), amp, seed);
  const curve = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.35);
  const seg = segments ?? Math.max(24, Math.round(curve.getLength() * 26));
  const geo = new THREE.TubeGeometry(curve, seg, radius, 5, closed);

  geo.dispose();

  if (dashed) {
    const len = curve.getLength();
    const dash = 0.085 * dashScale;
    const gap = 0.07 * dashScale;
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    const count = Math.max(1, Math.floor(len / (dash + gap)));
    for (let i = 0; i < count; i++) {
      const t0 = (i * (dash + gap)) / len;
      const t1 = Math.min(1, (i * (dash + gap) + dash) / len);
      const subPts = [];
      const n = 6;
      for (let k = 0; k <= n; k++) subPts.push(curve.getPoint(t0 + ((t1 - t0) * k) / n));
      const g2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(subPts), 8, radius, 4, false);
      group.add(new THREE.Mesh(g2, mat));
    }
    return group;
  }

  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.curve = curve;
  return mesh;
}

/* 两点之间向上拱起的弧线（注意力连线） */
export function arcBetween(a, b, lift = 0.5, bend = 0.18) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(bend * dir.length());
  mid.add(side).add(new THREE.Vector3(0, lift + dir.length() * 0.12, 0));
  const c = new THREE.CatmullRomCurve3([a.clone(), mid, b.clone()]);
  return c.getPoints(18);
}

export function straightPoints(a, b, n = 2) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(a.clone().lerp(b, i / n));
  return pts;
}

/* ------------------------------------------------------------------
   纸片 / 卡片
   ------------------------------------------------------------------ */
export function paperCard(w, h, { color = C.paper, ink = true, opacity = 1, radius = 0.04 } = {}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  g.add(mesh);

  if (ink) {
    const pts = shape.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y, 0.001));
    const outline = sketchCurve(pts, { color: C.ink, radius: 0.008, closed: true, amp: 0.006, segments: 60 });
    g.add(outline);
  }
  return g;
}

/* 带墨边的小球 */
export function inkedSphere(r, color, { seg = 20 } = {}) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)),
    new THREE.MeshLambertMaterial({ color }),
  );
  g.add(m);
  return g;
}

export function ringGeometryLine(radius, { color = C.ink, opacity = 0.35, radiusTube = 0.006 } = {}) {
  const pts = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return sketchCurve(pts, { color, radius: radiusTube, opacity, closed: true, amp: 0.004, segments: 90 });
}

/* ------------------------------------------------------------------
   文字标签（跟随三维位置）
   ------------------------------------------------------------------ */
export function makeLabel(html, { className = '', position = new THREE.Vector3(), sub = '' } = {}) {
  const el = document.createElement('div');
  el.className = `label-3d ${className}`.trim();
  el.innerHTML = html + (sub ? `<span class="sub">${sub}</span>` : '');
  const obj = new CSS2DObject(el);
  obj.position.copy(position);
  obj.center.set(0.5, 0.5);
  obj.userData.el = el;
  return obj;
}

export function makeYearLabel(text, position) {
  return makeLabel(text, { className: 'year', position });
}

/* ------------------------------------------------------------------
   缓动
   ------------------------------------------------------------------ */
export const ease = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  outElastic: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function disposeObject(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => m.dispose?.());
    }
    if (o.isCSS2DObject && o.userData.el) o.userData.el.remove();
  });
}

/* 带箭头的直线/弧线，供各场景复用 */
export function arrowLine(a, b, { color = C.ink, radius = 0.011, head = 0.075, opacity = 1, bow = 0, dashed = false } = {}) {
  const g = new THREE.Group();
  let pts;
  if (bow !== 0) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a);
    const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize().multiplyScalar(bow);
    pts = new THREE.CatmullRomCurve3([a.clone(), mid.add(perp), b.clone()]).getPoints(24);
  } else {
    pts = [a.clone(), b.clone()];
  }
  g.add(sketchCurve(pts, { color, radius, opacity, dashed, dashScale: 0.7, amp: 0.004, segments: pts.length * 6 }));

  const tip = pts[pts.length - 1];
  const prev = pts[Math.max(0, pts.length - 3)];
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(head, head * 2.4, 8),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
  );
  cone.position.copy(tip);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(prev).normalize());
  g.add(cone);
  return g;
}
