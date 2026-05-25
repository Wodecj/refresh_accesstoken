# Docker 启动说明

## 启动

先打开 Docker Desktop，然后在当前目录执行：

```powershell
docker compose up -d --build
```

访问：

```text
http://localhost:8766
```

## 查看状态

```powershell
docker compose ps
```

查看日志：

```powershell
docker compose logs -f refresh-accesstoken
```

## 停止和重启

```powershell
docker compose down
docker compose up -d
```

## 数据

账号和接码数据保存在当前目录的 `data/`：

```text
data/accounts.json
data/sms_numbers.json
```

迁移时保留整个项目目录，尤其是 `data/`。

## 改端口

复制 `.env.example` 为 `.env`，修改 `SERVER_PORT` 后重启：

```powershell
Copy-Item .env.example .env
notepad .env
docker compose down
docker compose up -d --build
```
