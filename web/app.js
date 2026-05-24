const state = {
  accounts: [],
  selected: new Set(),
  page: 1,
  pageSize: 10,
  fileText: "",
  fileName: "",
  busy: false,
  selectedEmail: null,
  mailbox: "INBOX",
  mailboxLabel: "收件箱",
  messages: [],
  mailPage: 1,
  mailPageSize: 10,
  codeGeneration: 0,
  activeCode: "",
};

const els = {
  accountView: document.querySelector("#accountView"),
  mailView: document.querySelector("#mailView"),
  delimiterInput: document.querySelector("#delimiterInput"),
  accountSearch: document.querySelector("#accountSearch"),
  chooseFileBtn: document.querySelector("#chooseFileBtn"),
  importBtn: document.querySelector("#importBtn"),
  exportBtn: document.querySelector("#exportBtn"),
  bulkDeleteBtn: document.querySelector("#bulkDeleteBtn"),
  deleteAllBtn: document.querySelector("#deleteAllBtn"),
  pasteImportBtn: document.querySelector("#pasteImportBtn"),
  fileInput: document.querySelector("#fileInput"),
  dropZone: document.querySelector("#dropZone"),
  reloadAccountsBtn: document.querySelector("#reloadAccountsBtn"),
  accountRows: document.querySelector("#accountRows"),
  selectAll: document.querySelector("#selectAll"),
  totalInfo: document.querySelector("#totalInfo"),
  pageInfo: document.querySelector("#pageInfo"),
  pageSizeSelect: document.querySelector("#pageSizeSelect"),
  firstPageBtn: document.querySelector("#firstPageBtn"),
  prevPageBtn: document.querySelector("#prevPageBtn"),
  currentPageBtn: document.querySelector("#currentPageBtn"),
  nextPageBtn: document.querySelector("#nextPageBtn"),
  lastPageBtn: document.querySelector("#lastPageBtn"),
  jumpPageInput: document.querySelector("#jumpPageInput"),
  pasteModal: document.querySelector("#pasteModal"),
  pasteText: document.querySelector("#pasteText"),
  closePasteBtn: document.querySelector("#closePasteBtn"),
  confirmPasteBtn: document.querySelector("#confirmPasteBtn"),
  cancelPasteBtn: document.querySelector("#cancelPasteBtn"),
  backToAccountsBtn: document.querySelector("#backToAccountsBtn"),
  refreshMailBtn: document.querySelector("#refreshMailBtn"),
  currentMailboxText: document.querySelector("#currentMailboxText"),
  mailRows: document.querySelector("#mailRows"),
  mailTotalInfo: document.querySelector("#mailTotalInfo"),
  mailPageInfo: document.querySelector("#mailPageInfo"),
  mailPageSizeSelect: document.querySelector("#mailPageSizeSelect"),
  mailFirstPageBtn: document.querySelector("#mailFirstPageBtn"),
  mailPrevPageBtn: document.querySelector("#mailPrevPageBtn"),
  mailCurrentPageBtn: document.querySelector("#mailCurrentPageBtn"),
  mailNextPageBtn: document.querySelector("#mailNextPageBtn"),
  mailLastPageBtn: document.querySelector("#mailLastPageBtn"),
  mailJumpPageInput: document.querySelector("#mailJumpPageInput"),
  messageModal: document.querySelector("#messageModal"),
  closeMessageBtn: document.querySelector("#closeMessageBtn"),
  messageModalTitle: document.querySelector("#messageModalTitle"),
  messageFrom: document.querySelector("#messageFrom"),
  messageSubject: document.querySelector("#messageSubject"),
  messageDate: document.querySelector("#messageDate"),
  verificationBox: document.querySelector("#verificationBox"),
  verificationCode: document.querySelector("#verificationCode"),
  copyVerificationBtn: document.querySelector("#copyVerificationBtn"),
  messageBodyContainer: document.querySelector("#messageBodyContainer"),
  toast: document.querySelector("#toast"),
};

