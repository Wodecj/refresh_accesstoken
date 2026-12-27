from __future__ import annotations

import json
import threading
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import pytest

import server


@pytest.fixture()
def live_server(tmp_path: Path):
    httpd = server.LocalMailServer(("127.0.0.1", 0), server.LocalMailHandler, data_dir=tmp_path)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{httpd.server_port}"
    try:
        yield base_url, tmp_path
    finally:
        httpd.shutdown()
        httpd.server_close()
        thread.join(timeout=3)


def http_json(base_url: str, path: str, method: str = "GET", body: Any = None) -> tuple[int, dict[str, Any]]:
    raw = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"} if raw is not None else {}
    req = urllib.request.Request(base_url + path, data=raw, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read().decode("utf-8"))


def test_health_and_static_assets(live_server) -> None:
    base_url, _ = live_server
    status, payload = http_json(base_url, "/api/health")
    assert status == 200
    assert payload["ok"] is True
    assert payload["version"] == server.APP_VERSION

    with urllib.request.urlopen(base_url + "/", timeout=5) as resp:
        html = resp.read().decode("utf-8")
        assert resp.status == 200
        assert resp.headers.get("X-Content-Type-Options") == "nosniff"
        assert "Content-Security-Policy" in resp.headers
        assert 'id="vaultView"' in html

    status_404, _ = http_json(base_url, "/api/nonexistent")
    assert status_404 == 404

    req = urllib.request.Request(base_url + "/../server.py", method="GET")
    with pytest.raises(urllib.error.HTTPError) as exc_info:
        urllib.request.urlopen(req, timeout=5)
    assert exc_info.value.code in {403, 404}


def test_accounts_api_crud(live_server) -> None:
    base_url, _ = live_server
    status, imp = http_json(
        base_url,
        "/api/accounts/import",
        "POST",
        {"delimiter": "----", "text": "demo@outlook.com----pw123----cid001----rt001"},
    )
    assert status == 200 and imp["created"] == 1

    status, listed = http_json(base_url, "/api/accounts")
    assert status == 200 and len(listed["accounts"]) == 1

    status, exp = http_json(base_url, "/api/accounts/export", "POST", {"delimiter": "----"})
    assert status == 200 and "demo@outlook.com" in exp["text"]

    status, deleted = http_json(base_url, "/api/accounts/demo%40outlook.com", "DELETE")
    assert status == 200 and deleted["ok"] is True


def test_sms_api_crud_and_bindings(live_server) -> None:
    base_url, _ = live_server
    status, imp = http_json(
        base_url,
        "/api/sms-numbers/import",
        "POST",
        {"delimiter": "----", "text": "+15559990001----https://sms.example.com/get?token=abc"},
    )
    assert status == 200 and imp["created"] == 1

    status, bound = http_json(
        base_url,
        "/api/sms-numbers/%2B15559990001/bound-accounts",
        "POST",
        {"account": "bound@example.com"},
    )
    assert status == 200 and bound["number"]["bound_account_count"] == 1

    status, unbound = http_json(
        base_url,
        "/api/sms-numbers/%2B15559990001/bound-accounts/delete",
        "POST",
        {"account": "bound@example.com"},
    )
    assert status == 200 and unbound["number"]["bound_account_count"] == 0

    status, bulk = http_json(
        base_url,
        "/api/sms-numbers/bulk-delete",
        "POST",
        {"phones": ["+15559990001"]},
    )
    assert status == 200 and bulk["removed"] == 1


def test_vault_api_end_to_end(live_server) -> None:
    base_url, _ = live_server
    status, c1 = http_json(
        base_url,
        "/api/vault",
        "POST",
        {"title": "Item 1", "category": "API Key", "content": "sk-1111", "masked": True},
    )
    assert status == 201
    status, c2 = http_json(
        base_url,
        "/api/vault",
        "POST",
        {"title": "Item 2", "category": "面板/服务器", "content": "Username: u\nPassword: p"},
    )
    assert status == 201

    id1 = c1["item"]["id"]
    id2 = c2["item"]["id"]

    status, reordered = http_json(base_url, "/api/vault/reorder", "POST", {"ids": [id1, id2]})
    assert status == 200 and [i["id"] for i in reordered["items"]] == [id1, id2]

    status, updated = http_json(
        base_url,
        f"/api/vault/{id1}",
        "PUT",
        {"title": "Item 1 Renamed", "category": "API Key", "content": "sk-2222", "masked": True},
    )
    assert status == 200 and updated["item"]["title"] == "Item 1 Renamed"

    status, pinned = http_json(base_url, f"/api/vault/{id1}/pin", "POST", {})
    assert status == 200 and pinned["item"]["pinned"] is True

    status, exp_json = http_json(base_url, "/api/vault/export", "POST", {"format": "json"})
    assert status == 200 and len(json.loads(exp_json["text"])["items"]) == 2

    status, deleted = http_json(base_url, f"/api/vault/{id1}", "DELETE")
    assert status == 200 and deleted["ok"] is True

    status, bulk = http_json(base_url, "/api/vault/bulk-delete", "POST", {"ids": [id2]})
    assert status == 200 and bulk["removed"] == 1
