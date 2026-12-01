import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, ringGeometryLine } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 未施工章节的占位图纸：保持手绘风格，不假装有交互 */
export function mount({ stage, legend, chapter }) {
  stage.setCamera(new THREE.Vector3(0, 2.4, 8.6), new THREE.Vector3(0, 0.6, 0));
  stage.setAutoRotate(0.25);

  const root = stage.root;

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.95, 0),
    new THREE.MeshBasicMaterial({ color: C.ink, wireframe: true, transparent: true, opacity: 0.13 }),
  );
  wire.position.set(0, 0.9, -2.6);
  root.add(wire);

  root.add(ringGeometryLine(2.15, { color: C.ink, opacity: 0.12, radiusTube: 0.005 }));

  const card = new THREE.Group();
  card.position.set(0, 0.85, 0.3);
  const sheet = paperCard(3.0, 1.5, { color: C.paper });
  card.add(sheet);
  root.add(card);

  const title = makeLabel(chapter.title, { position: new THREE.Vector3(0, 0.33, 0.05) });
  title.userData.el.style.fontSize = '17px';
  card.add(title);

  const sub = makeLabel('这一章的 3D 图纸还在施工', { position: new THREE.Vector3(0, 0.0, 0.05) });
  sub.userData.el.style.fontSize = '12px';
  sub.userData.el.style.color = 'var(--ink-soft)';
  card.add(sub);

  const hint = makeLabel('右侧讲解 / 伪代码 / 自测已就绪', {
    className: 'note',
    position: new THREE.Vector3(0, -0.33, 0.05),
  });
  card.add(hint);

  root.add(
    makeLabel('占位 · 施工中', {
      className: 'note',
      position: new THREE.Vector3(2.0, -0.42, 0.4),
    }),
  );

  renderLegend(legend, [{ color: '#2b2723', dot: true, label: '占位图纸：交互施工中' }]);

  return () => {};
}

export const meta = { id: 'placeholder', label: 'WIP' };
