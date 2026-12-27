const SMS_NO_MESSAGE_TEXT = "no丨暂时没有收到消息";

const state = {
  accounts: [],
  selected: new Set(),
  smsNumbers: [],
  smsSelected: new Set(),
  vaultItems: [],
  vaultSelected: new Set(),
  page: 1,
  pageSize: 10,
  smsPage: 1,
  smsPageSize: 10,
  vaultPage: 1,
  vaultPageSize: 10,
  accountSort: "created_desc",
  smsSort: "created_desc",
  vaultCategory: "",
  vaultSort: "custom",
  vaultDragId: null,
  fileText: "",
  fileName: "",
  smsFileText: "",
  smsFileName: "",
  busy: false,
  selectedEmail: null,
  mailbox: "INBOX",
  mailboxLabel: "收件箱",
  messages: [],
  mailPage: 1,
  mailPageSize: 10,
  codeGeneration: 0,
  activeCode: "",
  activeSmsBindingPhone: "",
  vaultEditingId: null,
  vaultDetailId: null,
  vaultDetailRevealed: false,
};

const els = {
  accountView: document.querySelector("#accountView"),
  smsView: document.querySelector("#smsView"),
  vaultView: document.querySelector("#vaultView"),
  mailView: document.querySelector("#mailView"),
  showAccountTab: document.querySelector("#showAccountTab"),
  showSmsTab: document.querySelector("#showSmsTab"),
  showVaultTab: document.querySelector("#showVaultTab"),
  showAccountTabFromSms: document.querySelector("#showAccountTabFromSms"),
  showSmsTabFromSms: document.querySelector("#showSmsTabFromSms"),
  showVaultTabFromSms: document.querySelector("#showVaultTabFromSms"),
  showAccountTabFromVault: document.querySelector("#showAccountTabFromVault"),
  showSmsTabFromVault: document.querySelector("#showSmsTabFromVault"),
  showVaultTabFromVault: document.querySelector("#showVaultTabFromVault"),
  delimiterInput: document.querySelector("#delimiterInput"),
  accountSearch: document.querySelector("#accountSearch"),
  accountSortSelect: document.querySelector("#accountSortSelect"),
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
  smsDelimiterInput: document.querySelector("#smsDelimiterInput"),
  smsSearch: document.querySelector("#smsSearch"),
  smsSortSelect: document.querySelector("#smsSortSelect"),
  smsChooseFileBtn: document.querySelector("#smsChooseFileBtn"),
  smsImportBtn: document.querySelector("#smsImportBtn"),
  smsExportBtn: document.querySelector("#smsExportBtn"),
  smsBulkDeleteBtn: document.querySelector("#smsBulkDeleteBtn"),
  smsDeleteAllBtn: document.querySelector("#smsDeleteAllBtn"),
  smsPasteImportBtn: document.querySelector("#smsPasteImportBtn"),
  smsFileInput: document.querySelector("#smsFileInput"),
  smsDropZone: document.querySelector("#smsDropZone"),
  reloadSmsBtn: document.querySelector("#reloadSmsBtn"),
  smsRows: document.querySelector("#smsRows"),
  smsSelectAll: document.querySelector("#smsSelectAll"),
  smsTotalInfo: document.querySelector("#smsTotalInfo"),
  smsPageInfo: document.querySelector("#smsPageInfo"),
  smsPageSizeSelect: document.querySelector("#smsPageSizeSelect"),
  smsFirstPageBtn: document.querySelector("#smsFirstPageBtn"),
  smsPrevPageBtn: document.querySelector("#smsPrevPageBtn"),
  smsCurrentPageBtn: document.querySelector("#smsCurrentPageBtn"),
  smsNextPageBtn: document.querySelector("#smsNextPageBtn"),
  smsLastPageBtn: document.querySelector("#smsLastPageBtn"),
  smsJumpPageInput: document.querySelector("#smsJumpPageInput"),
  pasteModal: document.querySelector("#pasteModal"),
  pasteText: document.querySelector("#pasteText"),
  closePasteBtn: document.querySelector("#closePasteBtn"),
  confirmPasteBtn: document.querySelector("#confirmPasteBtn"),
  cancelPasteBtn: document.querySelector("#cancelPasteBtn"),
  smsPasteModal: document.querySelector("#smsPasteModal"),
  smsPasteText: document.querySelector("#smsPasteText"),
  closeSmsPasteBtn: document.querySelector("#closeSmsPasteBtn"),
  confirmSmsPasteBtn: document.querySelector("#confirmSmsPasteBtn"),
  cancelSmsPasteBtn: document.querySelector("#cancelSmsPasteBtn"),
  smsDetailModal: document.querySelector("#smsDetailModal"),
  smsDetailTitle: document.querySelector("#smsDetailTitle"),
  smsDetailMeta: document.querySelector("#smsDetailMeta"),
  closeSmsDetailBtn: document.querySelector("#closeSmsDetailBtn"),
  smsLatestCodeBox: document.querySelector("#smsLatestCodeBox"),
  smsLatestCode: document.querySelector("#smsLatestCode"),
  copySmsCodeBtn: document.querySelector("#copySmsCodeBtn"),
  smsRecordList: document.querySelector("#smsRecordList"),
  smsRawText: document.querySelector("#smsRawText"),
  smsBindingModal: document.querySelector("#smsBindingModal"),
  smsBindingTitle: document.querySelector("#smsBindingTitle"),
  smsBindingMeta: document.querySelector("#smsBindingMeta"),
  smsBindingInput: document.querySelector("#smsBindingInput"),
  addSmsBindingBtn: document.querySelector("#addSmsBindingBtn"),
  closeSmsBindingBtn: document.querySelector("#closeSmsBindingBtn"),
  smsBindingList: document.querySelector("#smsBindingList"),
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
  vaultCategoryFilter: document.querySelector("#vaultCategoryFilter"),
  vaultSearch: document.querySelector("#vaultSearch"),
  vaultSortSelect: document.querySelector("#vaultSortSelect"),
  vaultNewBtn: document.querySelector("#vaultNewBtn"),
  vaultImportFileBtn: document.querySelector("#vaultImportFileBtn"),
  vaultExportTxtBtn: document.querySelector("#vaultExportTxtBtn"),
  vaultExportJsonBtn: document.querySelector("#vaultExportJsonBtn"),
  vaultBulkDeleteBtn: document.querySelector("#vaultBulkDeleteBtn"),
  vaultFileInput: document.querySelector("#vaultFileInput"),
  vaultDropZone: document.querySelector("#vaultDropZone"),
  reloadVaultBtn: document.querySelector("#reloadVaultBtn"),
  vaultRows: document.querySelector("#vaultRows"),
  vaultSelectAll: document.querySelector("#vaultSelectAll"),
  vaultTotalInfo: document.querySelector("#vaultTotalInfo"),
  vaultPageInfo: document.querySelector("#vaultPageInfo"),
  vaultPageSizeSelect: document.querySelector("#vaultPageSizeSelect"),
  vaultFirstPageBtn: document.querySelector("#vaultFirstPageBtn"),
  vaultPrevPageBtn: document.querySelector("#vaultPrevPageBtn"),
  vaultCurrentPageBtn: document.querySelector("#vaultCurrentPageBtn"),
  vaultNextPageBtn: document.querySelector("#vaultNextPageBtn"),
  vaultLastPageBtn: document.querySelector("#vaultLastPageBtn"),
  vaultJumpPageInput: document.querySelector("#vaultJumpPageInput"),
  vaultEditModal: document.querySelector("#vaultEditModal"),
  vaultEditModalTitle: document.querySelector("#vaultEditModalTitle"),
  closeVaultEditBtn: document.querySelector("#closeVaultEditBtn"),
  vaultTitleInput: document.querySelector("#vaultTitleInput"),
  vaultCategorySelect: document.querySelector("#vaultCategorySelect"),
  vaultTagsInput: document.querySelector("#vaultTagsInput"),
  vaultNoteInput: document.querySelector("#vaultNoteInput"),
  vaultPinnedInput: document.querySelector("#vaultPinnedInput"),
  vaultMaskedInput: document.querySelector("#vaultMaskedInput"),
  vaultContentInput: document.querySelector("#vaultContentInput"),
  saveVaultBtn: document.querySelector("#saveVaultBtn"),
  cancelVaultEditBtn: document.querySelector("#cancelVaultEditBtn"),
  vaultDetailModal: document.querySelector("#vaultDetailModal"),
  vaultDetailTitle: document.querySelector("#vaultDetailTitle"),
  vaultDetailMeta: document.querySelector("#vaultDetailMeta"),
  closeVaultDetailBtn: document.querySelector("#closeVaultDetailBtn"),
  vaultDetailBadges: document.querySelector("#vaultDetailBadges"),
  vaultDetailCopyAllBtn: document.querySelector("#vaultDetailCopyAllBtn"),
  vaultDetailToggleMaskBtn: document.querySelector("#vaultDetailToggleMaskBtn"),
  vaultDetailPinBtn: document.querySelector("#vaultDetailPinBtn"),
  vaultDetailEditBtn: document.querySelector("#vaultDetailEditBtn"),
  vaultDetailNote: document.querySelector("#vaultDetailNote"),
  vaultQuickCopySection: document.querySelector("#vaultQuickCopySection"),
  vaultQuickCopyList: document.querySelector("#vaultQuickCopyList"),
  vaultDetailLineCount: document.querySelector("#vaultDetailLineCount"),
  vaultDetailContent: document.querySelector("#vaultDetailContent"),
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
    els.smsChooseFileBtn,
    els.smsImportBtn,
    els.smsExportBtn,
    els.smsBulkDeleteBtn,
    els.smsDeleteAllBtn,
    els.smsPasteImportBtn,
    els.reloadSmsBtn,
    els.confirmSmsPasteBtn,
    els.confirmPasteBtn,
    els.refreshMailBtn,
    els.vaultNewBtn,
    els.vaultImportFileBtn,
    els.vaultExportTxtBtn,
    els.vaultExportJsonBtn,
    els.vaultBulkDeleteBtn,
    els.reloadVaultBtn,
    els.saveVaultBtn,
  ]) {
    if (el) el.disabled = value;
  }
  syncActionState();
}

