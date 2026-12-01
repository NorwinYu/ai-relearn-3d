/**
 * C37 实验平台：从分流到决策
 * 补齐「平台实操」：分流、SRM、CUPED、护栏与决策。
 */
export const ABTEST_CHAPTERS = [
  {
    id: 'abtest',
    track: 'C',
    num: 'C37',
    title: '实验平台：从分流到决策',
    kicker: '2020–2026 · experimentation',
    sub: '分流、SRM、CUPED 与护栏',
    scene: 'abtest',
    status: 'ready',
    intuition:
      'A/B 不是「跑个 t 检验」：<em>分流要可复现、指标要预注册、方差要降、护栏要先看</em>。平台的价值是让每个实验都能回答三个问题：分流可信吗、效应有多大、能不能上线。',
    numbers: [
      { v: '50 / 50', l: '典型分流' },
      { v: 'p<0.001', l: 'SRM 报警线' },
      { v: '−30~50%', l: 'CUPED 方差' },
      { v: '1+3', l: '主指标 + 护栏' },
    ],
    mechanism: [
      '<b>分流</b>：按 <code>hash(user_id) % 100</code> 分桶，实验层内互斥、层间正交；分流键必须与实验无关，否则分组自带偏差。曝光要落日志，样本 = 实际曝光用户，不是「被分到组的人」。',
      '<b>指标</b>：上线前定 1 个主指标 + 2–3 个护栏（延迟、错误率、成本、投诉率）；口径写死，禁止事后换指标。护栏是「一票否决」，不参与显著性判断。',
      '<b>SRM（Sample Ratio Mismatch）</b>：实际分流比例与配置做卡方检验，p<0.001 先停实验。常见原因：埋点丢失、机器人过滤不对称、分流键被业务逻辑影响、实验间互斥没做好。SRM 成立时，任何指标差异都不可信。',
      '<b>降方差</b>：CUPED 用实验前同一指标做协变量（Y′ = Y − θ(X − E[X])），方差常降 30–50%；分层随机、配对、减少极端值也能降。样本不够时，别用「看趋势」代替检验。',
      '<b>序贯与多重比较</b>：固定样本量最稳；必须边跑边看就用 alpha spending 或 always-valid p-value，否则 peeking 会把假阳性从 5% 放大到 20%+。同时看多个指标要做 Bonferroni / BH 校正。',
      '<b>决策</b>：统计显著 ≠ 业务显著。看效应量、置信区间、护栏、分群一致性（新老用户、地区），以及「上线后的运维成本」；显著负向要能一键回滚。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的 A/B 更难：轨迹方差大（要多轮）、指标延迟（解决率要等 7 天）、同一知识库/工具会被两组共用（干扰）。做法是分层随机、固定工具与提示版本、代理指标 + 长期指标双轨，并监控 SRM 与护栏。',
    },
    code: {
      label: '分流、曝光与 SRM 检查',
      src: `bucket = hash(f"{salt}:{user_id}") % 100
group = "A" if bucket < 50 else "B"

if eligible(user):                 # 先判资格，再曝光
    log_exposure(user_id, exp_id, group, ts)

# 离线：先查 SRM，再看指标
obs = count_by_group(exp_id)       # A: 5200, B: 4800
chi2 = sum((o - n / 2) ** 2 / (n / 2) for o in obs.values())
if p_value(chi2, df=1) < 1e-3:
    alert("SRM：分流不可信，先修实验")
    return
effect, ci = cuped_diff(metric, pre_metric, exp_id)`,
    },
    papers: [
      { t: 'Online Controlled Experiments at Large Scale (Kohavi et al.)', y: 2013, url: 'https://dl.acm.org/doi/10.1145/2487575.2488217' },
      { t: 'Improving the Sensitivity of Online Controlled Experiments (CUPED)', y: 2013, url: 'https://exp-platform.com/Documents/2013-02-CUPED-ImprovingSensitivityOfControlledExperiments.pdf' },
      { t: 'Diagnosing Sample Ratio Mismatch in Online Controlled Experiments', y: 2019, url: 'https://dl.acm.org/doi/10.1145/3292500.3330722' },
    ],
    quiz: [
      {
        q: '实验刚跑两天，A 组指标高 3%、p=0.04，最该先做什么？',
        options: ['立刻全量上线', '先查 SRM 与护栏，再看样本量和实验时长', '把 p 阈值改成 0.1', '再跑一天看趋势'],
        answer: 1,
        why: '运行两天且反复查看结果可能触发 peeking 问题，样本小也不足以支持业务判断；先确认分流可信、护栏未恶化，再按预定样本量与停止规则评估效应量。',
      },
      {
        q: 'SRM 检验的作用是？',
        options: ['判断指标是否显著', '判断实际分流比例是否偏离配置，偏离则实验不可信', '降低方差', '计算样本量'],
        answer: 1,
        why: 'SRM 只回答「分组是否按预期随机」，它是实验有效性的前置检查，不是效果检验。',
      },
    ],
    compare: {
      title: '灰度、A/B 与准实验',
      cols: ['方法', '回答什么', '前提', '代价'],
      rows: [
        ['灰度发布', '新版本会不会炸', '无', '答不了效果'],
        ['A/B 实验', '哪个版本更好', '随机分流 + 足够样本', '周期长、要平台'],
        ['准实验（DID/PSM）', '不能随机时的效果', '平行趋势/可观测混杂', '偏差风险'],
        ['交错实验（switchback）', '供给/市场侧策略', '按时间切分', '周期污染、序列效应'],
      ],
    },
    deep: [
      {
        q: 'SRM 已经成立，为什么不能「加权修正」后继续看指标？',
        a: 'SRM 说明分组不再是随机的，未观测混杂会同时影响「进组」和「指标」；加权只能修正可观测维度，修不了选择偏差。正确做法是定位原因（埋点、过滤、分流键）后重跑。',
      },
      {
        q: 'CUPED 的 θ 能不能用实验期数据算？',
        a: '关键是协变量 X 必须来自实验前、与随机分组独立，不能受处理影响。θ = cov(X,Y)/var(X) 可用历史数据估计，也可用本实验的实验前协变量与结果估计；重要的是保持口径稳定并验证降方差效果，而不是把“使用了实验期样本”本身当成偏差来源。',
      },
      {
        q: '护栏指标要不要做显著性检验？',
        a: '护栏是「一票否决」：只要出现方向性恶化且幅度超过业务阈值（如 P99 +10%），就应停下核查，不必等显著；否则长尾事故会被平均指标掩盖。',
      },
      {
        q: 'agent 实验里的「干扰（interference）」指什么？',
        a: '两组共用同一知识库、工具配额、缓存或客服人力时，实验组的效果会溢出到对照组。解决：按用户/租户/时间片做 cluster 随机，或 switchback；并监控共享资源的利用率。',
      },
      {
        q: '多重比较为什么要把 α 调小？',
        a: '同时看 k 个指标，至少一个「假阳性」的概率约 1−(1−α)^k；k=10、α=0.05 时接近 40%。用 Bonferroni（α/k）或 BH 控制 FDR，且只对预注册的指标做检验。',
      },
      {
        q: '实验平台最小可用版本需要哪几件东西？',
        a: '分流服务（hash + 层/桶）、曝光日志、指标管道（预聚合 + 护栏）、分析层（SRM、CUPED、CI、分群）、以及实验元数据（假设、主指标、负责人、启停）。缺任何一件，实验都会退化成「拍脑袋 + 看板」。',
      },
    ],
    calc: {
      q: '预期 50/50，实际曝光 5,200 / 4,800，SRM 的卡方大约多少？',
      formula: `E = 5,000 / 组
χ² = (5200−5000)²/5000 + (4800−5000)²/5000
   = 40000/5000 × 2 = 16
df=1 时 p ≈ 6e-5 < 0.001 → SRM`,
      answer: '差 4% 就足以触发 SRM；先查埋点与分流，不要继续解读指标。',
    },
    tensors: ['users [N]', 'buckets [2]', 'effect [pp]'],
  },
];
