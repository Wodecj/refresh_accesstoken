from __future__ import annotations

import argparse
import html
import imaplib
import json
import mimetypes
import os
import re
import shutil
import socket
import ssl
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from email.header import decode_header
from email.message import Message
from email.parser import BytesParser
from email.policy import default
from email.utils import getaddresses, parsedate_to_datetime
from html.parser import HTMLParser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any


APP_VERSION = "0.2.1"

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
DATA_DIR = Path(os.environ.get("REFRESH_DATA_DIR", str(BASE_DIR / "data")))
ACCOUNTS_FILE = DATA_DIR / "accounts.json"
SMS_NUMBERS_FILE = DATA_DIR / "sms_numbers.json"
VAULT_ITEMS_FILE = DATA_DIR / "vault_items.json"

TOKEN_URL = "https://login.microsoftonline.com/common/oauth2/v2.0/token"
IMAP_HOST = "outlook.office365.com"
IMAP_PORT = 993
DEFAULT_LIMIT = 30
MAX_LIMIT = 100

TOKEN_SCOPES = (
    "https://outlook.office.com/IMAP.AccessAsUser.All offline_access",
    "https://outlook.office.com/IMAP.AccessAsUser.All https://outlook.office.com/POP.AccessAsUser.All https://outlook.office.com/SMTP.Send offline_access",
    None,
)
TOKEN_CACHE: dict[str, dict[str, Any]] = {}
TOKEN_CACHE_LOCK = threading.Lock()


