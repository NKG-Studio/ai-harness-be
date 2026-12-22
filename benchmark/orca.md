# Orca：一次发起，按配置分发

这是给 Orca 工作区中总控 AI 的操作规范。命令中的尖括号是本次实际值，不是字面量。使用参数数组传递路径、模型 ID 和完整多行消息，禁止把题面拼进 shell 命令求值。以当前主机的 `--help` 和 JSON 回执为准。不要用已停用的 `orca orchestration run`。

## 1. 先确认能派到谁

在 Orca 工作区执行 `orca status --json`、`orca agent installed --json`，核对 A、B 所需的 Agent ID。Linux 桌面用对应的 `orca-ide`。确认目标已登录，核对当前版本是否支持 `agent launch`、`send`、`wait` 和 `read`。优先使用两端都支持的结构化 Chat。记录 Orca、Harness 版本、实际执行主机及启动方式。

- 按[总控规范](orchestrator.md)先解析两组请求。只有运行时确实支持指定 Agent 的启动参数时，才用 `--model <id> --effort <level>`；`--effort` 不能单独传。可用时用 `orca agent models --agent <id> --json` 核对模型，必要时查目标客户端的本地帮助。模型和等级都是开放字符串，不维护固定名单，不用模糊匹配或猜测替代型号。
- 不要假设 Orca 对所有 Agent 都能覆盖思考等级。如果目标不能覆盖，用已经配置且能核实的独立配置，或采用下方 OMP 分发方式。不能用提示词要求“想久一点”冒充参数，不能为 B 改写 A 的全局默认值。
- 配置或接口不支持时把受影响组记为 `blocked` 并列明缺项，不能改用总控自己的模型顶替。若 Orca 本身不可用，停止派题，指出需在运行中的 Orca 注册 CLI；不要将生成消息包算作交付。

## 2. 每组每题一个普通文件夹

创建仓库外随机命名的独立目录，只复制该题的公开输入。确认权限隔离：答题者不能读取总控、另一组、隐藏验收或历史答卷。**普通文件夹本身不是沙箱**；若宿主不能限制访问，记录隔离缺口，不宣称受控盲测。不要在题库根目录启动答题会话，也不创建 Git 分支或 worktree。

用 `orca repo add --kind folder --path <绝对路径> --json` 注册本次目录，用 `orca worktree ps --json` 确认指向该普通文件夹。下列 `--worktree path:...` 仅选择已有文件夹。禁止使用 `active` 猜目标，禁止操作非本批次的窗口。

## 3. 结构化 Chat 的单轮收发

1. 首轮用 `orca agent launch --agent <agentId> --worktree path:<绝对路径> --json`，按上节追加已支持的模型与等级参数。先启动空会话，不带 `--prompt`，防止首轮发送两次。用回执或 `orca agent list --json` 确认新会话 ID、工作目录、Agent 和 Chat 类型。记录启动请求和有效配置；不可把请求值照抄成实测值。
2. 将组内会话 ID 持久化后，仅发送本轮：`orca agent send orca_session_id:<sessionId> <本轮消息> --json`。保存请求 ID。`accepted` 仅代表受理，不能算已作答。只对 Chat 用 `agent send`，不向终端模拟粘贴消息。
3. 用 `orca agent wait <requestId> --timeout 300 --json` 等待该请求。`timed_out` 只表示仍在排队或运行，在预算内继续等待同一请求，不重新发送。`done` 后核对 `success`、请求与轮次；`shared`、`unproven`、`fenced`、`refused` 或异常回执必须核实，不能串轮或误记成功。
4. 用 `orca agent read orca_session_id:<sessionId> --json` 取回对应回答。检查本轮消息与回复匹配，立即保存原答卷、快照和证据。下一轮从步骤 2 开始，不新建、不 `/clear`、不提前入队。换题回到步骤 1。
5. 恢复时查 `orca agent show orca_session_id:<sessionId> --json` 及已有回执。已获请求 ID 的发送如需取回回执，用原参数和 `--retry-request <requestId>`；启动结果丢失时按 Orca 返回的 `--retry-launch <operationId>` 恢复。无法确认是否已发送时先标记阻塞，不盲目重发。

## 4. OMP 需要显式指定思考等级时

若当前 Orca 不能给 OMP Chat 单独传模型或等级，可由 Orca 总控在该题的普通文件夹内直接启动已登录的 OMP CLI。先核对 `omp --help` 和可用精确模型 ID。对同一 Harness 的两组采用同一启动方式，不把 Chat 与 CLI 差异当作思考等级差异。

```text
omp --cwd <题目目录> --model <provider/id> --thinking <level> --session-dir <独立会话目录> --session-id <小写UUID> -p <当前轮消息>
```

每组每题分配新 UUID 和独立会话目录，后续轮复用同一 UUID、目录和模型参数。发送前核实旧会话仍在，防止 `--session-id` 在会话丢失后静默开新。按进程退出码、回答和产物核对完成情况。会话目录不进入提交快照。启动方式或实际参数无法核实时，不作受控变量结论。

参考：[Orca CLI 命令与回执](https://orca.dev/docs/cli/reference)、[Chat 支持范围](https://orca.dev/docs/agents/native-chat)、[Orchestration 及模型参数限制](https://orca.dev/docs/cli/orchestration)。
