# 本地邮箱管理和收件查看

这是一个只绑定 `127.0.0.1` 的本地网页工具，用来导入以下格式的账号并查看 Outlook / Microsoft 邮箱收件箱：

```text
邮箱----密码----client_id----refresh_token
```

## 运行

Docker 方式：

```powershell
docker compose up -d --build
```

打开：

```text
http://localhost:8766
```

本地 Python 方式：

```powershell
python .\server.py
```

打开：

```text
http://127.0.0.1:8765
```

## 说明

- 账号保存在 `data/accounts.json`，包含邮箱、密码、client_id 和 refresh_token。
- 页面支持选择 txt/csv 文件、拖拽上传、粘贴导入、导出账号、批量删除和删除全部。
- 账号列表中的复制按钮会复制完整字段；表格里长 client_id / refresh_token 只做截断显示。
- 顶部可以在“邮箱管理”和“Codex接码”之间切换。
- Codex 接码数据保存在 `data/sms_numbers.json`，导入格式为 `手机号----取码链接`。
- Codex 接码会通过本地后端请求取码链接，解析短信记录并识别 4-8 位验证码。
- Codex 接码列表的“接码次数”按唯一验证码计数，显示当前手机号已绑定账号数量进度，满额为 3 次。
- 当前实现使用 Microsoft OAuth refresh token 换取 IMAP access token，然后连接 `outlook.office365.com:993` 读取 `INBOX`。
- “收件箱/垃圾箱”会进入邮件列表页；“垃圾箱”按钮默认读取 Outlook 的 `Junk Email` 文件夹。
- 邮件详情会自动识别 4-8 位验证码并提供复制按钮。
- 密码字段会保存，但 OAuth 收件流程不会使用它。
- HTML 邮件会在 sandboxed iframe 中显示，邮件脚本不会执行；纯文本正文会作为备用显示。
- 如果 token 刷新接口返回新的 refresh_token，会自动更新到本地数据文件。

## 常见问题

- 如果刷新失败，通常是 refresh_token 已过期、client_id 不匹配，或者当初授权没有包含 `https://outlook.office.com/IMAP.AccessAsUser.All`。
- 如果 IMAP 认证失败，确认该账号支持 Outlook.com / Microsoft 365 的 IMAP OAuth 访问，并且租户策略没有禁用 IMAP。
