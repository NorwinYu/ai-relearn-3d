import * as THREE from 'three';
import { makeLabel, paperCard, disposeObject } from '../core/sketch.js';

/* 2026-12 文档快照：每格 3 行，按「写 → 存 → 读 → 更新与范围」四问拆 */
const FW = {
  mem0: {
    name: 'Mem0 v3',
    tint: 0xe8eff8,
    titleColor: '#2f5b8f',
    who: 'pipeline',
    model: 'facts + 向量 + 实体',
    write: ['add() 先查相关旧记忆', '单次 LLM 抽持久事实（user + assistant）', '去重 · embedding · 实体抽取'],
    store: ['SQL facts + metadata（source of truth）', 'Vector DB：embedding 语义检索', 'Entity store；Platform 有 Graph Memory'],
    read: ['semantic + BM25 + entity + temporal', '四路融合 → score 0–1', 'top_k 10 · threshold 0.1 · rerank 关'],
    update: ['ADD-only：不覆盖，矛盾并存', '时间 / 排序决定谁更相关', '显式 update / delete 才纠错'],
    note: 'v3 是 ADD-only；2025 论文的 ADD / UPDATE / DELETE / NOOP 是旧算法',
  },
  zep: {
    name: 'Zep / Graphiti',
    tint: 0xf8ecd9,
    titleColor: '#a35a1a',
    who: 'pipeline · episode',
    model: '时序知识图',
    write: ['add_episode()：text / message / json', 'LLM 抽实体 + 事实边（如 WORKS_AT）', '实体消解 · 自定义 entity / edge type'],
    store: ['Episode —MENTIONS→ Entity（provenance）', 'valid_at / invalid_at：事实何时为真', 'created_at / expired_at：系统何时知道'],
    read: ['semantic + BM25 + 可选 BFS 图遍历', 'RRF → 可选 rerank（mmr / cross_encoder…）', 'v4 get_context：跨 scope，默认 2500 字符'],
    update: ['失效不删除：旧边写 invalid_at / expired_at', 'point-in-time 查询 · 历史回溯', 'Zep v4：Observations / thread summaries'],
    note: 'Graphiti 开源（Neo4j / FalkorDB / Neptune）；Zep 托管，另有 observations / auto search',
  },
  letta: {
    name: 'Letta MemFS',
    tint: 0xefe9f8,
    titleColor: '#6b4a8f',
    who: 'agent 改文件',
    model: 'git-backed 文件系统',
    write: ['agent 用 read / write / edit 改文件', '每次编辑自动 git commit', '共享 repo：commit → push → pull'],
    store: ['git repo；根文件每轮全量进 prompt', '子目录 MEMORY.md 只给索引 → 按需读', 'Markdown + YAML frontmatter；skills/ 版本化'],
    read: ['文件搜索 / read（默认无向量索引）', '可选 QMD 做 semantic / hybrid', 'Git 历史 / diff 可回放'],
    update: ['Dreaming：每 N 步或 compaction 后跑', 'git worktree 并发改，不阻塞主 agent', '/init /remember /doctor /memory'],
    note: 'MemGPT 的 core blocks / recall / archival 是 legacy；当前主路径是 MemFS',
  },
  langmem: {
    name: 'LangMem + LangGraph',
    tint: 0xe7f1e6,
    titleColor: '#3d7a52',
    who: '开发者组合',
    model: 'state + BaseStore',
    write: ['hot path：agent 当场调 memory tools', 'background：事后 reflection / store manager', 'LLM 决定 add / update / delete / consolidate'],
    store: ['短期：LangGraph state + checkpointer', '按 thread_id 每步快照，恢复 / 重放', '长期：BaseStore（namespace → key → JSON）'],
    read: ['短期：按 thread_id 恢复 state', '长期：get(key) / search(query, filter)', 'semantic / episodic / procedural'],
    update: ['procedural：prompt optimizer 改写 system prompt', 'namespace 按 user / org / app 隔离', 'toolkit + persistence，不是记忆服务'],
    note: 'hot path 即时但加延迟；background 无延迟但更新滞后',
  },
  anthropic: {
    name: 'Anthropic Memory Tool',
    tint: 0xf8e9e4,
    titleColor: '#a34a35',
    who: 'agent + App',
    model: '你的文件系统 /memories',
    write: ['memory_20250818：view / create / str_replace…', '你的 App 执行文件操作 → tool_result', '无自动抽取 pipeline / 无内置 embedding'],
    store: ['/memories 目录：文件系统由 App 实现', '存储后端 / 路径 / 备份 / 加密 = 你决定', '跨会话要再挂同一目录'],
    read: ['模型自己 view / 读文件', 'grep 等检索工具要另配', 'Context Editing（server）清旧 tool uses / thinking'],
    update: ['清上下文 ≠ 长期记忆：文件仍在', '防 path traversal / symlink', 'memory 是模型可写数据：防持久化注入 + 可删'],
    note: 'memory tool 是 client-side 文件工具，context editing 是 server-side 会话裁剪；Claude Code 的 CLAUDE.md 是另一套',
  },
};

