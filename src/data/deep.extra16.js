/** 知识补强 XIV：A2A 状态机、任务幂等与发现鉴权 */
export const DEEP_EXTRA16 = {
  protocols: [
    {
      q: 'A2A 的 input-required 状态该怎么处理？',
      a: '它是「任务没失败，等外部输入」：Remote 把问题作为 Message 返回并暂停（TASK_STATE_INPUT_REQUIRED），Client 展示给用户/上级 agent，拿到补充后用同一个 taskId 继续 SendMessage，任务回到 TASK_STATE_WORKING。要有超时与 CancelTask，否则任务会永远挂着；恢复必须幂等，重复输入不能生成两个任务。',
    },
    {
      q: 'A2A 的任务幂等与重试怎么设计？',
      a: 'taskId 由 Client 生成并全程复用；Remote 对同一 taskId 的重复 SendMessage 返回当前状态而不是新建任务；状态迁移只允许合法边（submitted→working→input-required/auth-required→working→completed）。流式断线用 SubscribeToTask/Last-Event-ID 或 GetTask 轮询续传，绝不重发「新建任务」。',
    },
    {
      q: 'Agent Card 的发现与鉴权要注意什么？',
      a: '标准位置是 /.well-known/agent-card.json，声明 skills、输入输出模态、绑定（JSON-RPC/gRPC/REST）、是否支持流式/推送、securitySchemes 与协议版本。v1.0 支持签名 card：先验签防冒充，再按 card 的 auth 走 OAuth2/JWT；「能发现」不等于「可信任」，跨组织还要配额与审计。',
    },
    {
      q: 'A2A v1.0 和 2025 年的 0.3 有哪些破坏性变化？',
      a: '三处最常踩：① 类型系统迁到 proto，用 ProtoJSON 序列化，字段和枚举名变了（working → TASK_STATE_WORKING）；② 去掉了 kind 判别字段，多态对象靠「出现了哪个成员」来区分；③ 绑定从单一 JSON-RPC 扩展为 JSON-RPC / gRPC / REST，方法名也统一为 SendMessage / GetTask / CancelTask / SendStreamingMessage 这一套。照着 2025 博客写的 parser 会静默错位，迁移要按 v1.0 的 schema 重测。',
    },
    {
      q: 'A2A 的流式 SSE 和 webhook push 怎么选？',
      a: 'SSE（SendStreamingMessage / SubscribeToTask）适合「调用方在线、要实时看进度」：一条长连接持续收 TaskStatusUpdate 和 Artifact chunk，断线用 Last-Event-ID 续。webhook push 适合「任务几分钟到几小时、调用方不想占连接」：Client 先注册 pushNotificationConfig，Remote 在状态变化时回调；要防重放（签名 + 时间戳）、要幂等（同一 eventId 去重），回调地址还要做 SSRF 白名单。',
    },
    {
      q: 'auth-required 和 input-required 有什么区别？',
      a: '两者都是中断态，但补的东西不同：input-required 缺的是业务信息（用哪个库、选哪个地址），auth-required 缺的是授权（OAuth scope、二次验证、支付确认）。处理方式也不同：前者把问题展示给用户，后者走授权流拿 token，再用同一 taskId 续传。两者都必须能超时、能取消，且不能把「等授权」当成失败重试。',
    },
  ],
};