async function api(path, options = {}) {
  const headers = options.headers ? { ...options.headers } : {};
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let payload = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(text);
    }
  }
  if (!res.ok) {
    const detail = payload.detail ? `：${payload.detail}` : "";
    throw new Error(`${payload.error || "请求失败"}${detail}`);
  }
  return payload;
}

function showToast(message, type = "info") {
  els.toast.textContent = message;
  els.toast.classList.toggle("error", type === "error");
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    els.toast.classList.remove("show");
  }, 3200);
}

function setBusy(value) {
  state.busy = value;
  for (const el of [
    els.chooseFileBtn,
    els.importBtn,
    els.exportBtn,
    els.bulkDeleteBtn,
    els.deleteAllBtn,
    els.pasteImportBtn,
    els.reloadAccountsBtn,
    els.confirmPasteBtn,
    els.refreshMailBtn,
  ]) {
    if (el) el.disabled = value;
  }
  syncActionState();
}

function syncActionState() {
  const hasAccounts = state.accounts.length > 0;
  els.exportBtn.disabled = state.busy || !hasAccounts;
  els.deleteAllBtn.disabled = state.busy || !hasAccounts;
  els.bulkDeleteBtn.disabled = state.busy || state.selected.size === 0;
  els.refreshMailBtn.disabled = state.busy || !state.selectedEmail;
}

function delimiter() {
  return els.delimiterInput.value || "----";
}

function filteredAccounts() {
  const keyword = els.accountSearch.value.trim().toLowerCase();
  if (!keyword) return state.accounts;
  return state.accounts.filter((account) => {
    return (
      account.email.toLowerCase().includes(keyword) ||
      account.client_id.toLowerCase().includes(keyword) ||
      account.refresh_token.toLowerCase().includes(keyword)
    );
  });
}

function currentPageData() {
  const rows = filteredAccounts();
  const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
  if (state.page > totalPages) state.page = totalPages;
  if (state.page < 1) state.page = 1;
  const start = (state.page - 1) * state.pageSize;
  return {
    rows,
    visible: rows.slice(start, start + state.pageSize),
    totalPages,
    start,
  };
}

function currentMailPageData() {
  const totalPages = Math.max(1, Math.ceil(state.messages.length / state.mailPageSize));
  if (state.mailPage > totalPages) state.mailPage = totalPages;
  if (state.mailPage < 1) state.mailPage = 1;
  const start = (state.mailPage - 1) * state.mailPageSize;
  return {
    visible: state.messages.slice(start, start + state.mailPageSize),
    totalPages,
    start,
  };
}

function textOrDash(value) {
  return value ? String(value) : "-";
}

function truncateSecret(value, head = 18, tail = 4) {
  if (!value) return "-";
  const text = String(value);
  if (text.length <= head + tail + 3) return text;
  return `${text.slice(0, head)}...${text.slice(-tail)}`;
}

function formatIsoDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString();
}

function formatBytes(value) {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

async function copyText(value, label) {
  if (!value) {
    showToast(`${label}为空`, "error");
    return;
  }
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  showToast(`${label}已复制`);
}

function copyButton(value, label) {
  const button = document.createElement("button");
  button.className = "copy-button";
  button.type = "button";
  button.title = `复制${label}`;
  button.textContent = "⧉";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    copyText(value, label);
  });
  return button;
}

function secretCell(value, label) {
  const wrap = document.createElement("span");
  wrap.className = label === "密码" ? "password-cell" : label === "客户ID" ? "client-cell" : "token-cell";

  const chip = document.createElement("span");
  chip.className = "secret-chip";
  chip.title = textOrDash(value);
  chip.textContent = label === "密码" ? textOrDash(value) : truncateSecret(value);

  wrap.append(chip, copyButton(value, label));
  return wrap;
}

