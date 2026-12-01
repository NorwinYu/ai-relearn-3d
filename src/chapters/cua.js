import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { mode: 'tree', step: 0, scroll: false };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    if (state.mode === 'shot') {
      const g = new THREE.Group();
      g.position.set(-1.6, 1.4, 0);
      g.add(paperCard(4.6, 2.4, { color: 0xf7f1e2 }));
      g.add(makeLabel('截图（像素）', { className: 'year', position: new THREE.Vector3(0, 1.0, 0.04) }));
      const shift = state.scroll ? -0.45 : 0;
      ['搜索框', '商品列表', '加购按钮', '结算'].forEach((t, i) => {
        const b = new THREE.Group();
        b.position.set(-1.2 + (i % 2) * 2.3, 0.45 - Math.floor(i / 2) * 0.8 + shift, 0.03);
        b.add(paperCard(1.8, 0.5, { color: C.paper }));
        b.add(makeLabel(t, { position: new THREE.Vector3(0, 0, 0.04) }));
        g.add(b);
      });
      if (state.scroll) {
        const cross = new THREE.Group();
        cross.position.set(-1.2, 0.45, 0.05);
        const cm = new THREE.MeshBasicMaterial({ color: C.red });
        cross.add(new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.5), cm));
        cross.add(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.02), cm));
        cross.add(makeLabel('旧坐标', { className: 'note', position: new THREE.Vector3(0.35, 0.2, 0.01) }));
        g.add(cross);
      }
      group.add(g);
      group.add(makeLabel(
        state.scroll ? '页面滚动后，旧坐标指向了别的元素' : '模型只看得到像素，坐标要自己猜',
        { className: 'year', position: new THREE.Vector3(-1.6, 0.0, 0) },
      ));
    } else {
      const g = new THREE.Group();
      g.position.set(-1.6, 1.4, 0);
      g.add(paperCard(4.6, 2.4, { color: 0xf7f1e2 }));
      g.add(makeLabel('无障碍树（结构）', { className: 'year', position: new THREE.Vector3(0, 1.0, 0.04) }));
      ['window', ' ├ searchbox "搜索"', ' ├ list "商品"', ' │  └ button "加购"', ' └ button "结算"'].forEach((t, i) => {
        const lb = makeLabel(t, { position: new THREE.Vector3(-1.9, 0.55 - i * 0.36, 0.04) });
        lb.userData.el.style.fontSize = '9px';
        lb.userData.el.style.fontFamily = 'monospace';
        lb.center.set(0, 0.5);
        g.add(lb);
      });
      group.add(g);
      group.add(makeLabel('每个节点有角色、名字、可点击性，token 少得多', { className: 'year', position: new THREE.Vector3(-1.6, 0.0, 0) }));
    }

    const failed = state.mode === 'shot' && state.scroll && state.step >= 2;
    const steps = ['观察', '定位', '动作', '校验'];
    steps.forEach((s, i) => {
      const g = new THREE.Group();
      g.position.set(2.4, 1.6 - i * 0.7, 0);
      const color = failed && i >= 2 ? 0xf3d3c9 : i === state.step ? 0xf6e6b8 : C.paper;
      g.add(paperCard(1.5, 0.45, { color }));
      g.add(makeLabel(s, { position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(g);
    });

    const tokens = state.mode === 'shot' ? 1500 : 220;
    note.userData.el.textContent = state.mode === 'shot'
      ? state.scroll
        ? '页面滚动 200px：旧坐标点到列表标题，加购失败——坐标定位必须每步重新截图/校准'
        : `截图模式：每步约 ${tokens} token，坐标点击易受分辨率/滚动影响`
      : state.scroll
        ? '无障碍树按角色+名字定位，页面滚动不影响；但覆盖不全、依赖可访问性实现'
        : `无障碍树模式：每步约 ${tokens} token，按角色+名字定位，稳定但覆盖不全`;
    controls.text('tok', `${tokens}`);
    controls.text('step', steps[state.step]);
    controls.set('mode', state.mode);
  }

  controls.seg('mode', {
    label: '观察方式',
    options: [{ v: 'tree', label: '无障碍树' }, { v: 'shot', label: '截图' }],
    value: 'tree',
    onChange: (v) => { state.mode = v; draw(); },
  });
  controls.toggle('scroll', {
    label: '页面滚动 200px', value: false,
    onChange: (v) => { state.scroll = v; draw(); },
  });
  controls.button({ label: '下一步', onClick: () => { state.step = (state.step + 1) % 4; draw(); } });
  controls.readout('tok', { label: '每步 token' });
  controls.readout('step', { label: '阶段' });

  renderLegend(legend, [
    { color: '#dfe7f1', dot: true, label: '结构化定位' },
    { color: '#f6e6b8', dot: true, label: '当前阶段' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'cua', label: 'CUA' };
