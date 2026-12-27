# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.1] - 2026-12-27

### Fixed
- 修复从「重要记录」详情/快捷复制弹窗点击「编辑」时，编辑弹窗被遮挡在详情弹窗下方的问题（提升 `#vaultEditModal` 的 `z-index` 层级）。
- 双弹窗叠加时按 `Esc` 优先仅关闭顶层编辑弹窗，保留下方详情弹窗。

## [0.2.0] - 2026-12-27

### Added
- **重要记录模块（Vault）**：支持保存面板凭据、API Key、卡密、恢复码等多行重要文本，置于顶部导航首位并作为默认视图。
- **拖动排序与持久化**：支持表格行直接上下拖动调整顺序，通过 `POST /api/vault/reorder` 持久化保存。
- **实用凭据能力**：支持分类筛选、全文检索、列表隐藏明文、详情页自动识别 `Key: Value` 与 `----` 卡密分段实现一键逐项复制、JSON/TXT 导入导出以及修改前自动快照备份（`data/vault_items.backup.json`）。
- **工程化与自动化体系**：
  - 新增 `pyproject.toml`、`.editorconfig`、`.gitattributes` 与统一版本号管理（`APP_VERSION` 暴露于 `/api/health` 与 `--version`）。
  - 新增 `tests/` 自动化测试套件，覆盖存储层、解析器、HTTP API 集成测试与前端 DOM/语法完整性校验。
  - 新增 GitHub Actions CI（`.github/workflows/ci.yml`）与 Tag 自动发布流水线（`.github/workflows/release.yml`，支持 GHCR 多架构镜像与 Release 归档包）。
  - 新增跨平台开发脚本 `Makefile` 与 `scripts/dev.ps1`。

### Fixed
- `HTMLTextExtractor` 过滤 `<script>` 与 `<style>` 标签内容，避免样式/脚本文本混入邮件纯文本预览与验证码提取。

## [0.1.0] - 2026-05-27

### Added
- Microsoft OAuth IMAP 邮箱管理与收件箱/垃圾箱查看、验证码自动提取。
- Codex 接码管理、短信验证码提取、接码次数统计与已绑账号管理。
- Docker 与 `docker-compose.yml` 本地一键部署支持。