function statusPill(account) {
  const pill = document.createElement("span");
  pill.className = "status-pill unknown";

  if (!account.last_token_at || !account.last_token_expires_in) {
    pill.textContent = "有效期未知";
    return pill;
  }

  const refreshedAt = new Date(account.last_token_at).getTime();
  const expiresAt = refreshedAt + Number(account.last_token_expires_in) * 1000;
  const remainingMs = expiresAt - Date.now();
  if (remainingMs > 0) {
    pill.className = "status-pill ok";
    const minutes = Math.max(1, Math.ceil(remainingMs / 60000));
    pill.textContent = `剩余 ${minutes} 分钟`;
  } else {
    pill.textContent = "令牌需刷新";
  }
  return pill;
}

function actionButton(text, className, onClick) {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function renderAccounts() {
  const { rows, visible, totalPages, start } = currentPageData();
  els.accountRows.replaceChildren();

  if (!visible.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = state.accounts.length ? "没有匹配的邮箱账号。" : "还没有导入邮箱账号。";
    tr.append(td);
    els.accountRows.append(tr);
  } else {
    visible.forEach((account, index) => {
      const tr = document.createElement("tr");

      const checkTd = document.createElement("td");
      checkTd.className = "check-col";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = state.selected.has(account.email);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          state.selected.add(account.email);
        } else {
          state.selected.delete(account.email);
        }
        renderAccounts();
      });
      checkTd.append(checkbox);

      const numTd = document.createElement("td");
      numTd.className = "num-col";
      numTd.textContent = String(start + index + 1);

      const emailTd = document.createElement("td");
      const emailWrap = document.createElement("span");
      emailWrap.className = "email-cell";
      const emailText = document.createElement("span");
      emailText.textContent = account.email;
      emailWrap.append(emailText, copyButton(account.email, "邮箱"));
      emailTd.append(emailWrap);

      const passwordTd = document.createElement("td");
      passwordTd.append(secretCell(account.password, "密码"));

      const clientTd = document.createElement("td");
      clientTd.append(secretCell(account.client_id, "客户ID"));

      const tokenTd = document.createElement("td");
      tokenTd.append(secretCell(account.refresh_token, "令牌"));

      const statusTd = document.createElement("td");
      statusTd.append(statusPill(account));

      const actionsTd = document.createElement("td");
      const actions = document.createElement("div");
      actions.className = "row-actions";
      actions.append(
        actionButton("收件箱", "btn primary", () => openMailbox(account.email, "INBOX", "收件箱")),
        actionButton("垃圾箱", "btn primary", () => openMailbox(account.email, "Junk Email", "垃圾箱")),
        actionButton("删除", "btn danger", () => deleteAccount(account.email)),
      );
      actionsTd.append(actions);

      tr.append(checkTd, numTd, emailTd, passwordTd, clientTd, tokenTd, statusTd, actionsTd);
      els.accountRows.append(tr);
    });
  }

  const visibleEmails = visible.map((account) => account.email);
  const checkedVisible = visibleEmails.filter((email) => state.selected.has(email)).length;
  els.selectAll.checked = visibleEmails.length > 0 && checkedVisible === visibleEmails.length;
  els.selectAll.indeterminate = checkedVisible > 0 && checkedVisible < visibleEmails.length;
  els.totalInfo.textContent = `共 ${rows.length} 条`;
  els.pageInfo.textContent = `${state.page}/${totalPages} 页`;
  els.currentPageBtn.textContent = String(state.page);
  els.jumpPageInput.value = String(state.page);
  els.firstPageBtn.disabled = state.page <= 1;
  els.prevPageBtn.disabled = state.page <= 1;
  els.nextPageBtn.disabled = state.page >= totalPages;
  els.lastPageBtn.disabled = state.page >= totalPages;
  syncActionState();
}

