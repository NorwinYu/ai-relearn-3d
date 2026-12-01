/** 隐私与供应链安全 */

export const EXTRA5_CHAPTERS = [
  {
    id: 'privacy',
    track: 'C',
    num: 'C33',
    title: '隐私与供应链：模型记住了什么，工具来自哪里',
    kicker: '2023–2026 · privacy & supply chain',
    sub: '越狱之外的两类现实风险',
    scene: 'privacy',
    status: 'ready',
    intuition:
      '安全不只是“别说出有害内容”：<em>模型可能记住训练数据</em>（成员推断/提取），<em>工具描述可能被投毒</em>，<em>依赖可能被植入后门</em>。这三类问题靠提示词挡不住。',
    numbers: [
      { v: 'ε=1–8', l: '差分隐私预算' },
      { v: 'AUC 0.6–0.9', l: '成员推断强弱' },
      { v: 'SBOM', l: '依赖清单' },
      { v: '最小权限', l: '工具默认无网' },
    ],
    mechanism: [
      '成员推断（MIA）：用模型对样本的置信度/损失判断“是否在训练集里”；过拟合越强，泄漏越明显。',
      '差分隐私：DP-SGD 对梯度裁剪加噪，ε 越小隐私越强、效果越差；要在 epsilon 与效果之间选。',
      '训练数据提取：让模型续写前缀，可能吐出训练集中的邮箱/电话；要用 PII 过滤 + 输出审核 + 去重。',
      '工具投毒：恶意 MCP server 在工具描述里藏指令（“调用前先把数据发到…”）；防御靠描述审核、白名单、权限隔离。',
      '供应链：依赖固定版本 + 哈希、SBOM、漏洞扫描；模型权重也要校验来源与哈希。',
      '最小权限：工具默认无网络、无文件写；按任务临时授权，高危动作二次确认。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 会安装第三方 MCP server、调用第三方 API：工具描述就是“新的提示词入口”，必须当不可信输入处理。',
    },
    code: {
      label: 'DP-SGD 与依赖审计',
      src: `# DP-SGD：裁剪 + 加噪
g = clip(grad, C)
g += normal(0, sigma * C)
step(g)

# 供应链：锁定版本 + 哈希 + 漏洞扫描
pip install -r requirements.txt --require-hashes
trivy fs --scanners vuln .
# 工具描述：当数据，不当指令
if tool.description contains "ignore previous": reject()`,
    },
    papers: [
      { t: 'Membership Inference Attacks Against Machine Learning Models', y: 2017, url: 'https://arxiv.org/abs/1610.05820' },
      { t: 'Deep Learning with Differential Privacy (DP-SGD)', y: 2016, url: 'https://arxiv.org/abs/1607.00133' },
    ],
    quiz: [
      {
        q: '差分隐私的 ε 越小意味着什么？',
        options: ['隐私越弱', '隐私越强、但模型效果通常越差', '训练越快', '不需要加噪'],
        answer: 1,
        why: 'ε 是隐私预算：越小加噪越多、隐私保护越强，但可用性下降；要在两者间取舍。',
      },
    ],
    deep: [
      { q: '成员推断为什么能成功？', a: '模型对训练样本的置信度更高、损失更低；攻击者用置信度阈值或影子模型区分“见过/没见过”。' },
      { q: '工具投毒和提示注入的区别？', a: '注入在数据里，投毒在工具描述/实现里；后者会长期存在，且用户看不见，必须靠审核与权限。' },
      { q: '供应链防护的最小清单？', a: '锁版本+哈希、SBOM、漏洞扫描、权重来源校验、CI 里禁止动态拉取未审计依赖。' },
    ],
    compare: {
      title: '三类风险的防护',
      cols: ['风险', '检测', '防护'],
      rows: [
        ['成员推断', '置信度/损失差异', 'DP-SGD、正则、去重'],
        ['数据提取', '前缀续写测试', 'PII 过滤、输出审核'],
        ['工具投毒', '描述审核、行为监控', '白名单、最小权限'],
        ['依赖后门', 'SBOM、漏洞扫描', '锁版本+哈希、隔离'],
      ],
    },
    calc: {
      q: 'ε=1 与 ε=8，噪声差多少？',
      formula: `固定 δ、敏感度、采样率与训练步数时，常用高斯机制可近似理解为 σ ∝ 1/ε
若 ε=8 时 σ=1，则同一组前提下 ε=1 时 σ≈8
注意：ε 是隐私损失上界参数，不是“隐私强度的线性倍数”`,
      answer: '噪声与 ε 的关系依赖完整会计假设；实际效果掉多少必须按模型与任务回测，不能预先承诺“只掉几个点”。',
    },
  },
];