function syncActionState() {
  const hasAccounts = state.accounts.length > 0;
  const hasSmsNumbers = state.smsNumbers.length > 0;
  const hasVaultItems = state.vaultItems.length > 0;
  els.exportBtn.disabled = state.busy || !hasAccounts;
  els.deleteAllBtn.disabled = state.busy || !hasAccounts;
  els.bulkDeleteBtn.disabled = state.busy || state.selected.size === 0;
  els.smsExportBtn.disabled = state.busy || !hasSmsNumbers;
  els.smsDeleteAllBtn.disabled = state.busy || !hasSmsNumbers;
  els.smsBulkDeleteBtn.disabled = state.busy || state.smsSelected.size === 0;
  els.vaultExportTxtBtn.disabled = state.busy || !hasVaultItems;
  els.vaultExportJsonBtn.disabled = state.busy || !hasVaultItems;
  els.vaultBulkDeleteBtn.disabled = state.busy || state.vaultSelected.size === 0;
  els.refreshMailBtn.disabled = state.busy || !state.selectedEmail;
}

function delimiter() {
  return els.delimiterInput.value || "----";
}

function smsDelimiter() {
  return els.smsDelimiterInput.value || "----";
}

function compareAccountEmail(a, b) {
  return (a.email || "").toLowerCase().localeCompare((b.email || "").toLowerCase());
}

function accountCreatedTime(account) {
  const time = Date.parse(account.created_at || "");
  return Number.isFinite(time) ? time : null;
}

function compareAccountCreatedAt(a, b, direction) {
  const aTime = accountCreatedTime(a);
  const bTime = accountCreatedTime(b);
  if (aTime === null && bTime === null) return compareAccountEmail(a, b);
  if (aTime === null) return 1;
  if (bTime === null) return -1;
  return (aTime - bTime) * direction || compareAccountEmail(a, b);
}

function sortAccounts(accounts) {
  const rows = [...accounts];
  if (state.accountSort === "created_asc") {
    return rows.sort((a, b) => compareAccountCreatedAt(a, b, 1));
  }
  if (state.accountSort === "created_desc") {
    return rows.sort((a, b) => compareAccountCreatedAt(a, b, -1));
  }
  return rows.sort(compareAccountEmail);
}

function compareSmsPhone(a, b) {
  return (a.phone || "").localeCompare(b.phone || "");
}

function smsCreatedTime(item) {
  const time = Date.parse(item.created_at || "");
  return Number.isFinite(time) ? time : null;
}

function compareSmsCreatedAt(a, b, direction) {
  const aTime = smsCreatedTime(a);
  const bTime = smsCreatedTime(b);
  if (aTime === null && bTime === null) return compareSmsPhone(a, b);
  if (aTime === null) return 1;
  if (bTime === null) return -1;
  return (aTime - bTime) * direction || compareSmsPhone(a, b);
}

function sortSmsNumbers(numbers) {
  const rows = [...numbers];
  if (state.smsSort === "created_asc") {
    return rows.sort((a, b) => compareSmsCreatedAt(a, b, 1));
  }
  if (state.smsSort === "created_desc") {
    return rows.sort((a, b) => compareSmsCreatedAt(a, b, -1));
  }
  return rows.sort(compareSmsPhone);
}

function filteredAccounts() {
  const keyword = els.accountSearch.value.trim().toLowerCase();
  const rows = keyword
    ? state.accounts.filter((account) => {
        return (
          account.email.toLowerCase().includes(keyword) ||
          account.client_id.toLowerCase().includes(keyword) ||
          account.refresh_token.toLowerCase().includes(keyword)
        );
      })
    : state.accounts;
  return sortAccounts(rows);
}