async function loadAccounts() {
  try {
    setBusy(true);
    const payload = await api("/api/accounts");
    state.accounts = payload.accounts || [];
    const existing = new Set(state.accounts.map((account) => account.email));
    state.selected = new Set([...state.selected].filter((email) => existing.has(email)));
    renderAccounts();
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function importText(text, sourceLabel = "文本") {
  const trimmed = text.trim();
  if (!trimmed) {
    showToast("没有可导入的数据。", "error");
    return;
  }

  try {
    setBusy(true);
    const result = await api("/api/accounts/import", {
      method: "POST",
      body: JSON.stringify({ text: trimmed, delimiter: delimiter() }),
    });
    state.fileText = "";
    state.fileName = "";
    await loadAccounts();
    const skipped = result.skipped?.length ? `，跳过 ${result.skipped.length} 行` : "";
    showToast(`${sourceLabel}导入完成：新增 ${result.created}，更新 ${result.updated}${skipped}`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function handleFile(file) {
  if (!file) return;
  try {
    state.fileText = await file.text();
    state.fileName = file.name;
    showToast(`已选择 ${file.name}，点击“导入邮箱”开始导入`);
  } catch (error) {
    showToast(`读取文件失败：${error.message}`, "error");
  }
}

async function exportAccounts() {
  try {
    setBusy(true);
    const payload = await api(`/api/accounts/export?delimiter=${encodeURIComponent(delimiter())}`);
    const blob = new Blob([payload.text || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = payload.filename || "accounts.txt";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("邮箱账号已导出。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteAccount(email) {
  if (!window.confirm(`删除 ${email}？`)) return;
  try {
    setBusy(true);
    await api(`/api/accounts/${encodeURIComponent(email)}`, { method: "DELETE" });
    state.selected.delete(email);
    await loadAccounts();
    showToast("账号已删除。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function bulkDelete() {
  const emails = [...state.selected];
  if (!emails.length) {
    showToast("请先勾选账号。", "error");
    return;
  }
  if (!window.confirm(`删除已选择的 ${emails.length} 个账号？`)) return;

  try {
    setBusy(true);
    const result = await api("/api/accounts/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ emails }),
    });
    state.selected.clear();
    await loadAccounts();
    showToast(`已删除 ${result.removed} 个账号。`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteAll() {
  if (!state.accounts.length) return;
  if (!window.confirm(`删除全部 ${state.accounts.length} 个账号？此操作不可撤销。`)) return;

  try {
    setBusy(true);
    const result = await api("/api/accounts/delete-all", { method: "POST" });
    state.selected.clear();
    await loadAccounts();
    showToast(`已删除 ${result.removed} 个账号。`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function openPasteModal() {
  els.pasteModal.hidden = false;
  window.setTimeout(() => els.pasteText.focus(), 0);
}

function closePasteModal() {
  els.pasteModal.hidden = true;
}

function showAccountView() {
  els.mailView.classList.add("view-hidden");
  els.accountView.classList.remove("view-hidden");
  state.codeGeneration += 1;
  state.selectedEmail = null;
  state.messages = [];
  state.mailPage = 1;
  closeMessageModal();
  window.scrollTo({ top: 0, behavior: "instant" });
  syncActionState();
}

function openMailbox(email, mailbox, label) {
  state.selectedEmail = email;
  state.mailbox = mailbox;
  state.mailboxLabel = label;
  state.messages = [];
  state.mailPage = 1;
  els.accountView.classList.add("view-hidden");
  els.mailView.classList.remove("view-hidden");
  renderMailRows();
  syncMailboxHeader();
  window.scrollTo({ top: 0, behavior: "instant" });
  loadMailbox();
}

function syncMailboxHeader() {
  els.currentMailboxText.textContent = state.selectedEmail
    ? `${state.selectedEmail} - ${state.mailboxLabel}`
    : "-";
  syncActionState();
}

async function loadMailbox() {
  if (!state.selectedEmail) return;
  try {
    setBusy(true);
    state.codeGeneration += 1;
    state.messages = [];
    state.mailPage = 1;
    renderMailLoading("正在读取邮件列表...");

    const payload = await api(
      `/api/accounts/${encodeURIComponent(state.selectedEmail)}/inbox?mailbox=${encodeURIComponent(state.mailbox)}&limit=100`,
    );
    state.messages = payload.messages || [];
    renderMailRows();
    showToast(`已加载 ${state.messages.length} / ${payload.total || 0} 封邮件。`);
  } catch (error) {
    renderMailLoading(error.message);
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function renderMailLoading(text) {
  els.mailRows.replaceChildren();
  const tr = document.createElement("tr");
  tr.className = "empty-row";
  const td = document.createElement("td");
  td.colSpan = 5;
  td.textContent = text;
  tr.append(td);
  els.mailRows.append(tr);
  renderMailPager();
}

function renderMailRows() {
  const { visible } = currentMailPageData();
  els.mailRows.replaceChildren();

  if (!visible.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = state.selectedEmail ? "没有加载到邮件。" : "请选择邮箱账号。";
    tr.append(td);
    els.mailRows.append(tr);
  } else {
    for (const message of visible) {
      const tr = document.createElement("tr");

      const fromTd = document.createElement("td");
      fromTd.textContent = message.from || "(未知发件人)";

      const subjectTd = document.createElement("td");
      subjectTd.textContent = message.subject || "(无主题)";

      const dateTd = document.createElement("td");
      dateTd.textContent = formatIsoDate(message.date_iso || message.date);

      const codeTd = document.createElement("td");
      codeTd.className = "mail-code-col";
      codeTd.id = `mail-code-${message.uid}`;
      renderCodeCell(codeTd, message);

      const actionTd = document.createElement("td");
      actionTd.className = "mail-action-col";
      actionTd.append(actionButton("查看", "btn primary", () => viewMessage(message.uid)));

      tr.append(fromTd, subjectTd, dateTd, codeTd, actionTd);
      els.mailRows.append(tr);
    }
  }

  renderMailPager();
  hydrateVisibleVerificationCodes(visible);
}

function renderCodeCell(cell, message) {
  cell.replaceChildren();

  if (message.verification_code) {
    const wrap = document.createElement("span");
    wrap.className = "code-wrap";

    const pill = document.createElement("span");
    pill.className = "code-pill";
    pill.textContent = message.verification_code;

    wrap.append(pill, copyButton(message.verification_code, "验证码"));
    cell.append(wrap);
    return;
  }

  const span = document.createElement("span");
  span.className = "code-empty";
  if (message.verification_status === "loading" || message.verification_status === "queued") {
    span.textContent = "识别中";
  } else if (message.verification_status === "error") {
    span.textContent = "失败";
  } else if (message.verification_status === "done") {
    span.textContent = "-";
  } else {
    span.textContent = "识别中";
  }
  cell.append(span);
}

function updateCodeCell(message) {
  const cell = document.querySelector(`#mail-code-${message.uid}`);
  if (cell) renderCodeCell(cell, message);
}

function hydrateVisibleVerificationCodes(messages) {
  const targets = messages.filter((message) => {
    if (message.verification_status) return false;
    message.verification_status = "queued";
    updateCodeCell(message);
    return true;
  });
  if (!targets.length || !state.selectedEmail) return;

  const generation = state.codeGeneration;
  window.setTimeout(() => loadVerificationCodes(targets, generation), 0);
}

async function loadVerificationCodes(messages, generation) {
  const targets = messages.filter((message) => message.verification_status === "queued");
  if (!targets.length || !state.selectedEmail) return;

  for (const message of targets) {
    message.verification_status = "loading";
    updateCodeCell(message);
  }

  try {
    const uids = targets.map((message) => message.uid).join(",");
    const payload = await api(
      `/api/accounts/${encodeURIComponent(state.selectedEmail)}/codes?mailbox=${encodeURIComponent(state.mailbox)}&uids=${encodeURIComponent(uids)}`,
    );
    if (generation !== state.codeGeneration) return;

    for (const message of targets) {
      message.verification_code = payload.codes?.[message.uid] || "";
      message.verification_status = "done";
      updateCodeCell(message);
    }
  } catch {
    if (generation !== state.codeGeneration) return;
    for (const message of targets) {
      message.verification_status = "error";
      updateCodeCell(message);
    }
  }
}

function renderMailPager() {
  const totalPages = Math.max(1, Math.ceil(state.messages.length / state.mailPageSize));
  els.mailTotalInfo.textContent = `共 ${state.messages.length} 条`;
  els.mailPageInfo.textContent = `${state.mailPage}/${totalPages} 页`;
  els.mailCurrentPageBtn.textContent = String(state.mailPage);
  els.mailJumpPageInput.value = String(state.mailPage);
  els.mailFirstPageBtn.disabled = state.mailPage <= 1;
  els.mailPrevPageBtn.disabled = state.mailPage <= 1;
  els.mailNextPageBtn.disabled = state.mailPage >= totalPages;
  els.mailLastPageBtn.disabled = state.mailPage >= totalPages;
}

function goToPage(page) {
  const totalPages = currentPageData().totalPages;
  state.page = Math.min(totalPages, Math.max(1, page));
  renderAccounts();
}

function goToMailPage(page) {
  const totalPages = currentMailPageData().totalPages;
  state.mailPage = Math.min(totalPages, Math.max(1, page));
  renderMailRows();
}

async function viewMessage(uid) {
  if (!state.selectedEmail || !uid) return;
  try {
    setBusy(true);
    const message = await fetchMessageDetail(uid);
    const cached = state.messages.find((item) => item.uid === uid);
    if (cached && !cached.verification_code) {
      cached.verification_code = extractVerificationCode(message) || "";
      cached.verification_status = "done";
      updateCodeCell(cached);
    }
    renderMessageModal(message);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function fetchMessageDetail(uid) {
  const payload = await api(
    `/api/accounts/${encodeURIComponent(state.selectedEmail)}/message/${encodeURIComponent(uid)}?mailbox=${encodeURIComponent(state.mailbox)}`,
  );
  return payload.message;
}

function renderMessageModal(message) {
  els.messageModalTitle.textContent = message.subject || "(无主题)";
  els.messageFrom.textContent = message.from || "(未知发件人)";
  els.messageSubject.textContent = message.subject || "(无主题)";
  els.messageDate.textContent = formatIsoDate(message.date_iso || message.date);

  const code = extractVerificationCode(message);
  state.activeCode = code;
  els.verificationBox.hidden = !code;
  els.verificationCode.textContent = code || "";

  els.messageBodyContainer.replaceChildren();
  if (message.body_html) {
    const frame = document.createElement("iframe");
    frame.className = "email-frame";
    frame.title = "邮件 HTML 内容";
    frame.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.srcdoc = buildEmailFrame(message.body_html);
    els.messageBodyContainer.append(frame);
  } else {
    const pre = document.createElement("pre");
    pre.className = "body-box";
    pre.textContent = message.body || "(没有可显示的正文)";
    els.messageBodyContainer.append(pre);
  }

  if (message.attachments && message.attachments.length) {
    const attachments = document.createElement("div");
    attachments.className = "attachment-list";
    for (const attachment of message.attachments) {
      const pill = document.createElement("span");
      pill.className = "attachment-pill";
      pill.textContent = `${attachment.filename} · ${formatBytes(attachment.size)}`;
      attachments.append(pill);
    }
    els.messageBodyContainer.prepend(attachments);
  }

  els.messageModal.hidden = false;
}

function buildEmailFrame(bodyHtml) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <base target="_blank" />
    <style>
      html, body { margin: 0; padding: 0; background: #fff; color: #111827; }
      body { font-family: Arial, "Microsoft YaHei", sans-serif; font-size: 14px; line-height: 1.5; }
      img { max-width: 100%; height: auto; }
      table { max-width: 100%; }
      a { color: #5876f7; }
      .mail-content { padding: 0; overflow-wrap: anywhere; }
    </style>
  </head>
  <body><div class="mail-content">${bodyHtml}</div></body>
</html>`;
}

function extractVerificationCode(message) {
  const text = `${message.subject || ""}\n${message.preview || ""}\n${message.body || ""}`;
  const compact = text.replace(/\s+/g, " ");
  const patterns = [
    /(?:验证码|验证代码|登录代码|临时验证码|校验码|安全代码|code|verification code|login code|security code|passcode)[^\d]{0,80}(\d[\d\s-]{2,12}\d)/i,
    /\b(\d{6})\b/,
    /\b(\d{4,8})\b/,
  ];

  for (const pattern of patterns) {
    const match = compact.match(pattern);
    if (!match) continue;
    const digits = match[1].replace(/\D/g, "");
    if (digits.length >= 4 && digits.length <= 8) return digits;
  }
  return "";
}

function closeMessageModal() {
  els.messageModal.hidden = true;
  els.messageBodyContainer.replaceChildren();
  state.activeCode = "";
}

els.chooseFileBtn.addEventListener("click", () => els.fileInput.click());
els.fileInput.addEventListener("change", () => handleFile(els.fileInput.files?.[0]));
els.importBtn.addEventListener("click", () => {
  if (state.fileText) {
    importText(state.fileText, state.fileName || "文件");
  } else {
    openPasteModal();
  }
});
els.exportBtn.addEventListener("click", exportAccounts);
els.bulkDeleteBtn.addEventListener("click", bulkDelete);
els.deleteAllBtn.addEventListener("click", deleteAll);
els.pasteImportBtn.addEventListener("click", openPasteModal);
els.reloadAccountsBtn.addEventListener("click", loadAccounts);

els.accountSearch.addEventListener("input", () => {
  state.page = 1;
  renderAccounts();
});
els.pageSizeSelect.addEventListener("change", () => {
  state.pageSize = Number(els.pageSizeSelect.value);
  state.page = 1;
  renderAccounts();
});
els.selectAll.addEventListener("change", () => {
  const { visible } = currentPageData();
  for (const account of visible) {
    if (els.selectAll.checked) {
      state.selected.add(account.email);
    } else {
      state.selected.delete(account.email);
    }
  }
  renderAccounts();
});
els.firstPageBtn.addEventListener("click", () => goToPage(1));
els.prevPageBtn.addEventListener("click", () => goToPage(state.page - 1));
els.nextPageBtn.addEventListener("click", () => goToPage(state.page + 1));
els.lastPageBtn.addEventListener("click", () => goToPage(currentPageData().totalPages));
els.jumpPageInput.addEventListener("change", () => goToPage(Number(els.jumpPageInput.value) || 1));

els.closePasteBtn.addEventListener("click", closePasteModal);
els.cancelPasteBtn.addEventListener("click", closePasteModal);
els.confirmPasteBtn.addEventListener("click", async () => {
  await importText(els.pasteText.value, "粘贴文本");
  closePasteModal();
});
els.pasteModal.addEventListener("click", (event) => {
  if (event.target === els.pasteModal) closePasteModal();
});

els.backToAccountsBtn.addEventListener("click", showAccountView);
els.refreshMailBtn.addEventListener("click", loadMailbox);
els.mailPageSizeSelect.addEventListener("change", () => {
  state.mailPageSize = Number(els.mailPageSizeSelect.value);
  state.mailPage = 1;
  renderMailRows();
});
els.mailFirstPageBtn.addEventListener("click", () => goToMailPage(1));
els.mailPrevPageBtn.addEventListener("click", () => goToMailPage(state.mailPage - 1));
els.mailNextPageBtn.addEventListener("click", () => goToMailPage(state.mailPage + 1));
els.mailLastPageBtn.addEventListener("click", () => goToMailPage(currentMailPageData().totalPages));
els.mailJumpPageInput.addEventListener("change", () => goToMailPage(Number(els.mailJumpPageInput.value) || 1));

els.closeMessageBtn.addEventListener("click", closeMessageModal);
els.copyVerificationBtn.addEventListener("click", () => copyText(state.activeCode, "验证码"));
els.messageModal.addEventListener("click", (event) => {
  if (event.target === els.messageModal) closeMessageModal();
});

for (const eventName of ["dragenter", "dragover"]) {
  els.dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.dropZone.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  els.dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.dropZone.classList.remove("dragging");
  });
}
els.dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  handleFile(file);
});
els.dropZone.addEventListener("click", () => els.fileInput.click());

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!els.pasteModal.hidden) closePasteModal();
  if (!els.messageModal.hidden) closeMessageModal();
});

loadAccounts();
