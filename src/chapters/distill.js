import * as THREE from 'three';
import { C, makeLabel, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 知识蒸馏：老师的原始 logits 固定，拖动温度看分布如何被展平、负标签如何浮出来。 */

const CLASSES = ['猫', '狗', '狼', '汽车', '飞机'];
const LOGITS = [4.0, 2.0, 1.2, 0.4, -0.8];
const BAR_MAX = 3.0;

function softmax(z, T) {
  const scaled = z.map((v) => v / T);
  const m = Math.max(...scaled);
  const e = scaled.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

function entropy(p) {
  return -p.reduce((a, v) => a + (v > 0 ? v * Math.log(v) : 0), 0);
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.3, 9.4), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { T: 1 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.1, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const p = softmax(LOGITS, state.T);

    p.forEach((prob, i) => {
      const x = -2.4 + i * 1.2;
      const h = Math.max(0.03, prob * BAR_MAX);
      const color = i === 0 ? C.green : i === 1 ? 0x9fb98a : i === 4 ? 0xe8cfc2 : 0xcfc6b0;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, h),
        new THREE.MeshBasicMaterial({ color }),
      );
      m.position.set(x, h / 2, 0.02);
      group.add(m);

      group.add(
        makeLabel(`${(prob * 100).toFixed(1)}%`, {
          className: 'year',
          position: new THREE.Vector3(x, h + 0.2, 0.05),
        }),
      );
      group.add(makeLabel(CLASSES[i], { position: new THREE.Vector3(x, -0.22, 0.05) }));
    });

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 0.02),
      new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.22 }),
    );
    floor.position.set(0, 0, 0);
    group.add(floor);

    const H = entropy(p);
    note.userData.el.textContent =
      `T = ${state.T.toFixed(1)} │ 最大类 ${(p[0] * 100).toFixed(1)}% │ 熵 ${H.toFixed(2)} nats` +
      (state.T > 2 ? ' │ 负标签已浮出：这正是「暗知识」' : ' │ 分布尖锐，负标签几乎不带信息');

    controls.text('pmax', `${(p[0] * 100).toFixed(1)}%`);
    controls.text('ent', H.toFixed(2));
    controls.text('tail', `${(p[3] * 100 + p[4] * 100).toFixed(2)}%`);
  }

  controls.range('temp', {
    label: '温度 T',
    min: 1,
    max: 10,
    step: 0.5,
    value: 1,
    fmt: (v) => `T=${v.toFixed(1)}`,
    onInput: (v) => {
      state.T = v;
      draw();
    },
  });
  controls.readout('pmax', { label: '最大类概率' });
  controls.readout('ent', { label: '分布熵' });
  controls.readout('tail', { label: '错类概率(汽车+飞机)' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '正确类（猫）' },
    { color: '#9fb98a', dot: true, label: '最接近的类（狗）' },
    { color: '#e8cfc2', dot: true, label: '明显无关的类' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'distill', label: 'Knowledge distillation' };
