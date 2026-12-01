import * as THREE from 'three';
import { C, makeLabel } from '../core/sketch.js';
import { createBoard } from '../core/board.js';
import { renderLegend } from '../core/ui.js';

const LAYERS = [
  { name: '应用 / 编排', y: 2.4, items: ['LangGraph', 'LlamaIndex', 'AutoGen'], kind: 'attn' },
  { name: '协议', y: 1.45, items: ['MCP', 'A2A'], kind: 'norm' },
  { name: '推理', y: 0.5, items: ['vLLM', 'SGLang', 'Ollama'], kind: 'op' },
  { name: '模型', y: -0.45, items: ['闭源 API', '开源权重'], kind: 'data' },
  { name: '观测 / 评测', y: -1.4, items: ['Langfuse', 'LangSmith', '自建回归集'], kind: 'red' },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0.2, 1.2, 9.0), new THREE.Vector3(0, 0.4, 0));
  const board = createBoard(stage);

  LAYERS.forEach((layer) => {
    board.note(-3.3, layer.y + 0.32, layer.name, { size: 10 });
    const n = layer.items.length;
    const gapX = 1.55;
    const x0 = -((n - 1) * gapX) / 2;
    layer.items.forEach((item, i) => {
      board.box(`${layer.name}-${i}`, {
        x: x0 + i * gapX, y: layer.y, w: 1.42, h: 0.5, title: item,
        kind: layer.kind === 'red' ? 'red' : layer.kind,
        titleSize: 11,
      });
    });
  });

  board.note(-1.4, 2.95, '按层选型：下面换掉上面不动，除非协议变了', { size: 10 });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: '编排：图 / 状态 / 检查点' },
    { color: '#2f5b8f', dot: true, label: '推理：批处理 / KV 管理' },
    { color: '#bf4327', dot: true, label: '观测与评测：trace + 回归集' },
  ]);

  const DETAIL = {
    '应用 / 编排': 'LangGraph：图 + 检查点，适合有状态/分支；LlamaIndex：检索优先；AutoGen：多 agent 对话。先问"要不要恢复/分支"，再选框架。',
    '协议': 'MCP 接工具与数据，A2A 接 agent 间协作。先用 function calling 把单 agent 跑通，再上协议；协议不解决编排与评测。',
    '推理': 'vLLM 通用、生态全；SGLang 前缀复用/JSON 强；TensorRT-LLM 极致性能但绑定 NVIDIA；本地用 Ollama/llama.cpp。',
    '模型': '闭源 API 能力上限高、按 token 计费；开放权重可私有化/微调，但要读许可证（Apache / 社区 / 研究许可）。',
    '观测 / 评测': 'Langfuse / LangSmith 做 trace 与数据集；真正的验收是你自己的 50–200 条回归集，不是公开榜单。',
  };
  const detail = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.05, 0) });
  detail.userData.el.style.whiteSpace = 'normal';
  detail.userData.el.style.maxWidth = '560px';
  detail.userData.el.style.textAlign = 'center';
  detail.userData.el.style.fontSize = '10.5px';
  detail.userData.el.style.lineHeight = '1.5';
  stage.root.add(detail);

  function pick(name) {
    detail.userData.el.textContent = DETAIL[name];
    controls.set('layer', name);
  }

  controls.seg('layer', {
    label: '选一层',
    options: LAYERS.map((l) => ({ v: l.name, label: l.name })),
    value: '推理',
    onChange: (v) => pick(v),
  });
  pick('推理');

  return () => {
    detail.userData.el.remove();
    board.dispose();
  };
}

export const meta = { id: 'ecosystem', label: 'Ecosystem' };
