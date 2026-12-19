# AI 脉络 · 手绘实验室

把「深度学习 → 大模型 → Agent 工程」做成可以亲手拨动的三维图解。
面向 NLP / 后端背景、正在转向 AI Agent 开发的工程师：每个知识点都有可交互场景、可算的数字和能带进面试的取舍。

[![chapters](https://img.shields.io/badge/chapters-87-2f5b8f?style=flat-square)](docs/CHAPTERS.md)
[![code](https://img.shields.io/badge/code-MIT-3d7a52?style=flat-square)](LICENSE)
[![content](https://img.shields.io/badge/content-CC%20BY--NC%204.0-bf4327?style=flat-square)](LICENSE-CONTENT)

**在线访问**：https://norwinyu.github.io/ai-relearn-3d/

![总览](docs/images/overview.jpg)

## 这是什么

不是又一份笔记合集，而是一套**可操作的 3D 图解**：

- 拖参数、切模式、点节点，右侧同步给出机制、数字、对比、追问与代码
- 覆盖 87 章：从感知机 / 反向传播，到 Transformer、MoE、RAG、Agent 协议、CUA、蒸馏、因果推断、编排运行时、Memory 框架（Mem0 / Zep / Letta / LangMem / Anthropic）、推理服务与本地部署
- 每章都有「一句话直觉 → 关键数字 → 机制拆解 → 深度追问 → 算一题 → 横向对比 → 事故复盘」的固定结构

适合用来复习、准备 Agent 岗面试，或给团队做内部分享。

## 特性

- **87 个场景，全部可交互**：没有占位图；每个场景至少有一个连续参数和一个结构开关
- **论文式结构图**：LeNet / ResNet / LSTM / Transformer / GPT / ViT 带张量形状与残差标注
- **深度层**：433 个追问、54 张对比表、32 道算题、6 个推导、7 个事故复盘
- **Agent 工程主线**：RAG、记忆与五种 Memory 框架、协议（MCP / A2A v1.0）、沙箱、CUA、长任务、评测、成本与可靠性
- **可深链**：`#memory`、`#map/agent`、`#codingagents/run`，可直接分享到某一章 / 某个视图
- **手机可用**：单列布局、标签自动回推、竖向年表；桌面与手机都有版式审计脚本

## 快速开始

需要 Node.js 20+。

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # 产物在 dist/
npm run preview    # 预览构建产物：http://127.0.0.1:4173
npm run preview:lan # 局域网访问（0.0.0.0:4173）
```

## 部署

仓库自带 GitHub Actions（[pages.yml](.github/workflows/pages.yml)），推送到 `main` 自动构建并发布到 GitHub Pages。

1. 推送代码到 GitHub
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**
3. 等待 workflow 完成，访问 `https://<user>.github.io/<repo>/`

项目页会自动使用 `/<repo>/` 作为 base；用户页（`<user>.github.io`）用 `/`。自定义域名请把工作流里的 `BASE_PATH` 改为 `/`。

## 内容结构

| 轨道 | 内容 | 章数 |
| --- | --- | --- |
| 入口 | 年表星图（历史 / Agent / 基建 / 经典 ML 四视图） | 1 |
| A | 深度学习骨架：感知机、反向传播、CNN/RNN/LSTM、词向量、seq2seq、GNN | 10 |
| B | 模型与架构：Attention、位置编码、Scaling、MoE、多模态、长上下文、模型全景 | 14 |
| C | Agent 工程：范式、工具、上下文、记忆、协议、RAG、沙箱、CUA、评测、成本、系统设计 | 44 |
| D | 基建与部署：训练、推理引擎、本地部署、生成模型、数据与生态 | 13 |
| E | 经典 ML 与应用：偏差-方差、树与集成、推荐、时间序列、因果推断 | 5 |

完整清单见 **[docs/CHAPTERS.md](docs/CHAPTERS.md)**。

### 每章包含

一句话直觉 · 关键数字 · 机制拆解 ·（可选）推导 / 算一题 / 横向对比 / 事故复盘 · 深度追问 · Agent 关联 · 可折叠伪代码 · 论文链接 · 自测题。

## 交互

- 鼠标拖拽旋转、滚轮缩放；`←/→` 或 `j/k` 翻章；`/` 聚焦搜索（`↑/↓` 选择，Enter 打开）
- 场景内的滑块 / 分段按钮改变结构和参数，右侧讲解与 3D 图同步
- 深链会同步到地址栏；浏览器前进/后退可用
- 手机：竖滑翻页、横滑旋转、双指缩放；顶部「跳转」按轨道分组

![章节示例](docs/images/cua.jpg)

## 工程结构

```text
src/
  main.js            路由、章节树、搜索、面板渲染、场景挂载
  core/
    stage.js         Three.js 舞台 / 相机 / CSS2D 标签 / 窄屏适配
    sketch.js        手绘几何、纸片、标签、箭头
    ui.js            讲解面板与控制条
  chapters/          83 个场景（按需动态加载）
  data/
    curriculum.js    唯一的章节顺序 / 分组 / 编号来源
    chapters.js      章节数据合并入口
    deep*.js         深度追问
    lab.js           推导 / 算题 / 对比 / 事故
    tensors.js       每章张量形状
scripts/
  label-audit.mjs        桌面版式审计
  label-audit-mobile.mjs 手机版式审计
.github/workflows/pages.yml
```

新增一章：在 `curriculum.js` 登记 id → 在 `chapters.js` 加数据 → 在 `main.js` 注册场景 → 写 `chapters/<id>.js`。编号与分组会自动推导，详见 [docs/CHAPTERS.md](docs/CHAPTERS.md)。

## 质量与验证

```bash
npm run build
npm run audit:layout         # 1280×900
npm run audit:layout:mobile  # 390×844
```

当前结果：87 章在 1280×900 / 1600×1000 下 **0 标签越界、0 console error**；手机 390×844 下 **0 越界、0 console error**（仅 B1 Attention / B14 模型全景 / C37 Coding Agent 三个密排场景有标签重叠提示，已记录为已知限制）。

## 版权与免责

- 个人学习笔记，**非任何公司或产品的官方文档**；与文中提到的厂商无隶属或背书关系，商标归各自所有者。
- 论文只列标题、年份与链接，不复制原文 / 摘要 / 图表；图表与 3D 场景均由代码生成，不含第三方图片；站点不打包字体文件。
- 模型价格、参数与基准分数为 2026-11 前后的公开信息，可能过期，以官方为准；事故复盘为合成教学示例。
- 详见 [NOTICE.md](NOTICE.md) 与站内「版权 / 免责」页。

## 许可

- 代码：[MIT](LICENSE)
- 文字与图解：[CC BY-NC 4.0](LICENSE-CONTENT)
- 第三方依赖：[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)

## 延伸阅读

- [章节地图](docs/CHAPTERS.md)
- [Agent 工程师面试覆盖审计](INTERVIEW-COVERAGE.md)
- [面试知识审计](INTERVIEW-AUDIT.md)
- [知识审计](KNOWLEDGE-AUDIT.md)
- [站点设计回顾](SITE-REVIEW.md)

> 内容为学习整理，欢迎提 Issue 纠错或补充来源。
