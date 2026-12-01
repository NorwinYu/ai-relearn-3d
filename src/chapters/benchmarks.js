import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const STAGES = ['Issue', '仓库/环境', '动作 / Patch', '测试校验', '判定'];

const DATA = {
  swe: {
    name: 'SWE-bench Verified',
    active: true,
    details: [
      'read_csv 读空文件时抛 IndexError\n期望：返回空 DataFrame',
      'pandas-dev/pandas @ 2.2.1\n固定 commit，防止看到未来代码',
      '- if len(data) == 0:\n-     raise IndexError\n+ if len(data) == 0:\n+     return DataFrame()',
      'FAIL_TO_PASS: test_empty_csv ✓\nPASS_TO_PASS: 12 项 ✓',
      'resolved：13/13 通过\n% resolved = 通过任务 / 总任务',
    ],
    resolved: '13/13',
  },
  webarena: {
    name: 'WebArena',
    active: false,
    details: [
      '在购物站把 3 件商品加入购物车并结算',
      '自建站，固定初始状态\n同一任务可重放',
      'click(#search) → type("SSD") →\nclick(.add) ×3 → click(#checkout)',
      '完成率 1/1\n页面状态断言 ✓',
      'resolved：1/1\n看任务成功率与步数',
    ],
    resolved: '1/1',
  },
  gaia: {
    name: 'GAIA',
    active: false,
    details: [
      '根据三份文档算出某地区人口密度',
      'GAIA level 2\n需要搜索 + 读文件 + 计算',
      'search → read PDF → calculator\n最终答案 "412.7"',
      '精确匹配 ✓\n（规则抽取 + 人工复核）',
      'resolved：1/1\n准确率对抽取规则很敏感',
    ],
    resolved: '1/1',
  },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { bench: 'swe', step: 0, running: false, t: 0 };

  const group = new THREE.Group();
  root.add(group);

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.15, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const d = DATA[state.bench];

    STAGES.forEach((s, i) => {
      const x = -2.85 + i * 1.42;
      const active = i === state.step;
      const g = new THREE.Group();
      g.position.set(x, 1.75, 0);
      g.add(paperCard(1.3, 0.5, { color: active ? 0xf6e6b8 : C.paper }));
      const lb = makeLabel(s, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      g.add(lb);
      group.add(g);
      if (i < STAGES.length - 1) {
        group.add(makeLabel('→', { className: 'year', position: new THREE.Vector3(x + 0.7, 1.75, 0) }));
      }
    });

    const lines = d.details[state.step].split('\n');
    lines.forEach((line, i) => {
      const y = 0.95 - i * 0.36;
      const isDiff = line.startsWith('+') || line.startsWith('-');
      const g = makeLabel(line, { position: new THREE.Vector3(-2.85, y, 0.04) });
      g.userData.el.style.fontSize = isDiff || i > 0 ? '8.5px' : '9px';
      g.userData.el.style.fontFamily = 'monospace';
      g.userData.el.style.color = line.startsWith('+') ? '#3d7a52' : line.startsWith('-') ? '#bf4327' : '';
      g.center.set(0, 0.5);
      group.add(g);
    });

    note.userData.el.textContent = `第 ${state.step + 1} / 5 步 · ${d.name}${state.step === 4 ? ` · ${d.resolved}` : ''}`;
    controls.text('stage', `${state.step + 1}/5`);
    controls.text('resolved', state.step === 4 ? d.resolved : '—');
  }

  controls.button({ label: '▶ 走一遍', solid: true, onClick: () => { state.step = 0; state.running = true; state.t = 0; draw(); } });
  controls.button({ label: '下一步', onClick: () => { state.running = false; state.step = Math.min(4, state.step + 1); draw(); } });
  controls.seg('bench', {
    label: '基准',
    options: [
      { v: 'swe', label: 'SWE-bench' },
      { v: 'webarena', label: 'WebArena' },
      { v: 'gaia', label: 'GAIA' },
    ],
    value: 'swe',
    onChange: (v) => { state.bench = v; state.step = 0; draw(); },
  });
  controls.readout('stage', { label: '阶段' });
  controls.readout('resolved', { label: '结果' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '+ 新增行（patch）' },
    { color: '#bf4327', dot: true, label: '− 删除行' },
    { color: '#f6e6b8', dot: true, label: '当前阶段' },
  ]);

  draw();
  const off = stage.onFrame((dt) => {
    if (!state.running) return;
    state.t += dt;
    if (state.t < 0.9) return;
    state.t = 0;
    state.step += 1;
    if (state.step >= 5) { state.step = 4; state.running = false; }
    draw();
  });
  return () => off();
}

export const meta = { id: 'benchmarks', label: 'Benchmarks' };