class ApiError(Exception):
    def __init__(self, status: int, message: str, detail: str | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.message = message
        self.detail = detail


class HTMLTextExtractor(HTMLParser):
    block_tags = {
        "address",
        "article",
        "aside",
        "blockquote",
        "br",
        "div",
        "footer",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "header",
        "li",
        "main",
        "p",
        "pre",
        "section",
        "table",
        "tr",
    }

    skip_tags = {"script", "style"}

    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        lower = tag.lower()
        if lower in self.skip_tags:
            self._skip_depth += 1
            return
        if lower in self.block_tags:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        lower = tag.lower()
        if lower in self.skip_tags:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if lower in self.block_tags:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if data and self._skip_depth == 0:
            self.parts.append(data)

    def text(self) -> str:
        value = html.unescape("".join(self.parts))
        value = re.sub(r"[ \t\r\f\v]+", " ", value)
        value = re.sub(r"\n\s*\n\s*\n+", "\n\n", value)
        return value.strip()


@dataclass
class TokenResult:
    access_token: str
    expires_in: int | None
    refresh_token: str | None
    scope: str | None


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def mask_secret(value: str | None, keep: int = 4) -> str:
    if not value:
        return ""
    if len(value) <= keep * 2:
        return "*" * len(value)
    return f"{value[:keep]}...{value[-keep:]}"


def mask_url(value: str | None) -> str:
    if not value:
        return ""
    try:
        parsed = urllib.parse.urlparse(value)
    except Exception:
        return mask_secret(value)

    host = parsed.netloc or ""
    path = parsed.path or ""
    query = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
    masked_query = []
    for key, item_value in query:
        if key.lower() in {"token", "access_token", "key", "api_key", "apikey"}:
            masked_query.append((key, mask_secret(item_value)))
        else:
            masked_query.append((key, item_value))
    query_text = urllib.parse.urlencode(masked_query)
    return urllib.parse.urlunparse((parsed.scheme, host, path, "", query_text, ""))


def decode_mime(value: str | None) -> str:
    if not value:
        return ""

    decoded: list[str] = []
    for chunk, charset in decode_header(value):
        if isinstance(chunk, bytes):
            enc = charset or "utf-8"
            try:
                decoded.append(chunk.decode(enc, errors="replace"))
            except LookupError:
                decoded.append(chunk.decode("utf-8", errors="replace"))
        else:
            decoded.append(chunk)
    return "".join(decoded).strip()


def decode_addresses(value: str | None) -> str:
    if not value:
        return ""

    rendered: list[str] = []
    for name, address in getaddresses([value]):
        name = decode_mime(name)
        if name and address:
            rendered.append(f"{name} <{address}>")
        elif address:
            rendered.append(address)
        elif name:
            rendered.append(name)
    return ", ".join(rendered)


def parse_message_date(value: str | None) -> dict[str, str | None]:
    if not value:
        return {"raw": "", "iso": None}
    try:
        parsed = parsedate_to_datetime(value)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return {"raw": value, "iso": parsed.astimezone(timezone.utc).isoformat(timespec="seconds")}
    except (TypeError, ValueError, IndexError, OverflowError):
        return {"raw": value, "iso": None}


def decode_part_payload(part: Message) -> str:
    payload = part.get_payload(decode=True)
    if payload is None:
        raw = part.get_payload()
        return raw if isinstance(raw, str) else ""

    charset = part.get_content_charset() or "utf-8"
    try:
        return payload.decode(charset, errors="replace")
    except LookupError:
        return payload.decode("utf-8", errors="replace")


def strip_html(value: str) -> str:
    parser = HTMLTextExtractor()
    try:
        parser.feed(value)
        parser.close()
        return parser.text()
    except Exception:
        return re.sub(r"<[^>]+>", " ", value)


def extract_message_body(msg: Message) -> dict[str, Any]:
    plain_parts: list[str] = []
    html_parts: list[str] = []
    attachments: list[dict[str, Any]] = []

    candidates = msg.walk() if msg.is_multipart() else [msg]
    for part in candidates:
        if part.is_multipart():
            continue

        content_type = part.get_content_type().lower()
        disposition = (part.get_content_disposition() or "").lower()
        filename = decode_mime(part.get_filename())

        if disposition == "attachment" or filename:
            payload = part.get_payload(decode=True)
            attachments.append(
                {
                    "filename": filename or "attachment",
                    "content_type": content_type,
                    "size": len(payload) if payload else 0,
                }
            )
            continue

        if content_type == "text/plain":
            text = decode_part_payload(part).strip()
            if text:
                plain_parts.append(text)
        elif content_type == "text/html":
            text = decode_part_payload(part).strip()
            if text:
                html_parts.append(text)

    html_body = "\n".join(html_parts).strip()

    if plain_parts:
        body = "\n\n".join(plain_parts).strip()
        source = "text/plain"
    elif html_body:
        body = strip_html(html_body).strip()
        source = "text/html"
    else:
        body = ""
        source = "empty"

    return {"text": body, "html": html_body, "source": source, "attachments": attachments}


def compact_preview(value: str, length: int = 180) -> str:
    text = re.sub(r"\s+", " ", value).strip()
    if len(text) <= length:
        return text
    return text[: length - 1].rstrip() + "…"


def extract_verification_code(message: dict[str, Any]) -> str:
    text = "\n".join(
        [
            str(message.get("subject", "")),
            str(message.get("preview", "")),
            str(message.get("body", "")),
        ]
    )
    compact = re.sub(r"\s+", " ", text)
    patterns = [
        re.compile(r"(?:验证码|验证代码|登录代码|临时验证码|校验码|安全代码|code|verification code|login code|security code|passcode)[^\d]{0,80}(\d[\d\s-]{2,12}\d)", re.I),
        re.compile(r"\b(\d{6})\b"),
        re.compile(r"\b(\d{4,8})\b"),
    ]

    for pattern in patterns:
        match = pattern.search(compact)
        if not match:
            continue
        digits = re.sub(r"\D", "", match.group(1))
        if 4 <= len(digits) <= 8:
            return digits
    return ""


def parse_email_message(raw: bytes, uid: str, flags: bytes | str | None = None, detail: bool = False) -> dict[str, Any]:
    msg = BytesParser(policy=default).parsebytes(raw)
    body = extract_message_body(msg)
    date = parse_message_date(msg.get("Date"))
    message = {
        "uid": uid,
        "subject": decode_mime(msg.get("Subject")) or "(无主题)",
        "from": decode_addresses(msg.get("From")),
        "to": decode_addresses(msg.get("To")),
        "cc": decode_addresses(msg.get("Cc")),
        "date": date["raw"],
        "date_iso": date["iso"],
        "message_id": msg.get("Message-ID", ""),
        "preview": compact_preview(body["text"]),
        "seen": "\\Seen" in (flags.decode("utf-8", errors="ignore") if isinstance(flags, bytes) else (flags or "")),
        "body_source": body["source"],
        "attachments": body["attachments"],
    }
    if detail:
        message["body"] = body["text"]
        message["body_html"] = body["html"]
    return message


def parse_email_headers(raw: bytes, uid: str, flags: bytes | str | None = None) -> dict[str, Any]:
    msg = BytesParser(policy=default).parsebytes(raw)
    date = parse_message_date(msg.get("Date"))
    return {
        "uid": uid,
        "subject": decode_mime(msg.get("Subject")) or "(无主题)",
        "from": decode_addresses(msg.get("From")),
        "to": decode_addresses(msg.get("To")),
        "cc": decode_addresses(msg.get("Cc")),
        "date": date["raw"],
        "date_iso": date["iso"],
        "message_id": msg.get("Message-ID", ""),
        "preview": "",
        "seen": "\\Seen" in (flags.decode("utf-8", errors="ignore") if isinstance(flags, bytes) else (flags or "")),
        "body_source": "headers",
        "attachments": [],
    }


def sanitize_mailbox(value: str | None) -> str:
    mailbox = (value or "INBOX").strip() or "INBOX"
    if not re.fullmatch(r"[A-Za-z0-9 _./-]{1,80}", mailbox):
        raise ApiError(400, "邮箱文件夹名称不合法")
    return mailbox


def parse_uid_list(value: str | None, limit: int = 50) -> list[str]:
    if not value:
        raise ApiError(400, "uids 不能为空")

    uids: list[str] = []
    for part in value.split(","):
        uid = part.strip()
        if not uid:
            continue
        if not re.fullmatch(r"\d+", uid):
            raise ApiError(400, "邮件 UID 不合法")
        if uid not in uids:
            uids.append(uid)

    if not uids:
        raise ApiError(400, "uids 不能为空")
    if len(uids) > limit:
        raise ApiError(400, f"一次最多识别 {limit} 封邮件")
    return uids


class AccountStore:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write({"accounts": []})

    def _read(self) -> dict[str, Any]:
        try:
            with self.path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
        except FileNotFoundError:
            data = {"accounts": []}
        except json.JSONDecodeError as exc:
            raise ApiError(500, "账号数据文件不是有效 JSON", str(exc)) from exc
        if not isinstance(data, dict) or not isinstance(data.get("accounts"), list):
            raise ApiError(500, "账号数据文件结构不正确")
        return data

    def _write(self, data: dict[str, Any]) -> None:
        tmp = self.path.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp, self.path)

    def list_public(self) -> list[dict[str, Any]]:
        data = self._read()
        accounts = sorted(data["accounts"], key=lambda item: item.get("email", "").lower())
        return [self._public(item) for item in accounts]

    def export_text(self, delimiter: str, email_addresses: list[str] | None = None) -> str:
        data = self._read()
        accounts = sorted(data["accounts"], key=lambda item: item.get("email", "").lower())
        if email_addresses is not None:
            selected = {item.strip().lower() for item in email_addresses if item.strip()}
            accounts = [item for item in accounts if item.get("email", "").lower() in selected]
        lines = []
        for account in accounts:
            lines.append(
                delimiter.join(
                    [
                        str(account.get("email", "")),
                        str(account.get("password", "")),
                        str(account.get("client_id", "")),
                        str(account.get("refresh_token", "")),
                    ]
                )
            )
        return "\n".join(lines)

    def get(self, email_address: str) -> dict[str, Any]:
        normalized = email_address.strip().lower()
        for account in self._read()["accounts"]:
            if account.get("email", "").lower() == normalized:
                return account
        raise ApiError(404, "账号不存在")

    def upsert_many(self, rows: list[dict[str, str]]) -> dict[str, Any]:
        data = self._read()
        accounts = data["accounts"]
        created = 0
        updated = 0
        skipped: list[dict[str, Any]] = []

        by_email = {item.get("email", "").lower(): item for item in accounts}
        for row in rows:
            try:
                account = self._normalize_account(row)
            except ApiError as exc:
                skipped.append({"email": row.get("email", ""), "reason": exc.message})
                continue

            key = account["email"].lower()
            existing = by_email.get(key)
            stamp = now_iso()
            if existing:
                existing.update(account)
                existing["updated_at"] = stamp
                updated += 1
            else:
                account["created_at"] = stamp
                account["updated_at"] = stamp
                accounts.append(account)
                by_email[key] = account
                created += 1

        self._write(data)
        return {"created": created, "updated": updated, "skipped": skipped}

    def delete(self, email_address: str) -> None:
        normalized = email_address.strip().lower()
        data = self._read()
        before = len(data["accounts"])
        data["accounts"] = [item for item in data["accounts"] if item.get("email", "").lower() != normalized]
        if len(data["accounts"]) == before:
            raise ApiError(404, "账号不存在")
        self._write(data)

    def delete_many(self, email_addresses: list[str]) -> int:
        normalized = {item.strip().lower() for item in email_addresses if item.strip()}
        if not normalized:
            return 0

        data = self._read()
        before = len(data["accounts"])
        data["accounts"] = [item for item in data["accounts"] if item.get("email", "").lower() not in normalized]
        removed = before - len(data["accounts"])
        if removed:
            self._write(data)
        return removed

    def clear(self) -> int:
        data = self._read()
        count = len(data["accounts"])
        if count:
            data["accounts"] = []
            self._write(data)
        return count

    def update_token(self, email_address: str, refresh_token: str | None, token_scope: str | None, expires_in: int | None) -> None:
        if not refresh_token and not token_scope and expires_in is None:
            return

        data = self._read()
        normalized = email_address.strip().lower()
        for account in data["accounts"]:
            if account.get("email", "").lower() == normalized:
                if refresh_token:
                    account["refresh_token"] = refresh_token
                account["last_token_scope"] = token_scope
                account["last_token_expires_in"] = expires_in
                account["last_token_at"] = now_iso()
                account["updated_at"] = now_iso()
                self._write(data)
                return
        raise ApiError(404, "账号不存在")

    def _normalize_account(self, row: dict[str, str]) -> dict[str, str]:
        email_address = (row.get("email") or "").strip()
        password = row.get("password") or ""
        client_id = (row.get("client_id") or "").strip()
        refresh_token = (row.get("refresh_token") or "").strip()

        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email_address):
            raise ApiError(400, "邮箱格式不正确")
        if not client_id:
            raise ApiError(400, "client_id 不能为空")
        if not refresh_token:
            raise ApiError(400, "refresh_token 不能为空")

        return {
            "email": email_address,
            "password": password,
            "client_id": client_id,
            "refresh_token": refresh_token,
        }

    def _public(self, account: dict[str, Any]) -> dict[str, Any]:
        return {
            "email": account.get("email", ""),
            "password": account.get("password", ""),
            "password_masked": mask_secret(account.get("password"), 2),
            "client_id": account.get("client_id", ""),
            "client_id_masked": mask_secret(account.get("client_id")),
            "has_password": bool(account.get("password")),
            "refresh_token": account.get("refresh_token", ""),
            "refresh_token_masked": mask_secret(account.get("refresh_token")),
            "created_at": account.get("created_at"),
            "updated_at": account.get("updated_at"),
            "last_token_at": account.get("last_token_at"),
            "last_token_scope": account.get("last_token_scope"),
            "last_token_expires_in": account.get("last_token_expires_in"),
        }


