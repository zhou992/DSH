# DSH Archive Cleaner

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的本地插件：为**已归档会话**增加“永久删除”操作。

在已归档会话的“…”菜单中选择“永久删除归档会话…”，核对提示并确认后，会话及其子代理、旁支会话的完整历史会从本机存储中永久移除。此操作无法撤销。

> [!WARNING]
> 永久删除不可恢复。插件不会删除工作区目录或文件夹，也不会删除普通的会话分叉；删除前请确认目标会话。

## 目录结构

```text
.
├── README.md
├── .gitignore
└── plugins/
    └── dsh-archive-cleaner/
        ├── package.json
        ├── cordis.patch.yml
        ├── index.js             # 宿主端：带身份校验的删除接口
        ├── client.js            # 客户端：菜单项、确认弹窗、提示与焦点管理
        ├── icon.svg
        ├── locale/
        │   ├── en.json
        │   └── zh.json
        ├── tests/host.test.mjs  # 宿主端行为测试
        ├── README.md
        └── README.zh.md
```

## 环境要求

- DeepSeek Harness `0.4.0-rc.1`（插件的 `engines.dsh` 范围为 `^0.4.0-rc.1`）。
- 支持永久删除的会话存储后端。DSH 的 JSONL 会话存储支持；SQLite 后端不支持。
- 使用 DSH 的 Desktop 或 Web 图形界面。

## 安装

1. 获取本仓库：

   ```powershell
   git clone https://github.com/zhou992/DSH.git
   ```

2. 在 DeepSeek Harness 中打开“插件”页面，使用“添加插件”选择本地的 `plugins/dsh-archive-cleaner` 目录。
3. 确认插件“永久删除归档会话”已启用。

插件不包含第三方依赖，也不需要构建步骤。

## 使用

1. 在侧栏打开“筛选会话”，选择“仅显示已归档”或“全部对话（显示已归档）”。
2. 打开已归档会话的“…”菜单。
3. 点击菜单底部的“永久删除归档会话…”。
4. 核对确认框中显示的会话标题，点击“永久删除”。

只有已归档会话会出现该菜单项。宿主在执行删除前也会再次检查归档状态，未归档会话的请求会被拒绝。删除成功后，会话列表会刷新并显示成功提示。

## 行为与安全

- **只处理已归档会话**：菜单项不会出现在普通会话上；宿主端的 `POST /api/archive-cleaner.delete` 路由也会拒绝未归档的会话。
- **仅限当前已认证的 DSH 所有者**：路由注册在 DSH 的认证通道内，其他来源不能直接调用；成功与失败响应都不回传内部路径。
- **不删除外部文件**：只调用 DSH 的永久会话删除接口，不操作工作区目录及其中的文件。
- **不向智能体开放**：插件不注册智能体工具，永久删除始终由用户在界面中确认。
- **错误可恢复**：确认框会显示失败原因；可重试的错误保留“重试删除”，会话已不存在或不再归档等情况会明确说明。

删除会调用 DSH 的 `workspaceRegistry.deleteSession()`，因此会同时移除该会话的子代理与旁支会话历史。普通的会话分叉会保留。删除前，DSH 可能会停止该会话正在运行的工作，被停止的工作不会自动恢复。

## 已知限制

- 如果会话正在另一个窗口或进程中被打开，DSH 会拒绝删除；请先关闭占用它的窗口或进程再重试。
- DSH 的公开接口把“检查归档状态”和“真正删除”分成两步，二者不是原子操作。如果另一个窗口在删除已经进行时恰好取消归档，该会话仍可能被删除。删除过程中请避免在其他窗口执行归档或取消归档。
- 浏览器的视觉效果与鼠标、键盘交互未做自动化浏览器测试；宿主端行为、当前 DSH 中的插件激活和界面控件注册，以及隔离环境中的真实 DSH 删除流程均已验证。

## 测试

在插件目录运行：

```powershell
cd plugins/dsh-archive-cleaner
node tests/host.test.mjs
```

测试不需要额外依赖，覆盖路由注册、归档会话删除、未归档拒绝、非法请求、DSH 错误映射和日志异常隔离。

## 更多文档

- [中文使用与限制说明](plugins/dsh-archive-cleaner/README.zh.md)
- [English documentation](plugins/dsh-archive-cleaner/README.md)
