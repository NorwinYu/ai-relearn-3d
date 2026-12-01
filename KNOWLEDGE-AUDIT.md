# 知识覆盖审计（2026-11 · 67 章）

> ⚠️ 本文为历史版本（按当时的章节数统计）。最新覆盖情况见 [INTERVIEW-COVERAGE.md](INTERVIEW-COVERAGE.md)，章节以 77 章为准。

> 对照「AI 知识地图」逐域检查：先看有没有（广度），再看写没写透（深度）。

## 结论

- **广度 8/10**：Agent 工程、推理服务、模型全景、经典 ML 基础已经比较完整；缺口集中在 **多模态理解、Agent 训练、数据工程、长上下文、生成采样/蒸馏、具身与科学 AI、因果与实验**。
- **深度**：约 1/3 章到「机制级」（可调参数、实时反馈、能算数），1/2 到「结构级」（能切换但中间量写死），少数仍是「卡片级」。
- 最该补的不是再加 Agent 章节，而是 **模型侧的三块**：VLM 理解、数据工程、Agent 训练。

---

## 1. 广度缺口（按优先级）

| 优先级 | 缺口 | 现状 | 缺什么 |
|---|---|---|---|
| **P0** | 多模态理解（VLM） | B11 只到 CLIP 对比学习 | LLaVA/Qwen-VL 的 projector、cross-attn、文档/OCR/图表、视频理解、grounding |
| **P0** | Agent 训练 | C5–C14 只讲推理时编排；C25 飞轮讲数据 | process reward、tool-use RL、可验证奖励（RLVR）、环境/仿真、agent RL 的 credit assignment |
| **P0** | 预训练数据工程 | D11 只讲 BPE 与词表 | 去重（MinHash）、质量过滤、数据配比、合成数据、课程学习、数据污染 |
| **P0** | 长上下文技术 | B2 RoPE、D10 架构前沿各一段 | RoPE 外推（NTK/YaRN）、RingAttention/序列并行、KV 压缩、lost-in-the-middle 的机制 |
| **P1** | 生成采样与蒸馏 | D6 只讲去噪循环 | DDIM/DPM++、LCM/Turbo、flow matching、guidance 的数学、蒸馏 |
| **P1** | 评测统计与在线实验 | C23/C24 讲指标与偏差 | 置信区间、显著性、样本量、在线 A/B、judge 校准 |
| **P1** | 因果推断 / AB 实验 | 完全没有 | potential outcomes、倾向得分、DID、uplift、实验设计 |
| **P2** | 3D / 具身 / 世界模型 | D8 提了世界模型 | NeRF/3DGS、VLA、机器人仿真、世界模型用于控制 |
| **P2** | 隐私与版权 | C26 讲攻击与合规 | 差分隐私、成员推断、模型窃取、训练数据版权、许可 |
| **P2** | 搜索 / 排序 / CTR | E3 只讲推荐漏斗 | 查询理解、learning to rank、特征交叉、CTR 校准 |
| **P2** | 科学 AI | 完全没有 | AlphaFold、气象、材料、科学评测 |
| **P3** | 音乐 / 音频生成 | D9 讲 ASR/TTS | 音乐生成、音频编辑、语音克隆的伦理 |

---

## 2. 深度缺口（已有章节，但没写透）

| 章 | 现在到哪 | 缺什么 |
|---|---|---|
| B5 RL 基础 | 老虎机 + 策略梯度 | MDP、值函数、Q-learning、actor-critic、model-based |
| B6 RL 算法 | PPO/GAE/GRPO | reward model 训练、KL 调度、RLVR 的奖励设计 |
| B11 多模态 | CLIP 相似度矩阵 | VLM 架构、projector、文档/视频理解、grounding |
| B12 模型全景 | 两列卡片 | 价格/延迟/榜单/许可的横向矩阵、单位成本 |
| D1 训练工程 | 显存四块 | 通信量估算、TP/PP/DP 选择、故障恢复、checkpoint |
| D2 推理服务 | prefill/decode、连续批处理 | 投机解码、chunked prefill 的调度细节、SLO |
| D3 推理引擎 | prefix cache | 调度策略/优先级/抢占、TP 通信、多租户隔离 |
| D10 架构前沿 | 四种序列混合矩阵 | RoPE 外推、RingAttention、混合层配比、长上下文评测 |
| D11 数据 | BPE 合并 | 去重/过滤/配比/合成数据（deep 有，场景无） |
| C8 上下文 | 预算条 + 压缩 | KV 压缩、lost-in-the-middle、位置偏置 |
| C9 记忆 | top-k 检索 | 写入策略、冲突解决、遗忘曲线（deep 有，场景无） |
| C10 规划 | DAG + 重规划 | ToT/MCTS、HTN、计划验证、失败归因 |
| C11 多智能体 | 消息时序 | 辩论/共识/仲裁、通信成本、角色冲突 |
| C13 沙箱 | 能力开关 | 逃逸案例、seccomp/gVisor、资源限制细节 |
| C15 RAG 深入 | 召回/融合/rerank | GraphRAG、agentic RAG、多模态 RAG、检索评估 |
| C16 RAG 工程 | 切片/HNSW/增量 | 文档解析（表格/OCR）、增量一致性、索引版本 |
| C21 可靠性与成本 | 路由 + 缓存 | SLO/错误预算、降级策略、单位经济 |
| C23 评测 | 指标 + judge 偏差 | 统计显著性、人工评测设计、置信区间 |
| C24 基准 | 一条样例 | 方差、置信区间、污染检测、跨基准可比性 |
| C26 安全合规 | 8 攻击 × 4 层 | 红队流程、隐私攻击、版权、合规文档 |
| C28 面试表达 | 四维评分卡 | 行为面、反问、薪资/选择、失败案例表达 |

---

## 3. 建议下一批

**新章（6 个，补 P0/P1）**

1. **VLM 多模态理解**：LLaVA 式 projector、cross-attention、文档/OCR/图表、视频理解、grounding
2. **Agent 训练**：process reward、tool-use RL、RLVR、环境与仿真、credit assignment
3. **预训练数据工程**：去重、质量过滤、配比、合成数据、污染检测
4. **长上下文**：RoPE 外推、RingAttention、KV 压缩、lost-in-the-middle
5. **生成采样与蒸馏**：DDIM/DPM++、LCM/Turbo、flow matching
6. **因果推断与 AB 实验**：potential outcomes、PSM、DID、uplift

**深潜（8 个，补深度）**

B5（MDP/AC）、C10（ToT/MCTS）、C11（辩论/共识）、C15（GraphRAG/agentic）、D1（通信/并行选择）、D2/D3（投机/调度）、C23/C24（统计）、C26（隐私/红队）。

---

## 4. 不需要再补的

- **Agent 工程主干**：C17–C22（后端、失效、可观测、安全、成本、HITL）已经到「能照着做」的程度。
- **推理服务与引擎**：D2/D3 + D4/D5 覆盖了 prefill/decode、PagedAttention、vLLM/SGLang、本地部署。
- **模型全景**：B12 + 项目章，2026 主流模型与本地项目都已覆盖。
- **经典 ML 基础**：E1/E2 的偏差-方差、树与集成已经够用。