function filteredSmsNumbers() {
  const keyword = els.smsSearch.value.trim().toLowerCase();
  const rows = keyword
    ? state.smsNumbers.filter((item) => {
        return (
          item.phone.toLowerCase().includes(keyword) ||
          item.url.toLowerCase().includes(keyword) ||
          (item.bound_accounts || []).some((account) => String(account).toLowerCase().includes(keyword)) ||
          (item.last_code || "").toLowerCase().includes(keyword)
        );
      })
    : state.smsNumbers;
  return sortSmsNumbers(rows);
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

function currentSmsPageData() {
  const rows = filteredSmsNumbers();
  const totalPages = Math.max(1, Math.ceil(rows.length / state.smsPageSize));
  if (state.smsPage > totalPages) state.smsPage = totalPages;
  if (state.smsPage < 1) state.smsPage = 1;
  const start = (state.smsPage - 1) * state.smsPageSize;
  return {
    rows,
    visible: rows.slice(start, start + state.smsPageSize),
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

function tableColumnCount(tbody, fallback) {
  return tbody?.closest("table")?.tHead?.rows?.[0]?.cells?.length || fallback;
}

function renderAccounts() {
  const { rows, visible, totalPages, start } = currentPageData();
  els.accountRows.replaceChildren();

  if (!visible.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = tableColumnCount(els.accountRows, 8);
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

function renderSmsNumbers() {
  const { rows, visible, totalPages, start } = currentSmsPageData();
  els.smsRows.replaceChildren();

  if (!visible.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = 9;
    td.textContent = state.smsNumbers.length ? "没有匹配的接码手机号。" : "还没有导入接码手机号。";
    tr.append(td);
    els.smsRows.append(tr);
  } else {
    visible.forEach((item, index) => {
      const tr = document.createElement("tr");

      const checkTd = document.createElement("td");
      checkTd.className = "check-col";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = state.smsSelected.has(item.phone);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          state.smsSelected.add(item.phone);
        } else {
          state.smsSelected.delete(item.phone);
        }
        renderSmsNumbers();
      });
      checkTd.append(checkbox);

      const numTd = document.createElement("td");
      numTd.className = "num-col";
      numTd.textContent = String(start + index + 1);

      const phoneTd = document.createElement("td");
      const phoneWrap = document.createElement("span");
      phoneWrap.className = "email-cell";
      const phoneText = document.createElement("span");
      phoneText.textContent = item.phone;
      phoneWrap.append(phoneText, copyButton(item.phone, "手机号"));
      phoneTd.append(phoneWrap);

      const usageTd = document.createElement("td");
      usageTd.id = `sms-usage-${smsDomKey(item.phone)}`;
      renderSmsUsageCell(usageTd, item);

      const urlTd = document.createElement("td");
      const urlWrap = document.createElement("span");
      urlWrap.className = "sms-url-cell";
      const urlText = document.createElement("span");
      urlText.className = "secret-chip";
      urlText.title = item.url_masked || item.url;
      urlText.textContent = item.url_masked || truncateSecret(item.url);
      urlWrap.append(urlText, copyButton(item.url, "取码链接"));
      urlTd.append(urlWrap);

      const bindingTd = document.createElement("td");
      bindingTd.id = `sms-binding-${smsDomKey(item.phone)}`;
      renderSmsBoundAccountsCell(bindingTd, item);

      const codeTd = document.createElement("td");
      codeTd.id = `sms-code-${smsDomKey(item.phone)}`;
      renderSmsCodeCell(codeTd, item);

      const fetchedTd = document.createElement("td");
      fetchedTd.id = `sms-fetched-${smsDomKey(item.phone)}`;
      fetchedTd.textContent = formatIsoDate(item.last_fetched_at) || "-";

      const actionsTd = document.createElement("td");
      const actions = document.createElement("div");
      actions.className = "row-actions sms-row-actions";
      actions.append(
        actionButton("取码", "btn primary", () => refreshSms(item.phone, false)),
        actionButton("记录", "btn primary", () => refreshSms(item.phone, true)),
        actionButton("删除", "btn danger", () => deleteSmsNumber(item.phone)),
      );
      actionsTd.append(actions);

      tr.append(checkTd, numTd, phoneTd, urlTd, usageTd, bindingTd, codeTd, fetchedTd, actionsTd);
      els.smsRows.append(tr);
    });
  }

  const visiblePhones = visible.map((item) => item.phone);
  const checkedVisible = visiblePhones.filter((phone) => state.smsSelected.has(phone)).length;
  els.smsSelectAll.checked = visiblePhones.length > 0 && checkedVisible === visiblePhones.length;
  els.smsSelectAll.indeterminate = checkedVisible > 0 && checkedVisible < visiblePhones.length;
  els.smsTotalInfo.textContent = `共 ${rows.length} 条`;
  els.smsPageInfo.textContent = `${state.smsPage}/${totalPages} 页`;
  els.smsCurrentPageBtn.textContent = String(state.smsPage);
  els.smsJumpPageInput.value = String(state.smsPage);
  els.smsFirstPageBtn.disabled = state.smsPage <= 1;
  els.smsPrevPageBtn.disabled = state.smsPage <= 1;
  els.smsNextPageBtn.disabled = state.smsPage >= totalPages;
  els.smsLastPageBtn.disabled = state.smsPage >= totalPages;
  syncActionState();
}

function smsDomKey(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, "_");
}

function renderSmsBoundAccountsCell(cell, item) {
  cell.replaceChildren();
  const accounts = Array.isArray(item.bound_accounts) ? item.bound_accounts : [];
  const limit = Number(item.bind_limit || 3);
  const wrap = document.createElement("div");
  wrap.className = "binding-cell";

  const head = document.createElement("div");
  head.className = "binding-head";
  const count = document.createElement("span");
  count.className = "binding-count";
  count.textContent = `${accounts.length}/${limit}`;
  head.append(count, actionButton("管理", "btn primary binding-manage-btn", () => openSmsBindingModal(item.phone)));
  wrap.append(head);

  const preview = document.createElement("div");
  preview.className = "binding-list-compact";
  if (accounts.length) {
    for (const account of accounts) {
      const accountLine = document.createElement("span");
      accountLine.className = "binding-account-line";
      accountLine.title = account;
      accountLine.textContent = account;
      preview.append(accountLine);
    }
  } else {
    const empty = document.createElement("span");
    empty.className = "code-empty";
    empty.textContent = "未绑定";
    preview.append(empty);
  }
  wrap.append(preview);
  cell.append(wrap);
}

function renderSmsCodeCell(cell, item) {
  cell.replaceChildren();
  if (item.last_code) {
    const wrap = document.createElement("span");
    wrap.className = "code-wrap";
    const code = document.createElement("span");
    code.className = "code-pill";
    code.textContent = item.last_code;
    wrap.append(code, copyButton(item.last_code, "验证码"));
    cell.append(wrap);
    return;
  }
  const empty = document.createElement("span");
  empty.className = "code-empty";
  if (item.loading) {
    empty.textContent = "取码中";
  } else if (item.last_fetched_at) {
    empty.textContent = SMS_NO_MESSAGE_TEXT;
  } else {
    empty.textContent = "-";
  }
  cell.append(empty);
}

function renderSmsUsageCell(cell, item) {
  cell.replaceChildren();
  const count = Number(item.code_count || 0);
  const limit = Number(item.bind_limit || 3);
  const pill = document.createElement("span");
  pill.className = "usage-pill";
  if (count >= limit) {
    pill.classList.add("full");
  } else if (count >= limit - 1) {
    pill.classList.add("warn");
  } else {
    pill.classList.add("ok");
  }
  pill.textContent = `${count}/${limit}`;
  cell.append(pill);
}

function updateSmsRow(item) {
  const usageCell = document.querySelector(`#sms-usage-${smsDomKey(item.phone)}`);
  if (usageCell) renderSmsUsageCell(usageCell, item);
  const bindingCell = document.querySelector(`#sms-binding-${smsDomKey(item.phone)}`);
  if (bindingCell) renderSmsBoundAccountsCell(bindingCell, item);
  const codeCell = document.querySelector(`#sms-code-${smsDomKey(item.phone)}`);
  if (codeCell) renderSmsCodeCell(codeCell, item);
  const fetchedCell = document.querySelector(`#sms-fetched-${smsDomKey(item.phone)}`);
  if (fetchedCell) fetchedCell.textContent = formatIsoDate(item.last_fetched_at) || "-";
}

async function loadSmsNumbers() {
  try {
    setBusy(true);
    const payload = await api("/api/sms-numbers");
    state.smsNumbers = payload.numbers || [];
    const existing = new Set(state.smsNumbers.map((item) => item.phone));
    state.smsSelected = new Set([...state.smsSelected].filter((phone) => existing.has(phone)));
    renderSmsNumbers();
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function importSmsText(text, sourceLabel = "文本") {
  const trimmed = text.trim();
  if (!trimmed) {
    showToast("没有可导入的数据。", "error");
    return;
  }

  try {
    setBusy(true);
    const result = await api("/api/sms-numbers/import", {
      method: "POST",
      body: JSON.stringify({ text: trimmed, delimiter: smsDelimiter() }),
    });
    state.smsFileText = "";
    state.smsFileName = "";
    await loadSmsNumbers();
    const skipped = result.skipped?.length ? `，跳过 ${result.skipped.length} 行` : "";
    showToast(`${sourceLabel}导入完成：新增 ${result.created}，更新 ${result.updated}${skipped}`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function handleSmsFile(file) {
  if (!file) return;
  try {
    state.smsFileText = await file.text();
    state.smsFileName = file.name;
    showToast(`已选择 ${file.name}，点击“导入号码”开始导入`);
  } catch (error) {
    showToast(`读取文件失败：${error.message}`, "error");
  }
}

async function exportSmsNumbers() {
  try {
    setBusy(true);
    const selectedPhones = [...state.smsSelected].filter((phone) =>
      state.smsNumbers.some((item) => item.phone === phone),
    );
    const payload = await api("/api/sms-numbers/export", {
      method: "POST",
      body: JSON.stringify({
        delimiter: smsDelimiter(),
        phones: selectedPhones.length ? selectedPhones : undefined,
      }),
    });
    const blob = new Blob([payload.text || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = payload.filename || "sms_numbers.txt";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(selectedPhones.length ? `已导出勾选的 ${selectedPhones.length} 个接码号码。` : "接码号码已导出。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteSmsNumber(phone) {
  if (!window.confirm(`删除 ${phone}？`)) return;
  try {
    setBusy(true);
    await api(`/api/sms-numbers/${encodeURIComponent(phone)}`, { method: "DELETE" });
    state.smsSelected.delete(phone);
    await loadSmsNumbers();
    showToast("接码号码已删除。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function bulkDeleteSmsNumbers() {
  const phones = [...state.smsSelected];
  if (!phones.length) {
    showToast("请先勾选手机号。", "error");
    return;
  }
  if (!window.confirm(`删除已选择的 ${phones.length} 个手机号？`)) return;

  try {
    setBusy(true);
    const result = await api("/api/sms-numbers/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ phones }),
    });
    state.smsSelected.clear();
    await loadSmsNumbers();
    showToast(`已删除 ${result.removed} 个手机号。`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteAllSmsNumbers() {
  if (!state.smsNumbers.length) return;
  if (!window.confirm(`删除全部 ${state.smsNumbers.length} 个手机号？此操作不可撤销。`)) return;

  try {
    setBusy(true);
    const result = await api("/api/sms-numbers/delete-all", { method: "POST" });
    state.smsSelected.clear();
    await loadSmsNumbers();
    showToast(`已删除 ${result.removed} 个手机号。`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function refreshSms(phone, openDetail = false) {
  const item = state.smsNumbers.find((entry) => entry.phone === phone);
  if (!item) return;

  try {
    item.loading = true;
    updateSmsRow(item);
    setBusy(true);
    const payload = await api(`/api/sms-numbers/${encodeURIComponent(phone)}/messages`);
    item.last_code = payload.latest_code || "";
    item.last_record_count = payload.record_count;
    item.code_count = payload.code_count ?? item.code_count ?? 0;
    item.bind_limit = payload.bind_limit ?? item.bind_limit ?? 3;
    item.is_full = item.code_count >= item.bind_limit;
    item.last_fetched_at = payload.fetched_at;
    item.loading = false;
    updateSmsRow(item);
    if (openDetail) renderSmsDetail(item, payload);
    showToast(item.last_code ? `验证码 ${item.last_code}` : "未识别到验证码。");
  } catch (error) {
    item.loading = false;
    updateSmsRow(item);
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function renderSmsDetail(item, payload) {
  els.smsDetailTitle.textContent = `${item.phone} 短信记录`;
  els.smsDetailMeta.textContent = `${item.note || ""} · ${payload.fetched_at || ""}`;
  els.smsLatestCodeBox.hidden = !payload.latest_code;
  els.smsLatestCode.textContent = payload.latest_code || "";
  els.smsRecordList.replaceChildren();

  const records = payload.records || [];
  if (!records.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "取码接口没有返回短信记录。";
    els.smsRecordList.append(empty);
  } else {
    for (const record of records) {
      const row = document.createElement("article");
      row.className = "sms-record";
      const head = document.createElement("div");
      head.className = "sms-record-head";
      const time = document.createElement("span");
      time.textContent = record.time || "未提供时间";
      const code = document.createElement("span");
      code.className = record.code ? "status-pill ok" : "status-pill unknown";
      code.textContent = record.code ? `验证码 ${record.code}` : "未识别";
      head.append(time, code);
      const text = document.createElement("p");
      text.textContent = record.text || "";
      row.append(head, text);
      els.smsRecordList.append(row);
    }
  }

  els.smsRawText.textContent = payload.raw_text || "";
  els.smsRawText.hidden = !payload.raw_text;
  els.smsDetailModal.hidden = false;
}

function openSmsPasteModal() {
  els.smsPasteModal.hidden = false;
  window.setTimeout(() => els.smsPasteText.focus(), 0);
}

function closeSmsPasteModal() {
  els.smsPasteModal.hidden = true;
}

function closeSmsDetailModal() {
  els.smsDetailModal.hidden = true;
  els.smsRecordList.replaceChildren();
  els.smsRawText.textContent = "";
}

function currentSmsBindingItem() {
  return state.smsNumbers.find((item) => item.phone === state.activeSmsBindingPhone);
}

function applySmsNumberUpdate(number) {
  const index = state.smsNumbers.findIndex((item) => item.phone === number.phone);
  if (index === -1) return;
  state.smsNumbers[index] = { ...state.smsNumbers[index], ...number };
  updateSmsRow(state.smsNumbers[index]);
}

function openSmsBindingModal(phone) {
  state.activeSmsBindingPhone = phone;
  renderSmsBindingModal();
  els.smsBindingModal.hidden = false;
  window.setTimeout(() => els.smsBindingInput.focus(), 0);
}

function closeSmsBindingModal() {
  els.smsBindingModal.hidden = true;
  state.activeSmsBindingPhone = "";
  els.smsBindingInput.value = "";
  els.smsBindingList.replaceChildren();
}

function renderSmsBindingModal() {
  const item = currentSmsBindingItem();
  els.smsBindingList.replaceChildren();
  if (!item) {
    els.smsBindingTitle.textContent = "已绑账号";
    els.smsBindingMeta.textContent = "-";
    els.smsBindingInput.disabled = true;
    els.addSmsBindingBtn.disabled = true;
    return;
  }

  const accounts = Array.isArray(item.bound_accounts) ? item.bound_accounts : [];
  const limit = Number(item.bind_limit || 3);
  els.smsBindingTitle.textContent = `${item.phone} 已绑账号`;
  els.smsBindingMeta.textContent = `已绑定 ${accounts.length}/${limit} 个账号`;
  els.smsBindingInput.disabled = accounts.length >= limit;
  els.addSmsBindingBtn.disabled = accounts.length >= limit;

  if (!accounts.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state binding-empty";
    empty.textContent = "还没有记录已绑定账号。";
    els.smsBindingList.append(empty);
    return;
  }

  for (const account of accounts) {
    const row = document.createElement("div");
    row.className = "binding-row";
    const name = document.createElement("span");
    name.textContent = account;
    name.title = account;
    row.append(name, actionButton("删除", "btn danger", () => deleteSmsBoundAccount(account)));
    els.smsBindingList.append(row);
  }
}

async function addSmsBoundAccount() {
  const item = currentSmsBindingItem();
  if (!item) return;
  const account = els.smsBindingInput.value.trim();
  if (!account) {
    showToast("请输入已绑定账号。", "error");
    return;
  }

  try {
    setBusy(true);
    const payload = await api(`/api/sms-numbers/${encodeURIComponent(item.phone)}/bound-accounts`, {
      method: "POST",
      body: JSON.stringify({ account }),
    });
    if (payload.number) applySmsNumberUpdate(payload.number);
    els.smsBindingInput.value = "";
    renderSmsBindingModal();
    showToast("已绑账号已添加。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteSmsBoundAccount(account) {
  const item = currentSmsBindingItem();
  if (!item) return;
  try {
    setBusy(true);
    const payload = await api(`/api/sms-numbers/${encodeURIComponent(item.phone)}/bound-accounts/delete`, {
      method: "POST",
      body: JSON.stringify({ account }),
    });
    if (payload.number) applySmsNumberUpdate(payload.number);
    renderSmsBindingModal();
    showToast("已绑账号已删除。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function showSmsView() {
  els.accountView.classList.add("view-hidden");
  els.vaultView.classList.add("view-hidden");
  els.mailView.classList.add("view-hidden");
  els.smsView.classList.remove("view-hidden");
  closeMessageModal();
  closeVaultEditModal();
  closeVaultDetailModal();
  setActiveModule("sms");
  if (!state.smsNumbers.length) loadSmsNumbers();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function showVaultView() {
  els.accountView.classList.add("view-hidden");
  els.smsView.classList.add("view-hidden");
  els.mailView.classList.add("view-hidden");
  els.vaultView.classList.remove("view-hidden");
  closeMessageModal();
  closeSmsDetailModal();
  closeSmsBindingModal();
  setActiveModule("vault");
  if (!state.vaultItems.length) loadVaultItems();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function showAccountModule() {
  els.smsView.classList.add("view-hidden");
  els.vaultView.classList.add("view-hidden");
  els.mailView.classList.add("view-hidden");
  els.accountView.classList.remove("view-hidden");
  closeSmsDetailModal();
  closeSmsBindingModal();
  closeVaultEditModal();
  closeVaultDetailModal();
  setActiveModule("account");
  window.scrollTo({ top: 0, behavior: "instant" });
}

function setActiveModule(moduleName) {
  const accountActive = moduleName === "account";
  const smsActive = moduleName === "sms";
  const vaultActive = moduleName === "vault";
  for (const button of [els.showAccountTab, els.showAccountTabFromSms, els.showAccountTabFromVault]) {
    button.classList.toggle("active", accountActive);
  }
  for (const button of [els.showSmsTab, els.showSmsTabFromSms, els.showSmsTabFromVault]) {
    button.classList.toggle("active", smsActive);
  }
  for (const button of [els.showVaultTab, els.showVaultTabFromSms, els.showVaultTabFromVault]) {
    button.classList.toggle("active", vaultActive);
  }
  document.title = vaultActive ? "重要记录" : smsActive ? "Codex接码" : "邮箱管理";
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
    const selectedEmails = [...state.selected].filter((email) =>
      state.accounts.some((account) => account.email === email),
    );
    const payload = await api("/api/accounts/export", {
      method: "POST",
      body: JSON.stringify({
        delimiter: delimiter(),
        emails: selectedEmails.length ? selectedEmails : undefined,
      }),
    });
    const blob = new Blob([payload.text || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = payload.filename || "accounts.txt";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(selectedEmails.length ? `已导出勾选的 ${selectedEmails.length} 个邮箱账号。` : "邮箱账号已导出。");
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
  els.smsView.classList.add("view-hidden");
  els.vaultView.classList.add("view-hidden");
  els.mailView.classList.add("view-hidden");
  els.accountView.classList.remove("view-hidden");
  state.codeGeneration += 1;
  state.selectedEmail = null;
  state.messages = [];
  state.mailPage = 1;
  closeMessageModal();
  closeSmsDetailModal();
  closeSmsBindingModal();
  closeVaultEditModal();
  closeVaultDetailModal();
  setActiveModule("account");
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
  els.smsView.classList.add("view-hidden");
  els.vaultView.classList.add("view-hidden");
  els.mailView.classList.remove("view-hidden");
  closeSmsDetailModal();
  closeSmsBindingModal();
  closeVaultEditModal();
  closeVaultDetailModal();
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

function goToSmsPage(page) {
  const totalPages = currentSmsPageData().totalPages;
  state.smsPage = Math.min(totalPages, Math.max(1, page));
  renderSmsNumbers();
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

function vaultTimestamp(item, field) {
  const time = Date.parse(item?.[field] || item?.created_at || "");
  return Number.isNaN(time) ? null : time;
}

function compareVaultTime(a, b, field, direction) {
  const timeA = vaultTimestamp(a, field);
  const timeB = vaultTimestamp(b, field);
  if (timeA === null && timeB === null) return String(a.title || "").localeCompare(String(b.title || ""), "zh-CN");
  if (timeA === null) return 1;
  if (timeB === null) return -1;
  if (timeA !== timeB) return direction === "asc" ? timeA - timeB : timeB - timeA;
  return String(a.title || "").localeCompare(String(b.title || ""), "zh-CN");
}

function sortVaultItems(items) {
  const sorted = [...items];
  if (state.vaultSort === "custom") {
    return sorted.sort((a, b) => {
      const orderA = Number.isInteger(a.sort_order) ? a.sort_order : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isInteger(b.sort_order) ? b.sort_order : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return compareVaultTime(a, b, "updated_at", "desc");
    });
  }
  if (state.vaultSort === "title") {
    return sorted.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "zh-CN"));
  }
  if (state.vaultSort === "created_asc") {
    return sorted.sort((a, b) => compareVaultTime(a, b, "created_at", "asc"));
  }
  if (state.vaultSort === "created_desc") {
    return sorted.sort((a, b) => compareVaultTime(a, b, "created_at", "desc"));
  }
  return sorted.sort((a, b) => {
    const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (pinDiff !== 0) return pinDiff;
    return compareVaultTime(a, b, "updated_at", "desc");
  });
}

function filteredVaultItems() {
  const keyword = els.vaultSearch.value.trim().toLowerCase();
  const category = state.vaultCategory;
  const rows = state.vaultItems.filter((item) => {
    if (category && item.category !== category) return false;
    if (!keyword) return true;
    const haystack = [
      item.title,
      item.category,
      item.note,
      ...(Array.isArray(item.tags) ? item.tags : []),
      item.content,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(keyword);
  });
  return sortVaultItems(rows);
}

function currentVaultPageData() {
  const rows = filteredVaultItems();
  const totalPages = Math.max(1, Math.ceil(rows.length / state.vaultPageSize));
  state.vaultPage = Math.min(Math.max(1, state.vaultPage), totalPages);
  const start = (state.vaultPage - 1) * state.vaultPageSize;
  return {
    rows,
    totalPages,
    start,
    visible: rows.slice(start, start + state.vaultPageSize),
  };
}

function vaultCategoryClass(category) {
  if (category === "API Key") return "cat-api";
  if (category === "面板/服务器") return "cat-panel";
  if (category === "卡密/账号") return "cat-card";
  if (category === "恢复码/密钥") return "cat-recovery";
  return "cat-other";
}

function formatLocalDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function vaultPreviewText(item) {
  if (item.masked) {
    return "••••••••••••（已隐藏明文）";
  }
  const lines = String(item.content || "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^[═=\-_*~─━]{4,}$/.test(line));
  const summary = lines.slice(0, 2).join("  |  ") || String(item.content || "").trim();
  return summary.length > 76 ? `${summary.slice(0, 76)}…` : summary;
}

function renderVaultItems() {
  const { rows, visible, totalPages, start } = currentVaultPageData();
  els.vaultRows.replaceChildren();

  if (!visible.length) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = tableColumnCount(els.vaultRows, 8);
    td.textContent = state.vaultItems.length
      ? "没有匹配的重要记录。"
      : "暂无重要记录，点击「新建记录」或拖拽文本/JSON备份文件即可长期保存。";
    tr.append(td);
    els.vaultRows.append(tr);
  }

  for (const [index, item] of visible.entries()) {
    const tr = document.createElement("tr");
    tr.className = "vault-row-draggable";
    tr.dataset.vaultId = item.id;
    tr.draggable = true;

    tr.addEventListener("dragstart", (event) => {
      if (event.target.closest("button, input, a")) {
        event.preventDefault();
        return;
      }
      state.vaultDragId = item.id;
      tr.classList.add("vault-dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", item.id);
      }
    });

    tr.addEventListener("dragover", (event) => {
      if (!state.vaultDragId || state.vaultDragId === item.id) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      const rect = tr.getBoundingClientRect();
      const placeAfter = event.clientY >= rect.top + rect.height / 2;
      tr.classList.toggle("vault-drag-over-top", !placeAfter);
      tr.classList.toggle("vault-drag-over-bottom", placeAfter);
    });

    tr.addEventListener("dragleave", () => {
      tr.classList.remove("vault-drag-over-top", "vault-drag-over-bottom");
    });

    tr.addEventListener("drop", async (event) => {
      if (!state.vaultDragId || state.vaultDragId === item.id) return;
      event.preventDefault();
      const draggedId = state.vaultDragId;
      const placeAfter = tr.classList.contains("vault-drag-over-bottom");
      clearVaultDragClasses();
      await reorderVaultItem(draggedId, item.id, placeAfter);
    });

    tr.addEventListener("dragend", () => {
      state.vaultDragId = null;
      clearVaultDragClasses();
    });

    const dragTd = document.createElement("td");
    dragTd.className = "drag-col";
    const handle = document.createElement("span");
    handle.className = "drag-handle";
    handle.title = "按住拖动调整顺序";
    handle.textContent = "⋮⋮";
    dragTd.append(handle);

    const checkTd = document.createElement("td");
    checkTd.className = "check-col";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.vaultSelected.has(item.id);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) state.vaultSelected.add(item.id);
      else state.vaultSelected.delete(item.id);
      syncVaultSelectAll(visible);
      syncActionState();
    });
    checkTd.append(checkbox);

    const numTd = document.createElement("td");
    numTd.className = "num-col";
    numTd.textContent = String(start + index + 1);

    const titleTd = document.createElement("td");
    const titleCell = document.createElement("div");
    titleCell.className = "vault-title-cell";
    const titleLine = document.createElement("div");
    titleLine.className = "vault-title-line";
    if (item.pinned) {
      const pinBadge = document.createElement("span");
      pinBadge.className = "vault-pin-badge";
      pinBadge.textContent = "置顶";
      titleLine.append(pinBadge);
    }
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "vault-title-btn";
    titleBtn.textContent = item.title;
    titleBtn.title = item.title;
    titleBtn.addEventListener("click", () => openVaultDetailModal(item.id));
    titleLine.append(titleBtn);
    titleCell.append(titleLine);

    if (item.note) {
      const noteEl = document.createElement("div");
      noteEl.className = "vault-note-preview";
      noteEl.textContent = item.note;
      noteEl.title = item.note;
      titleCell.append(noteEl);
    }
    if (Array.isArray(item.tags) && item.tags.length) {
      const tagsWrap = document.createElement("div");
      tagsWrap.className = "vault-tags-inline";
      for (const tag of item.tags.slice(0, 4)) {
        const pill = document.createElement("span");
        pill.className = "vault-tag-pill";
        pill.textContent = tag;
        tagsWrap.append(pill);
      }
      titleCell.append(tagsWrap);
    }
    titleTd.append(titleCell);

    const catTd = document.createElement("td");
    const catPill = document.createElement("span");
    catPill.className = `vault-cat-pill ${vaultCategoryClass(item.category)}`;
    catPill.textContent = item.category || "其他";
    catTd.append(catPill);

    const previewTd = document.createElement("td");
    const previewWrap = document.createElement("div");
    previewWrap.className = "vault-preview-cell";
    const previewChip = document.createElement("span");
    previewChip.className = item.masked ? "vault-preview-chip masked" : "vault-preview-chip";
    previewChip.textContent = vaultPreviewText(item);
    previewChip.title = item.masked ? "已开启隐藏明文，点击查看或复制" : item.content;
    const linesBadge = document.createElement("span");
    linesBadge.className = "vault-lines-badge";
    linesBadge.textContent = `${item.line_count || 1}行`;
    previewWrap.append(previewChip, linesBadge, copyButton(item.content, item.title));
    previewTd.append(previewWrap);

    const timeTd = document.createElement("td");
    timeTd.textContent = formatLocalDateTime(item.updated_at || item.created_at);

    const actionsTd = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "row-actions vault-row-actions";
    actions.append(
      actionButton("查看", "action-link primary", () => openVaultDetailModal(item.id)),
      actionButton("编辑", "action-link primary", () => openVaultEditModal(item)),
      actionButton(item.pinned ? "取消置顶" : "置顶", "action-link success", () => toggleVaultPin(item.id)),
      actionButton("删除", "action-link danger", () => deleteVaultItem(item)),
    );
    actionsTd.append(actions);

    tr.append(dragTd, checkTd, numTd, titleTd, catTd, previewTd, timeTd, actionsTd);
    els.vaultRows.append(tr);
  }

  els.vaultTotalInfo.textContent = `共 ${rows.length} 条`;
  els.vaultPageInfo.textContent = `${state.vaultPage}/${totalPages} 页`;
  els.vaultCurrentPageBtn.textContent = String(state.vaultPage);
  els.vaultJumpPageInput.value = String(state.vaultPage);
  els.vaultJumpPageInput.max = String(totalPages);
  els.vaultFirstPageBtn.disabled = state.vaultPage <= 1;
  els.vaultPrevPageBtn.disabled = state.vaultPage <= 1;
  els.vaultNextPageBtn.disabled = state.vaultPage >= totalPages;
  els.vaultLastPageBtn.disabled = state.vaultPage >= totalPages;

  syncVaultSelectAll(visible);
  syncActionState();
}

function syncVaultSelectAll(visible) {
  els.vaultSelectAll.checked = visible.length > 0 && visible.every((item) => state.vaultSelected.has(item.id));
  els.vaultSelectAll.indeterminate =
    visible.some((item) => state.vaultSelected.has(item.id)) && !els.vaultSelectAll.checked;
}

function clearVaultDragClasses() {
  for (const row of els.vaultRows.querySelectorAll("tr")) {
    row.classList.remove("vault-dragging", "vault-drag-over-top", "vault-drag-over-bottom");
  }
}

async function reorderVaultItem(draggedId, targetId, placeAfter) {
  const ordered = sortVaultItems(state.vaultItems);
  const fromIdx = ordered.findIndex((item) => item.id === draggedId);
  if (fromIdx < 0) return;
  const [moved] = ordered.splice(fromIdx, 1);
  let targetIdx = ordered.findIndex((item) => item.id === targetId);
  if (targetIdx < 0) return;
  if (placeAfter) targetIdx += 1;
  ordered.splice(targetIdx, 0, moved);

  const orderedIds = ordered.map((item) => item.id);
  state.vaultSort = "custom";
  els.vaultSortSelect.value = "custom";
  state.vaultItems = ordered.map((item, idx) => ({ ...item, sort_order: idx }));
  renderVaultItems();

  try {
    const data = await api("/api/vault/reorder", {
      method: "POST",
      body: JSON.stringify({ ids: orderedIds }),
    });
    if (Array.isArray(data.items)) {
      state.vaultItems = data.items;
      renderVaultItems();
    }
    showToast("顺序已保存。");
  } catch (error) {
    showToast(`保存排序失败：${error.message}`, "error");
    await loadVaultItems();
  }
}

function goToVaultPage(page) {
  const { totalPages } = currentVaultPageData();
  state.vaultPage = Math.min(Math.max(1, page), totalPages);
  renderVaultItems();
}

async function loadVaultItems() {
  try {
    const data = await api("/api/vault");
    state.vaultItems = data.items || [];
    const existing = new Set(state.vaultItems.map((item) => item.id));
    state.vaultSelected = new Set([...state.vaultSelected].filter((id) => existing.has(id)));
    renderVaultItems();
    if (!els.vaultDetailModal.hidden && state.vaultDetailId) {
      renderVaultDetailModal();
    }
  } catch (error) {
    showToast(`加载重要记录失败：${error.message}`, "error");
  }
}

function openVaultEditModal(item = null, preset = null) {
  state.vaultEditingId = item ? item.id : null;
  els.vaultEditModalTitle.textContent = item ? "编辑重要记录" : "新建重要记录";
  const source = item || preset || {};
  els.vaultTitleInput.value = source.title || "";
  els.vaultCategorySelect.value = source.category || "其他";
  els.vaultTagsInput.value = Array.isArray(source.tags) ? source.tags.join(", ") : source.tags || "";
  els.vaultNoteInput.value = source.note || "";
  els.vaultPinnedInput.checked = Boolean(source.pinned);
  els.vaultMaskedInput.checked = Boolean(source.masked);
  els.vaultContentInput.value = source.content || "";
  els.vaultEditModal.hidden = false;
  window.setTimeout(() => els.vaultTitleInput.focus(), 0);
}

function closeVaultEditModal() {
  els.vaultEditModal.hidden = true;
  state.vaultEditingId = null;
}

async function saveVaultItem() {
  const payload = {
    title: els.vaultTitleInput.value.trim(),
    category: els.vaultCategorySelect.value || "其他",
    tags: els.vaultTagsInput.value,
    note: els.vaultNoteInput.value.trim(),
    pinned: els.vaultPinnedInput.checked,
    masked: els.vaultMaskedInput.checked,
    content: els.vaultContentInput.value,
  };
  if (!payload.title) {
    showToast("请填写标题。", "error");
    els.vaultTitleInput.focus();
    return;
  }
  if (!payload.content.trim()) {
    showToast("请填写要保存的内容。", "error");
    els.vaultContentInput.focus();
    return;
  }

  try {
    setBusy(true);
    const editingId = state.vaultEditingId;
    const data = editingId
      ? await api(`/api/vault/${encodeURIComponent(editingId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        })
      : await api("/api/vault", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    const saved = data.item;
    if (saved) {
      const idx = state.vaultItems.findIndex((row) => row.id === saved.id);
      if (idx >= 0) state.vaultItems[idx] = saved;
      else state.vaultItems.unshift(saved);
    }
    closeVaultEditModal();
    renderVaultItems();
    if (!els.vaultDetailModal.hidden && saved && state.vaultDetailId === saved.id) {
      renderVaultDetailModal();
    }
    showToast(editingId ? "重要记录已更新。" : "重要记录已保存。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function toggleVaultPin(itemId) {
  try {
    setBusy(true);
    const data = await api(`/api/vault/${encodeURIComponent(itemId)}/pin`, { method: "POST" });
    if (data.item) {
      const idx = state.vaultItems.findIndex((row) => row.id === data.item.id);
      if (idx >= 0) state.vaultItems[idx] = data.item;
    }
    renderVaultItems();
    if (!els.vaultDetailModal.hidden && state.vaultDetailId === itemId) {
      renderVaultDetailModal();
    }
    showToast(data.item?.pinned ? "已置顶该记录。" : "已取消置顶。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function deleteVaultItem(item) {
  if (!window.confirm(`确定删除重要记录「${item.title}」吗？\n删除前服务端会自动保留一份修改前备份。`)) return;
  try {
    setBusy(true);
    await api(`/api/vault/${encodeURIComponent(item.id)}`, { method: "DELETE" });
    state.vaultSelected.delete(item.id);
    if (state.vaultDetailId === item.id) closeVaultDetailModal();
    await loadVaultItems();
    showToast("记录已删除。");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function bulkDeleteVaultItems() {
  const ids = [...state.vaultSelected];
  if (!ids.length) return;
  if (!window.confirm(`确定删除勾选的 ${ids.length} 条重要记录吗？`)) return;
  try {
    setBusy(true);
    const result = await api("/api/vault/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    });
    state.vaultSelected.clear();
    if (ids.includes(state.vaultDetailId)) closeVaultDetailModal();
    await loadVaultItems();
    showToast(`已删除 ${result.removed} 条重要记录。`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function exportVault(format) {
  try {
    setBusy(true);
    const selectedIds = [...state.vaultSelected].filter((id) =>
      state.vaultItems.some((item) => item.id === id),
    );
    const payload = await api("/api/vault/export", {
      method: "POST",
      body: JSON.stringify({
        format,
        ids: selectedIds.length ? selectedIds : undefined,
      }),
    });
    const mime = format === "json" ? "application/json;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([payload.text || ""], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = payload.filename || `vault_backup.${format}`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(
      selectedIds.length
        ? `已导出勾选的 ${selectedIds.length} 条记录（${format.toUpperCase()}）。`
        : `已导出全部重要记录（${format.toUpperCase()}）。`,
    );
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function handleVaultFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const trimmed = text.trim();
    if (!trimmed) {
      showToast("文件内容为空。", "error");
      return;
    }
    const looksLikeJson = file.name.toLowerCase().endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[");
    if (looksLikeJson) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed) || (parsed && Array.isArray(parsed.items))) {
          setBusy(true);
          const result = await api("/api/vault/import", {
            method: "POST",
            body: JSON.stringify({ text: trimmed }),
          });
          await loadVaultItems();
          showToast(`导入备份完成：新增 ${result.created} 条，更新 ${result.updated} 条。`);
          return;
        }
      } catch {
        // Fall through to plain-text prefill modal
      } finally {
        setBusy(false);
      }
    }
    const baseName = file.name.replace(/\.[^.]+$/, "") || "导入记录";
    openVaultEditModal(null, {
      title: baseName,
      category: /key|token|env/i.test(file.name) ? "API Key" : "其他",
      content: text,
      note: `来自文件 ${file.name}`,
    });
  } catch (error) {
    showToast(`读取文件失败：${error.message}`, "error");
  } finally {
    els.vaultFileInput.value = "";
  }
}

function currentVaultDetailItem() {
  return state.vaultItems.find((item) => item.id === state.vaultDetailId) || null;
}

function openVaultDetailModal(itemId) {
  state.vaultDetailId = itemId;
  state.vaultDetailRevealed = false;
  renderVaultDetailModal();
  els.vaultDetailModal.hidden = false;
}

function closeVaultDetailModal() {
  els.vaultDetailModal.hidden = true;
  state.vaultDetailId = null;
  state.vaultDetailRevealed = false;
}

function extractVaultQuickItems(content) {
  const lines = String(content || "").split("\n");
  const kvItems = [];
  const cardGroups = [];

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || /^[═=\-_*~─━]{4,}$/.test(trimmed)) continue;

    if (trimmed.includes("----")) {
      const rawParts = trimmed.split("----").map((part) => part.trim()).filter(Boolean);
      if (rawParts.length >= 2) {
        const parts = [];
        const baseLabels = ["账号", "密码", "密钥", "附加字段"];
        rawParts.forEach((part, idx) => {
          if (idx >= 2 && /\s{2,}/.test(part)) {
            const subTokens = part.split(/\s+/).filter(Boolean);
            subTokens.forEach((token, subIdx) => {
              parts.push({ label: `密钥 ${subIdx + 1}`, value: token });
            });
          } else {
            parts.push({ label: baseLabels[idx] || `字段 ${idx + 1}`, value: part });
          }
        });
        if (i + 1 < lines.length) {
          const nextTrimmed = lines[i + 1].trim();
          if (
            nextTrimmed &&
            !nextTrimmed.includes("----") &&
            !/[:：=]/.test(nextTrimmed) &&
            /^[A-Za-z0-9_-]{16,80}$/.test(nextTrimmed)
          ) {
            parts.push({ label: "附加密钥", value: nextTrimmed });
            i += 1;
          }
        }
        cardGroups.push({ index: cardGroups.length + 1, raw: trimmed, parts });
        continue;
      }
    }

    const kvMatch = trimmed.match(/^([A-Za-z0-9_\u4e00-\u9fa5][A-Za-z0-9_\s./\-\u4e00-\u9fa5]{0,30}?)\s*[:：=]\s*(.+)$/);
    if (kvMatch) {
      const key = kvMatch[1].trim();
      const value = kvMatch[2].trim();
      if (key && value && !/^https?$/i.test(key)) {
        kvItems.push({ key, value });
      }
    }
  }

  return { kvItems, cardGroups };
}

function maskDisplayValue(value) {
  const text = String(value || "");
  if (text.length <= 8) return "••••••••";
  return `${text.slice(0, 3)}••••••${text.slice(-3)}`;
}

function renderVaultDetailModal() {
  const item = currentVaultDetailItem();
  if (!item) {
    closeVaultDetailModal();
    return;
  }

  const shouldMask = Boolean(item.masked && !state.vaultDetailRevealed);
  els.vaultDetailTitle.textContent = item.title;
  els.vaultDetailMeta.textContent = `创建于 ${formatLocalDateTime(item.created_at)} · 更新于 ${formatLocalDateTime(item.updated_at)}`;

  els.vaultDetailBadges.replaceChildren();
  const catPill = document.createElement("span");
  catPill.className = `vault-cat-pill ${vaultCategoryClass(item.category)}`;
  catPill.textContent = item.category || "其他";
  els.vaultDetailBadges.append(catPill);
  if (item.pinned) {
    const pinBadge = document.createElement("span");
    pinBadge.className = "vault-pin-badge";
    pinBadge.textContent = "已置顶";
    els.vaultDetailBadges.append(pinBadge);
  }
  for (const tag of item.tags || []) {
    const pill = document.createElement("span");
    pill.className = "vault-tag-pill";
    pill.textContent = tag;
    els.vaultDetailBadges.append(pill);
  }

  els.vaultDetailToggleMaskBtn.hidden = !item.masked;
  els.vaultDetailToggleMaskBtn.textContent = shouldMask ? "显示明文" : "隐藏明文";
  els.vaultDetailPinBtn.textContent = item.pinned ? "取消置顶" : "置顶";

  if (item.note) {
    els.vaultDetailNote.hidden = false;
    els.vaultDetailNote.textContent = `备注：${item.note}`;
  } else {
    els.vaultDetailNote.hidden = true;
    els.vaultDetailNote.textContent = "";
  }

  const { kvItems, cardGroups } = extractVaultQuickItems(item.content);
  els.vaultQuickCopyList.replaceChildren();
  if (kvItems.length || cardGroups.length) {
    els.vaultQuickCopySection.hidden = false;

    for (const entry of kvItems) {
      const row = document.createElement("div");
      row.className = "vault-quick-row";

      const keyEl = document.createElement("span");
      keyEl.className = "vault-quick-key";
      keyEl.textContent = entry.key;
      keyEl.title = entry.key;

      const valEl = document.createElement("span");
      valEl.className = "vault-quick-val";
      valEl.textContent = shouldMask ? maskDisplayValue(entry.value) : entry.value;

      const actions = document.createElement("div");
      actions.className = "vault-quick-actions";
      if (/^https?:\/\/\S+$/i.test(entry.value) && !shouldMask) {
        const openLink = document.createElement("a");
        openLink.className = "vault-quick-link";
        openLink.href = entry.value;
        openLink.target = "_blank";
        openLink.rel = "noopener noreferrer";
        openLink.textContent = "打开";
        actions.append(openLink);
      }
      actions.append(copyButton(entry.value, entry.key));
      row.append(keyEl, valEl, actions);
      els.vaultQuickCopyList.append(row);
    }

    for (const group of cardGroups) {
      const card = document.createElement("div");
      card.className = "vault-quick-card-group";

      const head = document.createElement("div");
      head.className = "vault-quick-card-head";
      const label = document.createElement("span");
      label.textContent = `第 ${group.index} 组`;
      head.append(label, copyButton(group.raw, `第 ${group.index} 组整行`));

      const partsWrap = document.createElement("div");
      partsWrap.className = "vault-quick-card-parts";
      for (const part of group.parts) {
        const chip = document.createElement("div");
        chip.className = "vault-part-chip";
        const partLabel = document.createElement("span");
        partLabel.className = "vault-part-label";
        partLabel.textContent = part.label;
        const partText = document.createElement("span");
        partText.className = "vault-part-text";
        partText.textContent = shouldMask ? maskDisplayValue(part.value) : part.value;
        chip.append(partLabel, partText, copyButton(part.value, `第 ${group.index} 组${part.label}`));
        partsWrap.append(chip);
      }

      card.append(head, partsWrap);
      els.vaultQuickCopyList.append(card);
    }
  } else {
    els.vaultQuickCopySection.hidden = true;
  }

  els.vaultDetailLineCount.textContent = `${item.line_count || 1} 行`;
  els.vaultDetailContent.textContent = shouldMask
    ? String(item.content || "")
        .split("\n")
        .map((line) => (line.trim() ? "••••••••••••••••" : ""))
        .join("\n")
    : item.content;
}

els.chooseFileBtn.addEventListener("click", () => els.fileInput.click());
els.fileInput.addEventListener("change", () => handleFile(els.fileInput.files?.[0]));
els.showAccountTab.addEventListener("click", showAccountModule);
els.showSmsTab.addEventListener("click", showSmsView);
els.showVaultTab.addEventListener("click", showVaultView);
els.showAccountTabFromSms.addEventListener("click", showAccountModule);
els.showSmsTabFromSms.addEventListener("click", showSmsView);
els.showVaultTabFromSms.addEventListener("click", showVaultView);
els.showAccountTabFromVault.addEventListener("click", showAccountModule);
els.showSmsTabFromVault.addEventListener("click", showSmsView);
els.showVaultTabFromVault.addEventListener("click", showVaultView);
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
els.accountSortSelect.addEventListener("change", () => {
  state.accountSort = els.accountSortSelect.value;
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

els.smsChooseFileBtn.addEventListener("click", () => els.smsFileInput.click());
els.smsFileInput.addEventListener("change", () => handleSmsFile(els.smsFileInput.files?.[0]));
els.smsImportBtn.addEventListener("click", () => {
  if (state.smsFileText) {
    importSmsText(state.smsFileText, state.smsFileName || "文件");
  } else {
    openSmsPasteModal();
  }
});
els.smsExportBtn.addEventListener("click", exportSmsNumbers);
els.smsBulkDeleteBtn.addEventListener("click", bulkDeleteSmsNumbers);
els.smsDeleteAllBtn.addEventListener("click", deleteAllSmsNumbers);
els.smsPasteImportBtn.addEventListener("click", openSmsPasteModal);
els.reloadSmsBtn.addEventListener("click", loadSmsNumbers);
els.smsSearch.addEventListener("input", () => {
  state.smsPage = 1;
  renderSmsNumbers();
});
els.smsSortSelect.addEventListener("change", () => {
  state.smsSort = els.smsSortSelect.value;
  state.smsPage = 1;
  renderSmsNumbers();
});
els.smsPageSizeSelect.addEventListener("change", () => {
  state.smsPageSize = Number(els.smsPageSizeSelect.value);
  state.smsPage = 1;
  renderSmsNumbers();
});
els.smsSelectAll.addEventListener("change", () => {
  const { visible } = currentSmsPageData();
  for (const item of visible) {
    if (els.smsSelectAll.checked) {
      state.smsSelected.add(item.phone);
    } else {
      state.smsSelected.delete(item.phone);
    }
  }
  renderSmsNumbers();
});
els.smsFirstPageBtn.addEventListener("click", () => goToSmsPage(1));
els.smsPrevPageBtn.addEventListener("click", () => goToSmsPage(state.smsPage - 1));
els.smsNextPageBtn.addEventListener("click", () => goToSmsPage(state.smsPage + 1));
els.smsLastPageBtn.addEventListener("click", () => goToSmsPage(currentSmsPageData().totalPages));
els.smsJumpPageInput.addEventListener("change", () => goToSmsPage(Number(els.smsJumpPageInput.value) || 1));

els.closePasteBtn.addEventListener("click", closePasteModal);
els.cancelPasteBtn.addEventListener("click", closePasteModal);
els.confirmPasteBtn.addEventListener("click", async () => {
  await importText(els.pasteText.value, "粘贴文本");
  closePasteModal();
});
els.pasteModal.addEventListener("click", (event) => {
  if (event.target === els.pasteModal) closePasteModal();
});

els.closeSmsPasteBtn.addEventListener("click", closeSmsPasteModal);
els.cancelSmsPasteBtn.addEventListener("click", closeSmsPasteModal);
els.confirmSmsPasteBtn.addEventListener("click", async () => {
  await importSmsText(els.smsPasteText.value, "粘贴文本");
  closeSmsPasteModal();
});
els.smsPasteModal.addEventListener("click", (event) => {
  if (event.target === els.smsPasteModal) closeSmsPasteModal();
});

els.closeSmsDetailBtn.addEventListener("click", closeSmsDetailModal);
els.copySmsCodeBtn.addEventListener("click", () => copyText(els.smsLatestCode.textContent, "验证码"));
els.smsDetailModal.addEventListener("click", (event) => {
  if (event.target === els.smsDetailModal) closeSmsDetailModal();
});
els.closeSmsBindingBtn.addEventListener("click", closeSmsBindingModal);
els.addSmsBindingBtn.addEventListener("click", addSmsBoundAccount);
els.smsBindingInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addSmsBoundAccount();
});
els.smsBindingModal.addEventListener("click", (event) => {
  if (event.target === els.smsBindingModal) closeSmsBindingModal();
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
  els.smsDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.smsDropZone.classList.add("dragging");
  });
  els.vaultDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.vaultDropZone.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  els.dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.dropZone.classList.remove("dragging");
  });
  els.smsDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.smsDropZone.classList.remove("dragging");
  });
  els.vaultDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.vaultDropZone.classList.remove("dragging");
  });
}
els.dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  handleFile(file);
});
els.dropZone.addEventListener("click", () => els.fileInput.click());
els.smsDropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  handleSmsFile(file);
});
els.smsDropZone.addEventListener("click", () => els.smsFileInput.click());
els.vaultDropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  handleVaultFile(file);
});
els.vaultDropZone.addEventListener("click", () => els.vaultFileInput.click());

els.vaultCategoryFilter.addEventListener("change", () => {
  state.vaultCategory = els.vaultCategoryFilter.value;
  state.vaultPage = 1;
  renderVaultItems();
});
els.vaultSearch.addEventListener("input", () => {
  state.vaultPage = 1;
  renderVaultItems();
});
els.vaultSortSelect.addEventListener("change", () => {
  state.vaultSort = els.vaultSortSelect.value;
  state.vaultPage = 1;
  renderVaultItems();
});
els.vaultNewBtn.addEventListener("click", () => openVaultEditModal());
els.vaultImportFileBtn.addEventListener("click", () => els.vaultFileInput.click());
els.vaultFileInput.addEventListener("change", () => handleVaultFile(els.vaultFileInput.files?.[0]));
els.vaultExportTxtBtn.addEventListener("click", () => exportVault("txt"));
els.vaultExportJsonBtn.addEventListener("click", () => exportVault("json"));
els.vaultBulkDeleteBtn.addEventListener("click", bulkDeleteVaultItems);
els.reloadVaultBtn.addEventListener("click", loadVaultItems);
els.vaultPageSizeSelect.addEventListener("change", () => {
  state.vaultPageSize = Number(els.vaultPageSizeSelect.value);
  state.vaultPage = 1;
  renderVaultItems();
});
els.vaultSelectAll.addEventListener("change", () => {
  const { visible } = currentVaultPageData();
  for (const item of visible) {
    if (els.vaultSelectAll.checked) state.vaultSelected.add(item.id);
    else state.vaultSelected.delete(item.id);
  }
  renderVaultItems();
});
els.vaultFirstPageBtn.addEventListener("click", () => goToVaultPage(1));
els.vaultPrevPageBtn.addEventListener("click", () => goToVaultPage(state.vaultPage - 1));
els.vaultNextPageBtn.addEventListener("click", () => goToVaultPage(state.vaultPage + 1));
els.vaultLastPageBtn.addEventListener("click", () => goToVaultPage(currentVaultPageData().totalPages));
els.vaultJumpPageInput.addEventListener("change", () => goToVaultPage(Number(els.vaultJumpPageInput.value) || 1));

els.vaultCategorySelect.addEventListener("change", () => {
  if (!state.vaultEditingId && els.vaultCategorySelect.value === "API Key") {
    els.vaultMaskedInput.checked = true;
  }
});
els.closeVaultEditBtn.addEventListener("click", closeVaultEditModal);
els.cancelVaultEditBtn.addEventListener("click", closeVaultEditModal);
els.saveVaultBtn.addEventListener("click", saveVaultItem);
els.vaultEditModal.addEventListener("click", (event) => {
  if (event.target === els.vaultEditModal) closeVaultEditModal();
});

els.closeVaultDetailBtn.addEventListener("click", closeVaultDetailModal);
els.vaultDetailModal.addEventListener("click", (event) => {
  if (event.target === els.vaultDetailModal) closeVaultDetailModal();
});
els.vaultDetailCopyAllBtn.addEventListener("click", () => {
  const item = currentVaultDetailItem();
  if (item) copyText(item.content, item.title);
});
els.vaultDetailToggleMaskBtn.addEventListener("click", () => {
  state.vaultDetailRevealed = !state.vaultDetailRevealed;
  renderVaultDetailModal();
});
els.vaultDetailPinBtn.addEventListener("click", () => {
  const item = currentVaultDetailItem();
  if (item) toggleVaultPin(item.id);
});
els.vaultDetailEditBtn.addEventListener("click", () => {
  const item = currentVaultDetailItem();
  if (item) openVaultEditModal(item);
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!els.vaultEditModal.hidden) {
    closeVaultEditModal();
    return;
  }
  if (!els.pasteModal.hidden) closePasteModal();
  if (!els.smsPasteModal.hidden) closeSmsPasteModal();
  if (!els.smsDetailModal.hidden) closeSmsDetailModal();
  if (!els.smsBindingModal.hidden) closeSmsBindingModal();
  if (!els.vaultDetailModal.hidden) closeVaultDetailModal();
  if (!els.messageModal.hidden) closeMessageModal();
});

loadAccounts();
loadSmsNumbers();
loadVaultItems();
