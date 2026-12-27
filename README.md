# refresh_accesstoken

一个零第三方运行时依赖、仅绑定本地回环地址（默认 `127.0.0.1`）的个人本地 Web 工作台，集成了三个日常高频模块：

1. **重要记录**：长期保存面板安装信息、API Key、卡密、恢复码等“仅显示一次”的重要凭据，支持拖动排序、分类筛选、全文检索、列表隐藏明文、自动字段逐项复制、JSON/TXT 备份导入，以及修改前自动快照备份。
2. **邮箱管理**：批量导入/导出 Outlook / Microsoft OAuth 邮箱账号（`邮箱----密码----client_id----refresh_token`），自动刷新 `refresh_token`，通过 IMAP 读取收件箱与垃圾箱，并在邮件列表与详情中自动识别 4–8 位验证码。
3. **Codex 接码**：管理手机号与取码链接（`手机号----取码链接`），后端拉取短信记录并提取验证码，支持按唯一验证码统计使用次数与记录已绑账号（上限 3 个）。

---

## 目录结构

```text
refresh_accesstoken/
├── server.py                 # 纯 Python 标准库后端服务与持久化存储
├── web/                      # 原生前端静态资源（HTML / CSS / JS）
│   ├── index.html
│   ├── app.js
│   └── styles.css
├── tests/                    # 自动化测试套件（存储层 / 解析器 / HTTP API / 前端完整性）
├── scripts/
│   └── dev.ps1               # Windows PowerShell 开发、测试、构建与打包脚本
├── .github/workflows/
│   ├── ci.yml                # Push / PR 自动检查、测试与 Docker 冒烟验证
│   └── release.yml           # Tag 发布（GHCR 多架构镜像 + GitHub Release 归档包）
├── data/                     # 本地持久化数据目录（已被 .gitignore 排除，永不入库）
├── Dockerfile
├── docker-compose.yml
├── Makefile
├── pyproject.toml
├── STARTUP.md
└── CHANGELOG.md
```

---

## 快速运行

### 方式一：Docker Compose（推荐）

```powershell
docker compose up -d --build
```

访问：`http://localhost:8766`

> 如果本机网络访问 Docker Hub 元数据受限且已有基础镜像缓存，可使用：
> `.\scripts\dev.ps1 up -ClassicBuild`

更多 Docker 运维命令见 [STARTUP.md](./STARTUP.md)。

### 方式二：本地 Python 直接运行（需 Python 3.11+）

```powershell
python .\server.py --host 127.0.0.1 --port 8765
```

访问：`http://127.0.0.1:8765`

支持通过环境变量或参数配置：

| 参数 / 环境变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `--host` / `APP_HOST` | `127.0.0.1` | 服务监听地址 |
| `--port` / `APP_PORT` | `8765` | 服务监听端口 |
| `--data-dir` / `REFRESH_DATA_DIR` | `./data` | 数据文件目录 |
| `--version` | - | 输出当前版本号 |

---

## 开发与测试

项目运行时**零第三方依赖**，开发测试仅依赖 `pytest`（可选 `ruff`、`node`）：

```powershell
# Windows PowerShell 一键全量检查（语法 + 前端校验 + pytest）
.\scripts\dev.ps1 check

# 仅运行测试
.\scripts\dev.ps1 test

# 本地启动开发服务
.\scripts\dev.ps1 run

# 构建并启动容器 + 健康检查
.\scripts\dev.ps1 up
.\scripts\dev.ps1 smoke

# 本地生成发行压缩包到 dist/
.\scripts\dev.ps1 package
```

Linux / macOS 也可直接使用 `make`：

```bash
make check
make test
make up
make smoke
```

---

## 持续集成与发布流程

### 1. 自动 CI（`.github/workflows/ci.yml`）

每次 `push` 到 `master`/`main` 或提交 Pull Request 时自动运行：
- Python 语法编译检查与 `ruff` 静态检查
- 前端 `web/app.js` 语法检查 + HTML/JS DOM ID 一致性校验
- `pytest` 单元测试与本地 HTTP API 端到端集成测试
- Docker 镜像构建与容器 `/api/health` 冒烟测试

### 2. 版本发布（`.github/workflows/release.yml`）

发布新版本步骤：

1. 同步更新版本号：`pyproject.toml` 中的 `version`、`server.py` 中的 `APP_VERSION` 以及 `docker-compose.yml` 中的默认 `APP_VERSION`（测试套件 `test_version_matches_pyproject` 会强制校验一致性）。
2. 在 `CHANGELOG.md` 中补充变更记录。
3. 运行 `.\scripts\dev.ps1 check` 确认全绿后提交并打标签：

```powershell
git tag -a v0.2.0 -m "Release v0.2.0"
git push origin master
git push origin v0.2.0
```

推送 `v*.*.*` 标签后，GitHub Actions 会自动：
- 校验 Tag 与 `pyproject.toml` / `server.py` 版本一致并跑完所有测试；
- 构建并推送 `linux/amd64` + `linux/arm64` 多架构镜像至 `ghcr.io/wodecj/refresh_accesstoken`；
- 打包不含运行数据的 `.tar.gz`、`.zip` 与 `SHA256SUMS.txt`，自动创建 GitHub Release。

---

## 数据安全与隐私说明

- 所有敏感运行数据均保存在 `data/` 目录：
  - `data/vault_items.json`（及修改前自动备份 `data/vault_items.backup.json`）
  - `data/accounts.json`
  - `data/sms_numbers.json`
- `.gitignore` 已忽略 `data/*`（仅保留 `data/.gitkeep`）和 `.env`，请勿手动强制提交个人凭据文件。
- 邮件 HTML 预览在 sandboxed `iframe` 中渲染，后端响应统一附带 CSP、`X-Content-Type-Options: nosniff` 与 `Referrer-Policy: no-referrer`。

---

## 常见问题

- **令牌刷新失败**：通常是 `refresh_token` 已过期、`client_id` 不匹配，或授权时未包含 `https://outlook.office.com/IMAP.AccessAsUser.All`。
- **IMAP 认证失败**：确认目标账号允许 Outlook.com / Microsoft 365 的 IMAP OAuth 访问，且租户策略未禁用 IMAP。
