/** 知识补强 X：沙箱隔离边界、逃逸面与资源限制 */
export const DEEP_EXTRA12 = {
  sandbox: [
    {
      q: '容器隔离的边界到底在哪？',
      a: 'namespace 隔离「看见什么」、cgroup 限制「用多少」，但容器与宿主共享内核：内核漏洞、特权容器、错误挂载都可能穿透。需要更强隔离时用用户态内核（gVisor）或 microVM（Firecracker），代价是启动与 syscall 兼容性；安全等级要按「代码是否可信」选，不是一律上最重。',
    },
    {
      q: '为什么静态检查拦不住恶意代码？',
      a: '生成的代码可以 base64 解码后 exec、字符串拼接 import、从依赖里间接触发危险调用，静态规则永远滞后。静态检查只能当第一道过滤（省资源、挡低级错误），真正的边界是运行时的能力：文件系统挂载、网络命名空间、seccomp/landlock、非 root 与只读根。',
    },
    {
      q: '最常见的逃逸面有哪些？',
      a: '挂载 docker.sock（等于把宿主机控制权交出去）、--privileged、挂载宿主目录（/、/proc、/var/run）、以 root 运行、以及未限制的 cap_sys_admin。审计时先看这五项，再谈内核漏洞；把 socket 与宿主目录拿掉，能消掉绝大多数「一行代码逃逸」。',
    },
    {
      q: '资源限制具体怎么设？',
      a: 'cgroup v2：cpu.max（核数）、memory.max（OOM 边界）、pids.max（防 fork 炸弹）、io.max（磁盘）；再加墙钟超时（到点杀整个进程组，不只杀父进程）、tmpfs/磁盘配额、文件描述符上限。没有 pids 限制时，一个 fork 循环就能拖垮宿主。',
    },
    {
      q: '给 agent 的沙箱列一份最小清单？',
      a: '每任务一次性容器；非 root、只读根、独立 tmpfs 工作区；默认无网，需要时走出口代理与域名白名单；seccomp/landlock 限制 syscall；CPU/内存/pids/超时四件套；密钥不落盘（用短期令牌/代理注入）；所有命令与产出留审计日志，支持按 trace 回放。',
    },
  ],
};
