import * as THREE from 'three';
import { C, paperCard, sketchCurve, makeLabel, arrowLine } from './sketch.js';

/* 论文式结构图的小工具：盒子、连线、形状标注、×N 分组 */

const KIND = {
  data: { color: 0xf7f0dd, ink: C.ink },
  op: { color: 0xdfe7f1, ink: C.blue },
  norm: { color: 0xf3ead3, ink: 0x8a6a1f },
  act: { color: 0xdfe9dc, ink: C.green },
  attn: { color: 0xe8dff0, ink: C.violet },
  out: { color: 0xf6e6b8, ink: C.ink },
  add: { color: 0xfbf7ec, ink: C.ink },
  red: { color: 0xf3d3c9, ink: C.red },
};

export function createBoard(stage) {
  const root = new THREE.Group();
  stage.root.add(root);
  const nodes = new Map();

  function anchor(n, side) {
    switch (side) {
      case 'l':
        return new THREE.Vector3(n.x - n.w / 2, n.y, 0.02);
      case 't':
        return new THREE.Vector3(n.x, n.y + n.h / 2, 0.02);
      case 'b':
        return new THREE.Vector3(n.x, n.y - n.h / 2, 0.02);
      default:
        return new THREE.Vector3(n.x + n.w / 2, n.y, 0.02);
    }
  }

  const api = {
    root,

    box(key, opts = {}) {
      const {
        x = 0, y = 0, w = 1.2, h = 0.62, title = '', sub = '', shape = '',
        kind = 'data', color, dashed = false, titleSize = 12.5, subSize = 9.5, radius = 0.05, shapeSide = 'below',
      } = opts;
      const k = KIND[kind] || KIND.data;
      const g = new THREE.Group();
      g.position.set(x, y, 0);

      const card = paperCard(w, h, { color: color ?? k.color, radius });
      g.add(card);

      if (dashed) {
        const pts = [];
        const hw = w / 2, hh = h / 2;
        const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]];
        for (let c = 0; c < 4; c++) {
          for (let i = 0; i < 6; i++) {
            const [x0, y0] = corners[c];
            const [x1, y1] = corners[c + 1];
            pts.push(new THREE.Vector3(x0 + (x1 - x0) * (i / 6), y0 + (y1 - y0) * (i / 6), 0.01));
          }
        }
        g.add(sketchCurve(pts.concat([pts[0]]), { color: C.ink, radius: 0.007, opacity: 0.55, amp: 0.003, segments: 50 }));
      }

      if (title) {
        const t = makeLabel(title, { position: new THREE.Vector3(0, sub ? 0.11 : 0, 0.03) });
        t.userData.el.style.fontSize = `${titleSize}px`;
        t.userData.el.style.color = `#${k.ink.toString(16).padStart(6, '0')}`;
        g.add(t);
      }
      if (sub) {
        const s = makeLabel(sub, { position: new THREE.Vector3(0, -0.13, 0.03) });
        s.userData.el.style.fontSize = `${subSize}px`;
        s.userData.el.style.color = 'rgba(43,39,35,.62)';
        g.add(s);
      }
      if (shape) {
        const pos = shapeSide === 'right'
          ? new THREE.Vector3(w / 2 + 0.5, 0, 0.03)
          : new THREE.Vector3(0, -h / 2 - 0.17, 0.03);
        const sh = makeLabel(shape, { className: 'year', position: pos });
        sh.userData.el.style.fontSize = '9.5px';
        if (shapeSide === 'right') sh.userData.el.style.color = 'rgba(43,39,35,.55)';
        g.add(sh);
      }

      root.add(g);
      nodes.set(key, { x, y, w, h, group: g });
      return g;
    },

    link(from, to, opts = {}) {
      const {
        fromSide = 'r', toSide = 'l', label = '', color = C.ink, dashed = false,
        bow = 0, opacity = 0.6, radius = 0.009, head = 0.06, labelOffset = [0, 0.14],
      } = opts;
      const a = nodes.get(from);
      const b = nodes.get(to);
      if (!a || !b) return null;
      const p0 = anchor(a, fromSide);
      const p1 = anchor(b, toSide);
      const g = new THREE.Group();
      g.add(arrowLine(p0, p1, { color, radius, opacity, head, bow, dashed }));
      if (label) {
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const lb = makeLabel(label, {
          className: 'year',
          position: mid.add(new THREE.Vector3(labelOffset[0], labelOffset[1], 0.02)),
        });
        lb.userData.el.style.fontSize = '9px';
        lb.userData.el.style.background = 'rgba(251,247,236,.85)';
        lb.userData.el.style.padding = '0 2px';
        g.add(lb);
      }
      root.add(g);
      return g;
    },

    /** 旁路连线（残差、skip），自带直角走线 */
    skip(from, to, opts = {}) {
      const { side = 'l', color = C.ink, label = '', opacity = 0.55, offset = 0 } = opts;
      const a = nodes.get(from);
      const b = nodes.get(to);
      if (!a || !b) return null;

      let pts;
      if (side === 'b') {
        const yy = Math.min(a.y - a.h / 2, b.y - b.h / 2) - 0.42;
        pts = [
          new THREE.Vector3(a.x, a.y - a.h / 2, 0.01),
          new THREE.Vector3(a.x, yy, 0.01),
          new THREE.Vector3(b.x, yy, 0.01),
          new THREE.Vector3(b.x, b.y - b.h / 2, 0.01),
        ];
      } else {
        const sign = side === 'l' ? -1 : 1;
        const x = (sign === -1
          ? Math.min(a.x - a.w / 2, b.x - b.w / 2) - 0.45
          : Math.max(a.x + a.w / 2, b.x + b.w / 2) + 0.45) + sign * offset;
        pts = [
          new THREE.Vector3(a.x + sign * a.w / 2, a.y, 0.01),
          new THREE.Vector3(x, a.y, 0.01),
          new THREE.Vector3(x, b.y, 0.01),
          new THREE.Vector3(b.x + sign * b.w / 2, b.y, 0.01),
        ];
      }
      const g = new THREE.Group();
      g.add(sketchCurve(pts, { color, radius: 0.008, opacity, amp: 0.003, segments: 40 }));
      const tip = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.14, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacity + 0.2 }),
      );
      cone.position.copy(tip);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(prev).normalize());
      g.add(cone);
      if (label) {
        const mid = new THREE.Vector3(pts[1].x, (pts[1].y + pts[2].y) / 2, 0.02);
        const lb = makeLabel(label, { className: 'year', position: mid });
        lb.userData.el.style.fontSize = '9px';
        g.add(lb);
      }
      root.add(g);
      return g;
    },

    frame({ x = 0, y = 0, w = 2, h = 1, label = '', dashed = true, color = C.ink, opacity = 0.3 }) {
      const pts = [];
      const hw = w / 2, hh = h / 2;
      const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]];
      for (let c = 0; c < 4; c++) {
        for (let i = 0; i < 8; i++) {
          const [x0, y0] = corners[c];
          const [x1, y1] = corners[c + 1];
          pts.push(new THREE.Vector3(x + x0 + (x1 - x0) * (i / 8), y + y0 + (y1 - y0) * (i / 8), 0));
        }
      }
      root.add(sketchCurve(pts.concat([pts[0]]), {
        color, radius: 0.008, opacity, dashed, dashScale: 0.9, amp: 0.003, segments: 70,
      }));
      if (label) {
        const lb = makeLabel(label, { className: 'note', position: new THREE.Vector3(x + w / 2 - 0.1, y - h / 2 - 0.22, 0) });
        lb.userData.el.style.fontSize = '10.5px';
        root.add(lb);
      }
    },

    note(x, y, text, opts = {}) {
      const { className = 'note', size = 10.5, color = '', z = 0.03 } = opts;
      const lb = makeLabel(text, { className, position: new THREE.Vector3(x, y, z) });
      lb.userData.el.style.fontSize = `${size}px`;
      if (color) lb.userData.el.style.color = color;
      root.add(lb);
      return lb;
    },

    clear() {
      while (root.children.length) {
        const c = root.children[0];
        root.remove(c);
        c.traverse?.((o) => {
          o.geometry?.dispose?.();
          o.material?.dispose?.();
          if (o.isCSS2DObject && o.userData.el) o.userData.el.remove();
        });
      }
      nodes.clear();
    },

    dispose() {
      api.clear();
      stage.root.remove(root);
    },
  };

  return api;
}
