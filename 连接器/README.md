# 连接器模块

连接器相关页面、样式、配置校验及服务端逻辑放在本目录；`app/api/connectors/route.ts` 保持原有路由转发。

## 页面流程

- 连接器列表：搜索、服务卡片、自定义连接器入口。MasterGo 支持真实连接，其他目录项进入自定义配置。
- MCP 服务管理：搜索、展开详情、启停配置、MasterGo 检测/更新令牌/断开。
- 添加 MCP：JSON 编辑器、行号、返回、取消、校验与保存。删除 JSON 中的服务并保存可移除配置。

## 数据与能力边界

- MasterGo 继续使用现有 MCP 握手与画板导入链路。
- 通用配置使用 `mcpServers` 对象，支持 command/args/env 或 HTTP(S) url/headers。当前仅管理配置，不启动进程、不访问配置 URL，不声称已连接。
- 配置按登录用户存储在 SQLite 的 `connector_configs` 表，AES-256-GCM 加密，使用现有 CONNECTOR_ENCRYPTION_KEY 或 JWT_SECRET。编辑器中显示当前用户自己的配置，避免分享包含凭据的截图。
- 配置加载失败时禁止覆盖保存。服务端限制 50 个服务、64 KB，并校验字段类型。
- 未登录可预览界面，保存时进入现有登录流程；登录后重新打开编辑器配置。

## 验证

- `node --import tsx 连接器/configuration.test.ts`：合法远程/本地配置、字段类型、非法协议、无效结构。
- `./node_modules/.bin/tsc --noEmit --incremental false`：通过。
- 浏览器：列表、搜索、管理空态、添加编辑器、返回与关闭操作已检查。
- 未使用真实凭据验证保存往返或 MasterGo 握手；这些需要登录账户和有效令牌。
