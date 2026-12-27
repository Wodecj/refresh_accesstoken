from __future__ import annotations

import json
from pathlib import Path

import pytest

import server


def test_account_store_lifecycle(tmp_path: Path) -> None:
    store = server.AccountStore(tmp_path / "accounts.json")
    assert store.list_public() == []

    res = store.upsert_many(
        [
            {
                "email": "alice@outlook.com",
                "password": "secret-password",
                "client_id": "cid-1234567890",
                "refresh_token": "rt-abcdefghijklmnop",
            },
            {
                "email": "invalid-email",
                "password": "x",
                "client_id": "cid",
                "refresh_token": "rt",
            },
        ]
    )
    assert res["created"] == 1
    assert res["updated"] == 0
    assert len(res["skipped"]) == 1

    # Upsert updates existing case-insensitively
    res2 = store.upsert_many(
        [
            {
                "email": "ALICE@outlook.com",
                "password": "new-password",
                "client_id": "cid-1234567890",
                "refresh_token": "rt-updated-token-1234",
            }
        ]
    )
    assert res2["created"] == 0
    assert res2["updated"] == 1

    store.update_token("alice@outlook.com", "rt-rotated-9999", "IMAP.AccessAsUser.All", 3600)
    public = store.list_public()
    assert len(public) == 1
    assert public[0]["refresh_token"] == "rt-rotated-9999"
    assert public[0]["last_token_expires_in"] == 3600

    exported = store.export_text("----")
    assert exported.lower() == "alice@outlook.com----new-password----cid-1234567890----rt-rotated-9999"

    assert store.delete_many(["alice@outlook.com"]) == 1
    assert store.list_public() == []


def test_sms_store_lifecycle_and_bindings(tmp_path: Path) -> None:
    store = server.SmsNumberStore(tmp_path / "sms_numbers.json")
    res = store.upsert_many(
        [
            {"phone": "15550001234", "url": "https://sms.example.com/code?id=123。"},
            {"phone": "bad", "url": "not-a-url"},
        ]
    )
    assert res["created"] == 1
    assert len(res["skipped"]) == 1

    item = store.get("+15550001234")
    assert item["url"] == "https://sms.example.com/code?id=123"

    count = store.update_fetch("+15550001234", "654321", 2, ["111222", "654321", "654321"])
    assert count == 2

    # Bind up to 3 accounts, reject 4th
    for idx in range(1, 4):
        updated = store.add_bound_account("+15550001234", f"user{idx}@example.com")
        assert updated["bound_account_count"] == idx

    # Duplicate binding is idempotent
    dup = store.add_bound_account("+15550001234", "user1@example.com")
    assert dup["bound_account_count"] == 3

    with pytest.raises(server.ApiError) as exc_info:
        store.add_bound_account("+15550001234", "user4@example.com")
    assert exc_info.value.status == 400

    after_del = store.delete_bound_account("+15550001234", "user2@example.com")
    assert after_del["bound_account_count"] == 2
    assert store.clear() == 1
    assert store.list_public() == []


def test_vault_store_crud_reorder_backup_and_import_export(tmp_path: Path) -> None:
    vault_path = tmp_path / "vault_items.json"
    store = server.VaultStore(vault_path)
    assert store.list_public() == []

    first = store.create(
        {
            "title": "Panel Credentials",
            "category": "面板/服务器",
            "content": "Username: admin\nPassword: secret",
            "tags": "panel, prod, panel",
            "note": "Primary node",
            "pinned": False,
            "masked": False,
        }
    )
    second = store.create(
        {
            "title": "OpenAI API Key",
            "category": "API Key",
            "content": "sk-test-1234567890",
            "tags": ["openai", "once"],
            "masked": True,
        }
    )

    # Backup file created once previous non-empty file existed
    assert store.backup_path.exists()

    # Newly created item goes to index 0 (sort_order=0)
    listed = store.list_public()
    assert [item["id"] for item in listed] == [second["id"], first["id"]]
    assert first["tags"] == ["panel", "prod"]

    # Reorder persists exact custom order
    reordered = store.reorder([first["id"], second["id"]])
    assert [item["id"] for item in reordered] == [first["id"], second["id"]]
    assert [item["sort_order"] for item in reordered] == [0, 1]
    assert [item["id"] for item in store.list_public()] == [first["id"], second["id"]]

    # Update & pin toggle
    updated = store.update(
        first["id"],
        {
            "title": "Panel Credentials v2",
            "category": "面板/服务器",
            "content": "Username: root\nPassword: newsecret",
            "pinned": True,
        },
    )
    assert updated["title"] == "Panel Credentials v2"
    toggled = store.toggle_pin(first["id"])
    assert toggled["pinned"] is False

    # Export TXT and JSON
    txt_name, txt_body = store.export_data("txt")
    assert txt_name.endswith(".txt")
    assert "Panel Credentials v2" in txt_body
    assert "sk-test-1234567890" in txt_body

    json_name, json_body = store.export_data("json", [second["id"]])
    assert json_name.endswith(".json")
    parsed = json.loads(json_body)
    assert len(parsed["items"]) == 1
    assert parsed["items"][0]["id"] == second["id"]

    # Import JSON backup into a fresh store + plain text import
    fresh = server.VaultStore(tmp_path / "vault_fresh.json")
    imp_json = fresh.import_items({"text": json_body})
    assert imp_json["created"] == 1
    imp_txt = fresh.import_items({"title": "Note", "text": "raw secret line"})
    assert imp_txt["created"] == 1
    assert len(fresh.list_public()) == 2

    # Delete & bulk delete
    store.delete(first["id"])
    assert store.delete_many([second["id"]]) == 1
    assert store.list_public() == []


def test_vault_store_validation(tmp_path: Path) -> None:
    store = server.VaultStore(tmp_path / "vault.json")
    with pytest.raises(server.ApiError):
        store.create({"title": "   ", "content": "abc"})
    with pytest.raises(server.ApiError):
        store.create({"title": "Empty", "content": "   "})
    with pytest.raises(server.ApiError):
        store.get("missing-id")