def normalize_delimiter(value: Any) -> str:
    delimiter = str(value if value is not None else "----")
    if delimiter == "":
        raise ApiError(400, "分隔符不能为空")
    if "\n" in delimiter or "\r" in delimiter:
        raise ApiError(400, "分隔符不能包含换行")
    if len(delimiter) > 20:
        raise ApiError(400, "分隔符太长")
    return delimiter


def parse_import_text(text: str, delimiter: str = "----") -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        parts = stripped.split(delimiter, 3)
        if len(parts) != 4:
            rows.append({"email": "", "password": "", "client_id": "", "refresh_token": ""})
            continue
        rows.append(
            {
                "email": parts[0].strip(),
                "password": parts[1],
                "client_id": parts[2].strip(),
                "refresh_token": parts[3].strip(),
            }
        )
    return rows


class SmsNumberStore:
    default_note = "美区手机号接码-实卡接码-有效期10天"
    bind_limit = 3

    def __init__(self, path: Path) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write({"numbers": []})

    def _read(self) -> dict[str, Any]:
        try:
            with self.path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
        except FileNotFoundError:
            data = {"numbers": []}
        except json.JSONDecodeError as exc:
            raise ApiError(500, "接码数据文件不是有效 JSON", str(exc)) from exc
        if not isinstance(data, dict) or not isinstance(data.get("numbers"), list):
            raise ApiError(500, "接码数据文件结构不正确")
        return data

    def _write(self, data: dict[str, Any]) -> None:
        tmp = self.path.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp, self.path)

    def list_public(self) -> list[dict[str, Any]]:
        data = self._read()
        numbers = sorted(data["numbers"], key=lambda item: item.get("phone", ""))
        return [self._public(item) for item in numbers]

    def export_text(self, delimiter: str, phones: list[str] | None = None) -> str:
        data = self._read()
        numbers = sorted(data["numbers"], key=lambda item: item.get("phone", ""))
        if phones is not None:
            selected = {self._normalize_phone(phone) for phone in phones if phone.strip()}
            numbers = [item for item in numbers if item.get("phone") in selected]
        return "\n".join(delimiter.join([str(item.get("phone", "")), str(item.get("url", ""))]) for item in numbers)

    def get(self, phone: str) -> dict[str, Any]:
        normalized = self._normalize_phone(phone)
        for item in self._read()["numbers"]:
            if item.get("phone") == normalized:
                return item
        raise ApiError(404, "手机号不存在")

    def upsert_many(self, rows: list[dict[str, str]]) -> dict[str, Any]:
        data = self._read()
        numbers = data["numbers"]
        created = 0
        updated = 0
        skipped: list[dict[str, Any]] = []
        by_phone = {item.get("phone"): item for item in numbers}

        for row in rows:
            try:
                number = self._normalize_number(row)
            except ApiError as exc:
                skipped.append({"phone": row.get("phone", ""), "reason": exc.message})
                continue

            existing = by_phone.get(number["phone"])
            stamp = now_iso()
            if existing:
                existing.update(number)
                existing["updated_at"] = stamp
                updated += 1
            else:
                number["seen_codes"] = []
                number["code_count"] = 0
                number["created_at"] = stamp
                number["updated_at"] = stamp
                numbers.append(number)
                by_phone[number["phone"]] = number
                created += 1

        self._write(data)
        return {"created": created, "updated": updated, "skipped": skipped}

    def delete(self, phone: str) -> None:
        normalized = self._normalize_phone(phone)
        data = self._read()
        before = len(data["numbers"])
        data["numbers"] = [item for item in data["numbers"] if item.get("phone") != normalized]
        if len(data["numbers"]) == before:
            raise ApiError(404, "手机号不存在")
        self._write(data)

    def delete_many(self, phones: list[str]) -> int:
        normalized = {self._normalize_phone(phone) for phone in phones if phone.strip()}
        if not normalized:
            return 0
        data = self._read()
        before = len(data["numbers"])
        data["numbers"] = [item for item in data["numbers"] if item.get("phone") not in normalized]
        removed = before - len(data["numbers"])
        if removed:
            self._write(data)
        return removed

    def clear(self) -> int:
        data = self._read()
        count = len(data["numbers"])
        if count:
            data["numbers"] = []
            self._write(data)
        return count

    def update_fetch(self, phone: str, latest_code: str, record_count: int, codes: list[str]) -> int:
        data = self._read()
        normalized = self._normalize_phone(phone)
        for item in data["numbers"]:
            if item.get("phone") == normalized:
                seen_codes = [str(code) for code in item.get("seen_codes", []) if code]
                baseline_count = self._safe_int(item.get("baseline_code_count"), 0)
                previous_count = self._safe_int(item.get("code_count"), baseline_count + len(seen_codes))
                for code in codes:
                    if code and code not in seen_codes:
                        seen_codes.append(code)
                item["seen_codes"] = seen_codes[-100:]
                item["code_count"] = max(previous_count, baseline_count + len(seen_codes), len(seen_codes))
                if latest_code:
                    item["last_code"] = latest_code
                item["last_record_count"] = record_count
                item["last_fetched_at"] = now_iso()
                item["updated_at"] = now_iso()
                self._write(data)
                return int(item["code_count"])
        return 0

    def add_bound_account(self, phone: str, account_name: str) -> dict[str, Any]:
        normalized = self._normalize_phone(phone)
        account = self._normalize_bound_account(account_name)
        data = self._read()
        for item in data["numbers"]:
            if item.get("phone") == normalized:
                accounts = self._bound_accounts(item)
                if account in accounts:
                    return self._public(item)
                if len(accounts) >= self.bind_limit:
                    raise ApiError(400, f"每个手机号最多绑定 {self.bind_limit} 个账号")
                accounts.append(account)
                item["bound_accounts"] = accounts
                item["updated_at"] = now_iso()
                self._write(data)
                return self._public(item)
        raise ApiError(404, "手机号不存在")

    def delete_bound_account(self, phone: str, account_name: str) -> dict[str, Any]:
        normalized = self._normalize_phone(phone)
        account = self._normalize_bound_account(account_name)
        data = self._read()
        for item in data["numbers"]:
            if item.get("phone") == normalized:
                accounts = [value for value in self._bound_accounts(item) if value != account]
                item["bound_accounts"] = accounts
                item["updated_at"] = now_iso()
                self._write(data)
                return self._public(item)
        raise ApiError(404, "手机号不存在")

    def _normalize_number(self, row: dict[str, str]) -> dict[str, str]:
        phone = self._normalize_phone(row.get("phone", ""))
        url = (row.get("url") or "").strip()
        url_match = re.search(r"https?://[^\s，。]+", url)
        if url_match:
            url = url_match.group(0)
        url = url.rstrip("?.。．,，;；")
        parsed = urllib.parse.urlparse(url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ApiError(400, "取码链接必须是 http 或 https URL")
        return {"phone": phone, "url": url, "note": self.default_note}

    def _normalize_phone(self, value: str) -> str:
        phone = (value or "").strip().replace(" ", "")
        if not re.fullmatch(r"\+?\d{6,20}", phone):
            raise ApiError(400, "手机号格式不正确")
        if not phone.startswith("+"):
            phone = f"+{phone}"
        return phone

    def _normalize_bound_account(self, value: str) -> str:
        account = str(value or "").strip()
        if not account:
            raise ApiError(400, "已绑账号不能为空")
        if len(account) > 200:
            raise ApiError(400, "已绑账号太长")
        return account

    def _bound_accounts(self, item: dict[str, Any]) -> list[str]:
        raw_accounts = item.get("bound_accounts", [])
        if not isinstance(raw_accounts, list):
            return []
        accounts: list[str] = []
        for value in raw_accounts:
            account = str(value or "").strip()
            if account and account not in accounts:
                accounts.append(account)
        return accounts

    def _safe_int(self, value: Any, default: int = 0) -> int:
        try:
            return max(0, int(value))
        except (TypeError, ValueError):
            return default

    def _public(self, item: dict[str, Any]) -> dict[str, Any]:
        seen_codes = item.get("seen_codes", [])
        seen_count = len(seen_codes) if isinstance(seen_codes, list) else 0
        baseline_count = self._safe_int(item.get("baseline_code_count"), 0)
        code_count = max(self._safe_int(item.get("code_count"), 0), baseline_count + seen_count, seen_count)
        bound_accounts = self._bound_accounts(item)
        return {
            "phone": item.get("phone", ""),
            "url": item.get("url", ""),
            "url_masked": mask_url(item.get("url", "")),
            "note": item.get("note") or self.default_note,
            "bound_accounts": bound_accounts,
            "bound_account_count": len(bound_accounts),
            "code_count": code_count,
            "bind_limit": self.bind_limit,
            "is_full": code_count >= self.bind_limit,
            "created_at": item.get("created_at"),
            "updated_at": item.get("updated_at"),
            "last_code": item.get("last_code", ""),
            "last_record_count": item.get("last_record_count"),
            "last_fetched_at": item.get("last_fetched_at"),
        }


def parse_sms_import_text(text: str, delimiter: str = "----") -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        parts = stripped.split(delimiter, 1)
        if len(parts) != 2:
            rows.append({"phone": "", "url": ""})
            continue
        rows.append({"phone": parts[0].strip(), "url": parts[1].strip()})
    return rows


def extract_sms_code(text: str) -> str:
    compact = re.sub(r"\s+", " ", text or "")
    patterns = [
        re.compile(r"(?:验证码|验证码是|验证代码|登录代码|校验码|code|verification code|login code|security code|passcode)[^\d]{0,80}(\d[\d\s-]{2,12}\d)", re.I),
        re.compile(r"\b(\d{6})\b"),
        re.compile(r"\b(\d{4,8})\b"),
    ]
    for pattern in patterns:
        match = pattern.search(compact)
        if not match:
            continue
        digits = re.sub(r"\D", "", match.group(1))
        if 4 <= len(digits) <= 8:
            return digits
    return ""


def parse_sms_response(raw_text: str, content_type: str | None = None) -> dict[str, Any]:
    text = raw_text.strip()
    records: list[dict[str, Any]] = []

    def add_record(message: str, timestamp: Any = None, source: str = "text") -> None:
        message = str(message or "").strip()
        if not message:
            return
        records.append(
            {
                "time": "" if timestamp is None else str(timestamp),
                "text": message,
                "code": extract_sms_code(message),
                "source": source,
            }
        )

    def walk(value: Any, source: str = "json") -> None:
        if isinstance(value, list):
            for item in value:
                walk(item, source)
            return
        if isinstance(value, dict):
            message_keys = ("recordText", "text", "content", "message", "msg", "sms", "body", "record_text")
            time_keys = ("time", "date", "created_at", "createdAt", "receiveTime", "timestamp")
            message = next((value.get(key) for key in message_keys if value.get(key)), None)
            timestamp = next((value.get(key) for key in time_keys if value.get(key)), "")
            if message:
                add_record(str(message), timestamp, source)
                return
            for key in ("data", "records", "list", "items", "result", "rows"):
                if key in value:
                    walk(value[key], source)
            return
        if isinstance(value, str):
            add_record(value, None, source)

    try:
        parsed_json = json.loads(text)
        walk(parsed_json)
    except json.JSONDecodeError:
        for line in text.splitlines():
            add_record(line, None, "text")
        if not records and text:
            add_record(text, None, "text")

    unique_codes: list[str] = []
    for record in records:
        code = record.get("code")
        if code and code not in unique_codes:
            unique_codes.append(code)
    latest_code = unique_codes[0] if unique_codes else ""
    return {
        "raw_text": raw_text,
        "content_type": content_type or "",
        "records": records,
        "latest_code": latest_code,
        "unique_codes": unique_codes,
        "record_count": len(records),
        "fetched_at": now_iso(),
    }


def fetch_sms_records(number: dict[str, Any], store: SmsNumberStore) -> dict[str, Any]:
    url = str(number.get("url", "")).strip()
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        raise ApiError(400, "取码链接必须是 http 或 https URL")

    request = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json, text/plain, */*",
            "User-Agent": "local-mail-manager/1.0",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            raw = response.read()
            content_type = response.headers.get("Content-Type", "")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise ApiError(exc.code, "取码接口返回错误", detail[:500]) from exc
    except (urllib.error.URLError, TimeoutError, socket.timeout) as exc:
        raise ApiError(502, "连接取码接口失败", str(exc)) from exc

    text = raw.decode("utf-8", errors="replace")
    result = parse_sms_response(text, content_type)
    result["code_count"] = store.update_fetch(number["phone"], result["latest_code"], result["record_count"], result["unique_codes"])
    result["bind_limit"] = store.bind_limit
    result["phone"] = number["phone"]
    return result


def redeem_refresh_token(account: dict[str, Any]) -> TokenResult:
    errors: list[str] = []
    for scope in TOKEN_SCOPES:
        payload = {
            "client_id": account["client_id"],
            "grant_type": "refresh_token",
            "refresh_token": account["refresh_token"],
        }
        if scope:
            payload["scope"] = scope

        body = urllib.parse.urlencode(payload).encode("utf-8")
        request = urllib.request.Request(
            TOKEN_URL,
            data=body,
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
                "User-Agent": "local-mail-manager/1.0",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(detail)
                error_text = parsed.get("error_description") or parsed.get("error") or detail
            except json.JSONDecodeError:
                error_text = detail
            errors.append(f"{scope or '原 scope'}: {error_text}")
            continue
        except (urllib.error.URLError, TimeoutError, socket.timeout) as exc:
            raise ApiError(502, "连接 Microsoft token 接口失败", str(exc)) from exc

        access_token = data.get("access_token")
        if not access_token:
            errors.append(f"{scope or '原 scope'}: token 响应缺少 access_token")
            continue
        return TokenResult(
            access_token=access_token,
            expires_in=data.get("expires_in"),
            refresh_token=data.get("refresh_token"),
            scope=data.get("scope") or scope,
        )

    raise ApiError(401, "刷新 access_token 失败", " | ".join(errors[-3:]))


def token_cache_key(account: dict[str, Any]) -> str:
    return "|".join(
        [
            str(account.get("email", "")).strip().lower(),
            str(account.get("client_id", "")).strip(),
            str(account.get("refresh_token", "")).strip(),
        ]
    )


def get_access_token(account: dict[str, Any], store: AccountStore) -> TokenResult:
    key = token_cache_key(account)
    current_time = time.time()

    with TOKEN_CACHE_LOCK:
        cached = TOKEN_CACHE.get(key)
        if cached and cached.get("expires_at", 0) - current_time > 300:
            return TokenResult(
                access_token=str(cached["access_token"]),
                expires_in=int(cached["expires_at"] - current_time),
                refresh_token=None,
                scope=cached.get("scope"),
            )

    token = redeem_refresh_token(account)
    store.update_token(account["email"], token.refresh_token, token.scope, token.expires_in)

    cached_account = dict(account)
    if token.refresh_token:
        cached_account["refresh_token"] = token.refresh_token
    expires_in = token.expires_in or 3600
    cache_value = {
        "access_token": token.access_token,
        "expires_at": current_time + max(60, expires_in),
        "scope": token.scope,
    }

    with TOKEN_CACHE_LOCK:
        TOKEN_CACHE[key] = cache_value
        TOKEN_CACHE[token_cache_key(cached_account)] = cache_value

    return token


def connect_imap(email_address: str, access_token: str) -> imaplib.IMAP4_SSL:
    try:
        conn = imaplib.IMAP4_SSL(IMAP_HOST, IMAP_PORT, timeout=30)
        auth_string = f"user={email_address}\x01auth=Bearer {access_token}\x01\x01"
        status, data = conn.authenticate("XOAUTH2", lambda _: auth_string)
        if status != "OK":
            raise ApiError(401, "IMAP OAuth 认证失败", repr(data))
        return conn
    except imaplib.IMAP4.error as exc:
        raise ApiError(401, "IMAP OAuth 认证失败", str(exc)) from exc
    except (ssl.SSLError, OSError, TimeoutError, socket.timeout) as exc:
        raise ApiError(502, "连接 IMAP 服务器失败", str(exc)) from exc


def fetch_inbox_messages(account: dict[str, Any], store: AccountStore, mailbox: str, limit: int) -> dict[str, Any]:
    token = get_access_token(account, store)

    conn = connect_imap(account["email"], token.access_token)
    try:
        status, data = conn.select(mailbox, readonly=True)
        if status != "OK":
            raise ApiError(404, "打开邮箱文件夹失败", repr(data))

        status, data = conn.uid("search", None, "ALL")
        if status != "OK" or not data:
            raise ApiError(502, "读取邮件列表失败", repr(data))

        all_uids = data[0].split()
        selected = list(reversed(all_uids[-limit:]))
        if not selected:
            return {"messages": [], "total": 0, "mailbox": mailbox}

        uid_set = b",".join(selected).decode("ascii", errors="ignore")
        fetch_query = "(FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID)])"
        status, fetched = conn.uid("fetch", uid_set, fetch_query)
        if status != "OK":
            raise ApiError(502, "读取邮件头失败", repr(fetched))

        by_uid: dict[str, dict[str, Any]] = {}

        def add_header_message(uid: str, meta: bytes, raw: bytes) -> None:
            try:
                by_uid[uid] = parse_email_headers(raw, uid, meta)
            except Exception as exc:
                by_uid[uid] = {
                    "uid": uid,
                    "subject": "(解析失败)",
                    "from": "",
                    "to": "",
                    "cc": "",
                    "date": "",
                    "date_iso": None,
                    "message_id": "",
                    "preview": str(exc),
                    "seen": False,
                    "body_source": "error",
                    "attachments": [],
                }

        pending_header: tuple[bytes, bytes] | None = None
        for item in fetched:
            if isinstance(item, tuple) and len(item) >= 2:
                meta = item[0] if isinstance(item[0], bytes) else bytes(str(item[0]), "utf-8")
                raw = item[1]
                if not isinstance(raw, bytes):
                    pending_header = None
                    continue

                uid_match = re.search(rb"\bUID\s+(\d+)\b", meta)
                if uid_match:
                    uid = uid_match.group(1).decode("ascii", errors="ignore")
                    add_header_message(uid, meta, raw)
                    pending_header = None
                else:
                    pending_header = (meta, raw)
                continue

            if isinstance(item, bytes) and pending_header:
                uid_match = re.search(rb"\bUID\s+(\d+)\b", item)
                if uid_match:
                    uid = uid_match.group(1).decode("ascii", errors="ignore")
                    meta, raw = pending_header
                    add_header_message(uid, meta + b" " + item, raw)
                pending_header = None

        messages = [
            by_uid[uid_bytes.decode("ascii", errors="ignore")]
            for uid_bytes in selected
            if uid_bytes.decode("ascii", errors="ignore") in by_uid
        ]

        return {"messages": messages, "total": len(all_uids), "mailbox": mailbox}
    finally:
        try:
            conn.logout()
        except Exception:
            pass


def fetch_message(account: dict[str, Any], store: AccountStore, mailbox: str, uid: str) -> dict[str, Any]:
    if not re.fullmatch(r"\d+", uid):
        raise ApiError(400, "邮件 UID 不合法")

    token = get_access_token(account, store)

    conn = connect_imap(account["email"], token.access_token)
    try:
        status, data = conn.select(mailbox, readonly=True)
        if status != "OK":
            raise ApiError(404, "打开邮箱文件夹失败", repr(data))

        status, fetched = conn.uid("fetch", uid, "(FLAGS BODY.PEEK[])")
        if status != "OK" or not fetched:
            raise ApiError(404, "读取邮件失败", repr(fetched))

        raw: bytes | None = None
        flags: bytes | None = None
        for item in fetched:
            if isinstance(item, tuple) and len(item) >= 2:
                flags = item[0]
                raw = item[1]
                break
        if not raw:
            raise ApiError(404, "邮件内容为空")

        return {"message": parse_email_message(raw, uid, flags, detail=True), "mailbox": mailbox}
    finally:
        try:
            conn.logout()
        except Exception:
            pass


def fetch_message_codes(account: dict[str, Any], store: AccountStore, mailbox: str, uids: list[str]) -> dict[str, Any]:
    token = get_access_token(account, store)
    conn = connect_imap(account["email"], token.access_token)
    try:
        status, data = conn.select(mailbox, readonly=True)
        if status != "OK":
            raise ApiError(404, "打开邮箱文件夹失败", repr(data))

        uid_set = ",".join(uids)
        status, fetched = conn.uid("fetch", uid_set, "(FLAGS BODY.PEEK[])")
        if status != "OK" or not fetched:
            raise ApiError(404, "读取邮件失败", repr(fetched))

        codes: dict[str, str] = {uid: "" for uid in uids}

        def add_code(uid: str, meta: bytes, raw: bytes) -> None:
            try:
                message = parse_email_message(raw, uid, meta, detail=True)
                codes[uid] = extract_verification_code(message)
            except Exception:
                codes[uid] = ""

        pending_message: tuple[bytes, bytes] | None = None
        for item in fetched:
            if isinstance(item, tuple) and len(item) >= 2:
                meta = item[0] if isinstance(item[0], bytes) else bytes(str(item[0]), "utf-8")
                raw = item[1]
                if not isinstance(raw, bytes):
                    pending_message = None
                    continue

                uid_match = re.search(rb"\bUID\s+(\d+)\b", meta)
                if uid_match:
                    uid = uid_match.group(1).decode("ascii", errors="ignore")
                    if uid in codes:
                        add_code(uid, meta, raw)
                    pending_message = None
                else:
                    pending_message = (meta, raw)
                continue

            if isinstance(item, bytes) and pending_message:
                uid_match = re.search(rb"\bUID\s+(\d+)\b", item)
                if uid_match:
                    uid = uid_match.group(1).decode("ascii", errors="ignore")
                    if uid in codes:
                        meta, raw = pending_message
                        add_code(uid, meta + b" " + item, raw)
                pending_message = None

        return {"codes": codes, "mailbox": mailbox}
    finally:
        try:
            conn.logout()
        except Exception:
            pass


class VaultStore:
    default_category = "其他"
    categories = ("API Key", "面板/服务器", "卡密/账号", "恢复码/密钥", "其他")

    def __init__(self, path: Path) -> None:
        self.path = path
        self.backup_path = path.with_name(f"{path.stem}.backup{path.suffix}")
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write({"items": []})

    def _read(self) -> dict[str, Any]:
        try:
            with self.path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
        except FileNotFoundError:
            data = {"items": []}
        except json.JSONDecodeError as exc:
            raise ApiError(500, "重要记录数据文件不是有效 JSON", str(exc)) from exc
        if not isinstance(data, dict) or not isinstance(data.get("items"), list):
            raise ApiError(500, "重要记录数据文件结构不正确")
        return data

    def _write(self, data: dict[str, Any]) -> None:
        if self.path.exists() and self.path.stat().st_size > 20:
            backup_tmp = self.backup_path.with_suffix(".tmp")
            shutil.copy2(self.path, backup_tmp)
            os.replace(backup_tmp, self.backup_path)
        tmp = self.path.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp, self.path)

    def list_public(self) -> list[dict[str, Any]]:
        with self._lock:
            data = self._read()
            indexed = list(enumerate(data["items"]))
            indexed.sort(
                key=lambda pair: (
                    pair[1].get("sort_order")
                    if isinstance(pair[1].get("sort_order"), int)
                    else pair[0],
                    pair[0],
                )
            )
            return [self._public(item, idx) for idx, (_, item) in enumerate(indexed)]

    def reorder(self, ordered_ids: list[str]) -> list[dict[str, Any]]:
        seen: list[str] = []
        seen_set: set[str] = set()
        for raw_id in ordered_ids:
            item_id = str(raw_id or "").strip()
            if item_id and item_id not in seen_set:
                seen.append(item_id)
                seen_set.add(item_id)
        with self._lock:
            data = self._read()
            by_id = {str(item.get("id")): item for item in data["items"] if item.get("id")}
            reordered: list[dict[str, Any]] = []
            for item_id in seen:
                if item_id in by_id:
                    reordered.append(by_id.pop(item_id))
            for item in data["items"]:
                item_id = str(item.get("id") or "")
                if item_id in by_id:
                    reordered.append(by_id.pop(item_id))
            for idx, item in enumerate(reordered):
                item["sort_order"] = idx
            data["items"] = reordered
            self._write(data)
            return [self._public(item, idx) for idx, item in enumerate(reordered)]

    def get(self, item_id: str) -> dict[str, Any]:
        target_id = (item_id or "").strip()
        with self._lock:
            for item in self._read()["items"]:
                if item.get("id") == target_id:
                    return self._public(item)
        raise ApiError(404, "记录不存在")

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        normalized = self._normalize_item(payload)
        stamp = now_iso()
        item: dict[str, Any] = {
            "id": uuid.uuid4().hex[:12],
            **normalized,
            "sort_order": 0,
            "created_at": stamp,
            "updated_at": stamp,
        }
        with self._lock:
            data = self._read()
            data["items"].insert(0, item)
            for idx, existing in enumerate(data["items"]):
                existing["sort_order"] = idx
            self._write(data)
        return self._public(item, 0)

    def update(self, item_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        target_id = (item_id or "").strip()
        normalized = self._normalize_item(payload)
        with self._lock:
            data = self._read()
            for item in data["items"]:
                if item.get("id") == target_id:
                    item.update(normalized)
                    item["updated_at"] = now_iso()
                    self._write(data)
                    return self._public(item)
        raise ApiError(404, "记录不存在")

    def toggle_pin(self, item_id: str) -> dict[str, Any]:
        target_id = (item_id or "").strip()
        with self._lock:
            data = self._read()
            for item in data["items"]:
                if item.get("id") == target_id:
                    item["pinned"] = not bool(item.get("pinned"))
                    item["updated_at"] = now_iso()
                    self._write(data)
                    return self._public(item)
        raise ApiError(404, "记录不存在")

    def delete(self, item_id: str) -> None:
        target_id = (item_id or "").strip()
        with self._lock:
            data = self._read()
            before = len(data["items"])
            data["items"] = [item for item in data["items"] if item.get("id") != target_id]
            if len(data["items"]) == before:
                raise ApiError(404, "记录不存在")
            self._write(data)

    def delete_many(self, item_ids: list[str]) -> int:
        targets = {item_id.strip() for item_id in item_ids if isinstance(item_id, str) and item_id.strip()}
        if not targets:
            return 0
        with self._lock:
            data = self._read()
            before = len(data["items"])
            data["items"] = [item for item in data["items"] if item.get("id") not in targets]
            removed = before - len(data["items"])
            if removed:
                self._write(data)
            return removed

    def export_data(self, export_format: str = "txt", item_ids: list[str] | None = None) -> tuple[str, str]:
        fmt = (export_format or "txt").strip().lower()
        if fmt not in {"txt", "json"}:
            raise ApiError(400, "导出格式仅支持 txt 或 json")
        items = self.list_public()
        if item_ids is not None:
            selected = {item_id.strip() for item_id in item_ids if isinstance(item_id, str) and item_id.strip()}
            items = [item for item in items if item.get("id") in selected]

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        if fmt == "json":
            text = json.dumps({"exported_at": now_iso(), "items": items}, ensure_ascii=False, indent=2) + "\n"
            return f"vault_backup_{timestamp}.json", text

        blocks: list[str] = []
        for index, item in enumerate(items, start=1):
            header = [
                f"==================== [{index}] {item['title']} ====================",
                f"分类: {item['category']}",
            ]
            if item.get("tags"):
                header.append(f"标签: {', '.join(item['tags'])}")
            if item.get("note"):
                header.append(f"备注: {item['note']}")
            header.append(f"更新时间: {item.get('updated_at') or item.get('created_at') or ''}")
            header.append("------------------------------------------------------------")
            blocks.append("\n".join(header) + "\n" + item["content"])
        return f"vault_items_{timestamp}.txt", "\n\n".join(blocks)

    def import_items(self, payload: dict[str, Any]) -> dict[str, Any]:
        raw_items: list[dict[str, Any]] | None = None
        if isinstance(payload.get("items"), list):
            raw_items = [row for row in payload["items"] if isinstance(row, dict)]
        else:
            text = str(payload.get("text", ""))
            stripped = text.strip()
            if not stripped:
                raise ApiError(400, "没有可导入的数据")
            if stripped.startswith("{") or stripped.startswith("["):
                try:
                    parsed = json.loads(stripped)
                except json.JSONDecodeError:
                    parsed = None
                if isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
                    raw_items = [row for row in parsed["items"] if isinstance(row, dict)]
                elif isinstance(parsed, list):
                    raw_items = [row for row in parsed if isinstance(row, dict)]
            if raw_items is None:
                raw_items = [
                    {
                        "title": str(payload.get("title") or "导入记录").strip() or "导入记录",
                        "category": str(payload.get("category") or self.default_category),
                        "note": str(payload.get("note") or ""),
                        "tags": payload.get("tags") or [],
                        "pinned": bool(payload.get("pinned", False)),
                        "masked": bool(payload.get("masked", False)),
                        "content": text,
                    }
                ]

        created = 0
        updated = 0
        skipped: list[dict[str, Any]] = []
        with self._lock:
            data = self._read()
            by_id = {str(item.get("id")): item for item in data["items"] if item.get("id")}
            for row in raw_items:
                try:
                    normalized = self._normalize_item(row)
                except ApiError as exc:
                    skipped.append({"title": str(row.get("title", "")), "reason": exc.message})
                    continue

                row_id = str(row.get("id") or "").strip()
                stamp = now_iso()
                if row_id and row_id in by_id:
                    existing = by_id[row_id]
                    existing.update(normalized)
                    existing["updated_at"] = stamp
                    updated += 1
                else:
                    new_id = row_id if (row_id and re.fullmatch(r"[A-Za-z0-9_-]{4,40}", row_id)) else uuid.uuid4().hex[:12]
                    while new_id in by_id:
                        new_id = uuid.uuid4().hex[:12]
                    item: dict[str, Any] = {
                        "id": new_id,
                        **normalized,
                        "created_at": str(row.get("created_at") or stamp),
                        "updated_at": str(row.get("updated_at") or stamp),
                    }
                    data["items"].append(item)
                    by_id[new_id] = item
                    created += 1
            self._write(data)
        return {"created": created, "updated": updated, "skipped": skipped}

    def _normalize_item(self, payload: dict[str, Any]) -> dict[str, Any]:
        title = str(payload.get("title") or "").strip()
        if not title:
            raise ApiError(400, "标题不能为空")
        if len(title) > 200:
            raise ApiError(400, "标题长度不能超过 200 个字符")

        raw_content = str(payload.get("content") or "").replace("\r\n", "\n").replace("\r", "\n")
        if not raw_content.strip():
            raise ApiError(400, "内容不能为空")
        if len(raw_content) > 200_000:
            raise ApiError(400, "单条记录内容过长")

        category = str(payload.get("category") or self.default_category).strip() or self.default_category
        if len(category) > 40:
            category = category[:40]

        note = str(payload.get("note") or "").strip()
        if len(note) > 500:
            note = note[:500]

        tags_raw = payload.get("tags", [])
        if isinstance(tags_raw, str):
            parts = re.split(r"[,，\n]+", tags_raw)
        elif isinstance(tags_raw, list):
            parts = [str(item) for item in tags_raw]
        else:
            parts = []

        tags: list[str] = []
        for tag in parts:
            cleaned = tag.strip()
            if cleaned and cleaned not in tags:
                tags.append(cleaned[:30])
            if len(tags) >= 12:
                break

        return {
            "title": title,
            "category": category,
            "content": raw_content,
            "note": note,
            "tags": tags,
            "pinned": bool(payload.get("pinned", False)),
            "masked": bool(payload.get("masked", False)),
        }

    def _public(self, item: dict[str, Any], fallback_order: int = 0) -> dict[str, Any]:
        content = str(item.get("content") or "")
        tags = item.get("tags") if isinstance(item.get("tags"), list) else []
        order = item.get("sort_order") if isinstance(item.get("sort_order"), int) else fallback_order
        return {
            "id": str(item.get("id") or ""),
            "title": str(item.get("title") or ""),
            "category": str(item.get("category") or self.default_category),
            "content": content,
            "note": str(item.get("note") or ""),
            "tags": [str(tag) for tag in tags if str(tag).strip()],
            "pinned": bool(item.get("pinned", False)),
            "masked": bool(item.get("masked", False)),
            "sort_order": order,
            "line_count": len(content.splitlines()) if content else 0,
            "created_at": item.get("created_at"),
            "updated_at": item.get("updated_at"),
        }


class LocalMailHandler(BaseHTTPRequestHandler):
    server_version = "LocalMailManager/1.0"

    @property
    def store(self) -> AccountStore:
        return self.server.store  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args: Any) -> None:
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def do_GET(self) -> None:
        self._handle_request("GET")

    def do_POST(self) -> None:
        self._handle_request("POST")

    def do_PUT(self) -> None:
        self._handle_request("PUT")

    def do_DELETE(self) -> None:
        self._handle_request("DELETE")

    def _handle_request(self, method: str) -> None:
        try:
            parsed = urllib.parse.urlparse(self.path)
            if parsed.path.startswith("/api/"):
                self._handle_api(method, parsed)
            elif method == "GET":
                self._serve_static(parsed.path)
            else:
                raise ApiError(405, "Method Not Allowed")
        except ApiError as exc:
            self._send_json({"error": exc.message, "detail": exc.detail}, status=exc.status)
        except Exception as exc:
            self._send_json({"error": "服务器内部错误", "detail": str(exc)}, status=500)

    def _handle_api(self, method: str, parsed: urllib.parse.ParseResult) -> None:
        path = parsed.path.rstrip("/")
        query = urllib.parse.parse_qs(parsed.query)

        if method == "GET" and path == "/api/health":
            self._send_json({"ok": True, "version": APP_VERSION, "time": now_iso()})
            return

        if method == "GET" and path == "/api/vault":
            self._send_json({"items": self.server.vault_store.list_public()})  # type: ignore[attr-defined]
            return

        if method == "POST" and path == "/api/vault":
            payload = self._read_json()
            item = self.server.vault_store.create(payload)  # type: ignore[attr-defined]
            self._send_json({"item": item}, status=201)
            return

        if method in {"GET", "POST"} and path == "/api/vault/export":
            if method == "POST":
                payload = self._read_json()
                export_format = str(payload.get("format", "txt"))
                ids = payload.get("ids")
                if ids is not None and not isinstance(ids, list):
                    raise ApiError(400, "ids 必须是数组")
                if isinstance(ids, list) and not all(isinstance(item, str) for item in ids):
                    raise ApiError(400, "ids 必须是字符串数组")
            else:
                export_format = query.get("format", ["txt"])[0]
                ids = query.get("id")
            filename, text = self.server.vault_store.export_data(export_format, ids)  # type: ignore[attr-defined]
            self._send_json({"filename": filename, "text": text})
            return

        if method == "POST" and path == "/api/vault/import":
            payload = self._read_json()
            result = self.server.vault_store.import_items(payload)  # type: ignore[attr-defined]
            self._send_json(result)
            return

        if method == "POST" and path == "/api/vault/bulk-delete":
            payload = self._read_json()
            ids = payload.get("ids", [])
            if not isinstance(ids, list):
                raise ApiError(400, "ids 必须是数组")
            removed = self.server.vault_store.delete_many([str(item) for item in ids])  # type: ignore[attr-defined]
            self._send_json({"removed": removed})
            return

        if method == "POST" and path == "/api/vault/reorder":
            payload = self._read_json()
            ids = payload.get("ids", [])
            if not isinstance(ids, list):
                raise ApiError(400, "ids 必须是数组")
            items = self.server.vault_store.reorder([str(item) for item in ids])  # type: ignore[attr-defined]
            self._send_json({"items": items})
            return

        vault_match = re.fullmatch(r"/api/vault/([^/]+)(?:/(.*))?", path)
        if vault_match:
            item_id = urllib.parse.unquote(vault_match.group(1))
            action = vault_match.group(2) or ""

            if method == "GET" and action == "":
                self._send_json({"item": self.server.vault_store.get(item_id)})  # type: ignore[attr-defined]
                return

            if method in {"PUT", "POST"} and action == "":
                payload = self._read_json()
                item = self.server.vault_store.update(item_id, payload)  # type: ignore[attr-defined]
                self._send_json({"item": item})
                return

            if method == "POST" and action == "pin":
                item = self.server.vault_store.toggle_pin(item_id)  # type: ignore[attr-defined]
                self._send_json({"item": item})
                return

            if method == "DELETE" and action == "":
                self.server.vault_store.delete(item_id)  # type: ignore[attr-defined]
                self._send_json({"ok": True})
                return

            raise ApiError(404, "API 不存在")

        if method == "GET" and path == "/api/sms-numbers":
            self._send_json({"numbers": self.server.sms_store.list_public()})  # type: ignore[attr-defined]
            return

        if method in {"GET", "POST"} and path == "/api/sms-numbers/export":
            if method == "POST":
                payload = self._read_json()
                delimiter = normalize_delimiter(payload.get("delimiter", "----"))
                phones = payload.get("phones")
                if phones is not None and not isinstance(phones, list):
                    raise ApiError(400, "phones 必须是数组")
                if isinstance(phones, list) and not all(isinstance(item, str) for item in phones):
                    raise ApiError(400, "phones 必须是字符串数组")
            else:
                delimiter = normalize_delimiter(query.get("delimiter", ["----"])[0])
                phones = query.get("phone")
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            self._send_json(
                {
                    "filename": f"sms_numbers_{timestamp}.txt",
                    "text": self.server.sms_store.export_text(delimiter, phones),  # type: ignore[attr-defined]
                }
            )
            return

        if method == "POST" and path == "/api/sms-numbers/import":
            payload = self._read_json()
            delimiter = normalize_delimiter(payload.get("delimiter", "----"))
            rows = parse_sms_import_text(str(payload.get("text", "")), delimiter)
            if not rows:
                raise ApiError(400, "没有可导入的数据")
            result = self.server.sms_store.upsert_many(rows)  # type: ignore[attr-defined]
            self._send_json(result)
            return

        if method == "POST" and path == "/api/sms-numbers/bulk-delete":
            payload = self._read_json()
            phones = payload.get("phones", [])
            if not isinstance(phones, list):
                raise ApiError(400, "phones 必须是数组")
            removed = self.server.sms_store.delete_many([str(item) for item in phones])  # type: ignore[attr-defined]
            self._send_json({"removed": removed})
            return

        if method == "POST" and path == "/api/sms-numbers/delete-all":
            removed = self.server.sms_store.clear()  # type: ignore[attr-defined]
            self._send_json({"removed": removed})
            return

        sms_match = re.fullmatch(r"/api/sms-numbers/([^/]+)(?:/(.*))?", path)
        if sms_match:
            phone = urllib.parse.unquote(sms_match.group(1))
            action = sms_match.group(2) or ""
            number = self.server.sms_store.get(phone)  # type: ignore[attr-defined]

            if method == "DELETE" and action == "":
                self.server.sms_store.delete(phone)  # type: ignore[attr-defined]
                self._send_json({"ok": True})
                return

            if method == "GET" and action == "messages":
                self._send_json(fetch_sms_records(number, self.server.sms_store))  # type: ignore[attr-defined]
                return

            if method == "POST" and action == "bound-accounts":
                payload = self._read_json()
                account_name = payload.get("account", "")
                item = self.server.sms_store.add_bound_account(phone, str(account_name))  # type: ignore[attr-defined]
                self._send_json({"number": item})
                return

            if method == "POST" and action == "bound-accounts/delete":
                payload = self._read_json()
                account_name = payload.get("account", "")
                item = self.server.sms_store.delete_bound_account(phone, str(account_name))  # type: ignore[attr-defined]
                self._send_json({"number": item})
                return

            raise ApiError(404, "API 不存在")

        if method == "GET" and path == "/api/accounts":
            self._send_json({"accounts": self.store.list_public()})
            return

        if method in {"GET", "POST"} and path == "/api/accounts/export":
            if method == "POST":
                payload = self._read_json()
                delimiter = normalize_delimiter(payload.get("delimiter", "----"))
                emails = payload.get("emails")
                if emails is not None and not isinstance(emails, list):
                    raise ApiError(400, "emails 必须是数组")
                if isinstance(emails, list) and not all(isinstance(item, str) for item in emails):
                    raise ApiError(400, "emails 必须是字符串数组")
            else:
                delimiter = normalize_delimiter(query.get("delimiter", ["----"])[0])
                emails = query.get("email")
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            self._send_json(
                {
                    "filename": f"accounts_{timestamp}.txt",
                    "text": self.store.export_text(delimiter, emails),
                }
            )
            return

        if method == "POST" and path == "/api/accounts/import":
            payload = self._read_json()
            delimiter = normalize_delimiter(payload.get("delimiter", "----"))
            rows = parse_import_text(str(payload.get("text", "")), delimiter)
            if not rows:
                raise ApiError(400, "没有可导入的数据")
            result = self.store.upsert_many(rows)
            self._send_json(result)
            return

        if method == "POST" and path == "/api/accounts/bulk-delete":
            payload = self._read_json()
            emails = payload.get("emails", [])
            if not isinstance(emails, list):
                raise ApiError(400, "emails 必须是数组")
            removed = self.store.delete_many([str(item) for item in emails])
            self._send_json({"removed": removed})
            return

        if method == "POST" and path == "/api/accounts/delete-all":
            removed = self.store.clear()
            self._send_json({"removed": removed})
            return

        if method == "POST" and path == "/api/accounts":
            payload = self._read_json()
            result = self.store.upsert_many(
                [
                    {
                        "email": str(payload.get("email", "")),
                        "password": str(payload.get("password", "")),
                        "client_id": str(payload.get("client_id", "")),
                        "refresh_token": str(payload.get("refresh_token", "")),
                    }
                ]
            )
            self._send_json(result)
            return

        account_match = re.fullmatch(r"/api/accounts/([^/]+)(?:/(.*))?", path)
        if not account_match:
            raise ApiError(404, "API 不存在")

        email_address = urllib.parse.unquote(account_match.group(1))
        action = account_match.group(2) or ""
        account = self.store.get(email_address)

        if method == "DELETE" and action == "":
            self.store.delete(email_address)
            self._send_json({"ok": True})
            return

        if method == "POST" and action == "refresh":
            token = redeem_refresh_token(account)
            self.store.update_token(account["email"], token.refresh_token, token.scope, token.expires_in)
            self._send_json(
                {
                    "ok": True,
                    "email": account["email"],
                    "expires_in": token.expires_in,
                    "scope": token.scope,
                    "received_new_refresh_token": bool(token.refresh_token),
                }
            )
            return

        if method == "GET" and action == "inbox":
            mailbox = sanitize_mailbox(query.get("mailbox", ["INBOX"])[0])
            limit = self._parse_limit(query.get("limit", [str(DEFAULT_LIMIT)])[0])
            self._send_json(fetch_inbox_messages(account, self.store, mailbox, limit))
            return

        if method == "GET" and action == "codes":
            mailbox = sanitize_mailbox(query.get("mailbox", ["INBOX"])[0])
            uids = parse_uid_list(query.get("uids", [""])[0])
            self._send_json(fetch_message_codes(account, self.store, mailbox, uids))
            return

        message_match = re.fullmatch(r"message/(\d+)", action)
        if method == "GET" and message_match:
            mailbox = sanitize_mailbox(query.get("mailbox", ["INBOX"])[0])
            self._send_json(fetch_message(account, self.store, mailbox, message_match.group(1)))
            return

        raise ApiError(404, "API 不存在")

    def _parse_limit(self, value: str) -> int:
        try:
            limit = int(value)
        except ValueError as exc:
            raise ApiError(400, "limit 必须是数字") from exc
        return min(MAX_LIMIT, max(1, limit))

    def _read_json(self) -> dict[str, Any]:
        content_length = int(self.headers.get("Content-Length", "0") or "0")
        if content_length > 5_000_000:
            raise ApiError(413, "请求体太大")
        raw = self.rfile.read(content_length) if content_length else b"{}"
        try:
            data = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise ApiError(400, "请求体不是有效 JSON", str(exc)) from exc
        if not isinstance(data, dict):
            raise ApiError(400, "请求体必须是 JSON 对象")
        return data

    def _send_json(self, payload: dict[str, Any], status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_common_headers("application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_common_headers(self, content_type: str) -> None:
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data: https: http:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'")

    def _serve_static(self, request_path: str) -> None:
        route = urllib.parse.unquote(request_path)
        if route in ("", "/"):
            route = "/index.html"

        target = (WEB_DIR / route.lstrip("/")).resolve()
        web_root = WEB_DIR.resolve()
        if target != web_root and web_root not in target.parents:
            raise ApiError(403, "Forbidden")
        if not target.is_file():
            raise ApiError(404, "页面不存在")

        content_type = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in {"application/javascript", "application/json"}:
            content_type = f"{content_type}; charset=utf-8"
        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self._send_common_headers(content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class LocalMailServer(ThreadingHTTPServer):
    def __init__(
        self,
        server_address: tuple[str, int],
        handler_class: type[BaseHTTPRequestHandler],
        data_dir: Path | None = None,
    ) -> None:
        super().__init__(server_address, handler_class)
        resolved_dir = Path(data_dir) if data_dir is not None else DATA_DIR
        self.data_dir = resolved_dir
        self.store = AccountStore(resolved_dir / "accounts.json")
        self.sms_store = SmsNumberStore(resolved_dir / "sms_numbers.json")
        self.vault_store = VaultStore(resolved_dir / "vault_items.json")


def main() -> None:
    parser = argparse.ArgumentParser(description="Local email account manager, Codex SMS viewer, and secret vault.")
    parser.add_argument("--host", default=os.environ.get("APP_HOST", "127.0.0.1"))
    parser.add_argument("--port", default=int(os.environ.get("APP_PORT", "8765")), type=int)
    parser.add_argument("--data-dir", default=os.environ.get("REFRESH_DATA_DIR", str(DATA_DIR)))
    parser.add_argument("--version", action="version", version=f"%(prog)s {APP_VERSION}")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    server = LocalMailServer((args.host, args.port), LocalMailHandler, data_dir=data_dir)
    url = f"http://{args.host}:{server.server_port}"
    print(f"Local Mail Manager v{APP_VERSION} running at {url}", flush=True)
    print(f"Account data: {server.store.path}", flush=True)
    print(f"SMS data: {server.sms_store.path}", flush=True)
    print(f"Vault data: {server.vault_store.path}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping...", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
