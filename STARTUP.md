# Docker 启动与运维说明

## 启动

先打开 Docker Desktop，然后在项目根目录执行：

```powershell
docker compose up -d --build
```

访问：

```text
http://localhost:8766
```

也可使用项目脚本：

```powershell
.\scripts\dev.ps1 up
.\scripts\dev.ps1 smoke
```

> 若网络访问 Docker Hub 元数据超时但本地已缓存基础镜像，可附加 `-ClassicBuild`：
> `.\scripts\dev.ps1 up -ClassicBuild`

## 查看状态与日志

```powershell
docker compose ps
docker compose logs -f refresh-accesstoken
```

健康检查接口：

```text
http://127.0.0.1:8766/api/health
```

## 停止与重启

```powershell
docker compose down
docker compose up -d
```

## 数据目录与备份

所有持久化数据保存在当前目录的 `data/` 中（已通过卷挂载到容器 `/app/data`）：

```text
data/vault_items.json         # 重要记录
data/vault_items.backup.json  # 重要记录修改前自动备份
data/accounts.json            # 邮箱账号
data/sms_numbers.json         # Codex 接码号码与绑定记录
```

迁移机器时保留整个项目目录，尤其是 `data/`。也可以直接在页面的 **重要记录** 中点击「备份 JSON」下载完整备份。

## 修改端口或监听地址

复制 `.env.example` 为 `.env`，修改 `SERVER_PORT` 或 `BIND_HOST` 后重启：

```powershell
Copy-Item .env.example .env
notepad .env
docker compose down
docker compose up -d --build
```