const CW = [
  { key: 'write', t: '① 写入 · 谁决定写' },
  { key: 'store', t: '② 存储 · 数据模型' },
  { key: 'read', t: '③ 读取 · 怎么找' },
  { key: 'update', t: '④ 更新与范围 · 旧信息怎么办' },
];

const CMP = {
  header: ['框架', '写入控制', '存储', '读取', '旧信息'],
  rows: [
    ['Mem0 v3', 'pipeline 抽取', 'facts + 向量 + 实体', '4 路融合', 'ADD-only + 显式删'],
    ['Zep / Graphiti', 'episode → 事实边', '时序图 · 4 时间戳', 'RRF + 图遍历', '失效不删除'],
    ['Letta', 'agent 改文件', 'git 仓库 MemFS', '文件搜索', 'commit 历史'],
    ['LangMem', 'hot / background', 'state + BaseStore', 'get / search', 'update / consolidate'],
    ['Anthropic', 'memory tool', '你的文件系统', 'view / 读取', 'context editing'],
  ],
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.8, 8.7), new THREE.Vector3(0, 0.2, 0));
  const root = stage.root;
  const state = { fw: 'mem0', view: 'flow' };
  const narrow = stage.camera.aspect < 1.05;

  const head = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.48, 0) });
  root.add(head);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.02, 0) });
  root.add(note);
  const diagram = new THREE.Group();
  root.add(diagram);

  function clear() {
    while (diagram.children.length) {
      const c = diagram.children[0];
      diagram.remove(c);
      disposeObject(c);
    }
  }

  function addCard(x, y, w, h, title, lines, f, opt = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.02);
    g.add(paperCard(w, h, { color: opt.tint ?? f.tint, radius: 0.045 }));
    const tl = makeLabel(title, { position: new THREE.Vector3(-w / 2 + 0.16, h / 2 - 0.18, 0.04) });
    tl.center.set(0, 0.5);
    tl.userData.el.style.fontSize = opt.titleSize ?? '9.2px';
    tl.userData.el.style.color = f.titleColor;
    g.add(tl);
    const fs = opt.fs ?? 8;
    const lh = opt.lh ?? 0.27;
    lines.forEach((ln, i) => {
      const l = makeLabel(ln, { position: new THREE.Vector3(-w / 2 + 0.16, h / 2 - 0.44 - i * lh, 0.04) });
      l.center.set(0, 0.5);
      l.userData.el.style.fontSize = `${fs}px`;
      l.userData.el.style.color = '#4b443a';
      g.add(l);
    });
    diagram.add(g);
    return g;
  }

  function drawFlow() {
    const f = FW[state.fw];
    if (narrow) {
      // 单列 4 卡：手机上一次看一条完整写路径
      const ys = [1.72, 0.64, -0.44, -1.52];
      CW.forEach((c, i) => {
        addCard(0, ys[i], 6.6, 1.0, c.t, f[c.key], f, { fs: 8, lh: 0.2, titleSize: '9px' });
      });
      note.position.set(0, -2.28, 0.04);
    } else {
      const pos = [
        [-1.78, 1.2],
        [1.78, 1.2],
        [-1.78, -0.5],
        [1.78, -0.5],
      ];
      CW.forEach((c, i) => {
        addCard(pos[i][0], pos[i][1], 3.36, 1.32, c.t, f[c.key], f, { fs: 8, lh: 0.27 });
      });
      note.position.set(0, -1.9, 0.04);
    }
    head.userData.el.textContent = `${f.name}：谁决定写 → 写成什么 → 怎么读 → 旧信息怎么办`;
    note.userData.el.textContent = f.note;
  }

  function drawCompare() {
    if (narrow) {
      CMP.rows.forEach((r, i) => {
        const y = 1.72 - i * 0.72;
        const g = new THREE.Group();
        g.position.set(0, y, 0.02);
        g.add(paperCard(6.6, 0.62, { color: 0xfbf7ec, radius: 0.04 }));
        const n = makeLabel(r[0], { position: new THREE.Vector3(-3.15, 0.14, 0.04) });
        n.center.set(0, 0.5);
        n.userData.el.style.fontSize = '9px';
        g.add(n);
        const s = makeLabel(`${r[1]} · ${r[2]} · ${r[3]} · ${r[4]}`, { position: new THREE.Vector3(-3.15, -0.12, 0.04) });
        s.center.set(0, 0.5);
        s.userData.el.style.fontSize = '7.4px';
        s.userData.el.style.color = '#4b443a';
        g.add(s);
        diagram.add(g);
      });
      note.position.set(0, -1.78, 0.04);
    } else {
      const xs = [-2.86, -1.62, -0.4, 0.82, 2.4];
      const ws = [1.25, 1.15, 1.2, 1.15, 1.95];
      CMP.header.forEach((t, i) => {
        const h = makeLabel(t, { className: 'year', position: new THREE.Vector3(xs[i], 2.02, 0.04) });
        h.center.set(0, 0.5);
        h.userData.el.style.fontSize = '9px';
        diagram.add(h);
      });
      CMP.rows.forEach((r, ri) => {
        const y = 1.55 - ri * 0.56;
        const row = new THREE.Group();
        row.position.set(0, y, 0.02);
        row.add(paperCard(7.0, 0.48, { color: ri % 2 ? 0xf3ecdb : 0xfbf7ec, radius: 0.04 }));
        r.forEach((cell, ci) => {
          const l = makeLabel(cell, { position: new THREE.Vector3(xs[ci] - ws[ci] / 2 + 0.08, 0, 0.04) });
          l.center.set(0, 0.5);
          l.userData.el.style.fontSize = ci === 0 ? '9px' : '8px';
          l.userData.el.style.color = ci === 0 ? '#2b2723' : '#3a342b';
          row.add(l);
        });
        diagram.add(row);
      });
      note.position.set(0, -1.62, 0.04);
    }
    head.userData.el.textContent = '同一张表：五种实现，先看谁决定写、旧信息怎么处理';
    note.userData.el.textContent = '点上方「框架」切到管线图看细节；资料截至 2026-12-19，以官方文档为准';
  }

  function draw() {
    clear();
    if (state.view === 'flow') drawFlow();
    else drawCompare();
    const f = FW[state.fw];
    controls.set('fw', state.fw);
    controls.set('view', state.view);
    controls.text('who', f.who);
    controls.text('model', f.model);
  }

  controls.seg('fw', {
    label: '框架',
    options: [
      { v: 'mem0', label: 'Mem0' },
      { v: 'zep', label: 'Zep' },
      { v: 'letta', label: 'Letta' },
      { v: 'langmem', label: 'LangMem' },
      { v: 'anthropic', label: 'Anthropic' },
    ],
    value: 'mem0',
    onChange: (v) => { state.fw = v; draw(); },
  });
  controls.seg('view', {
    label: '视图',
    options: [{ v: 'flow', label: '管线' }, { v: 'compare', label: '对照' }],
    value: 'flow',
    onChange: (v) => { state.view = v; draw(); },
  });
  controls.readout('who', { label: '谁决定写' });
  controls.readout('model', { label: '存储' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#e8eff8"></span>Mem0</span>
    <span class="lg"><span class="sw" style="background:#f8ecd9"></span>Zep</span>
    <span class="lg"><span class="sw" style="background:#efe9f8"></span>Letta</span>
    <span class="lg"><span class="sw" style="background:#e7f1e6"></span>LangMem</span>
    <span class="lg"><span class="sw" style="background:#f8e9e4"></span>Anthropic</span>
    <span class="lg" style="color:var(--ink-faint)">四问：写 → 存 → 读 → 更新</span>`;

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'memframes', label: 'Memory Frameworks' };
