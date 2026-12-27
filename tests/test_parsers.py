from __future__ import annotations

import pytest

import server


def test_normalize_delimiter_and_import_parsers() -> None:
    assert server.normalize_delimiter("----") == "----"
    with pytest.raises(server.ApiError):
        server.normalize_delimiter("")
    with pytest.raises(server.ApiError):
        server.normalize_delimiter("a\nb")

    account_rows = server.parse_import_text(
        "# comment line\n\nuser@outlook.com----pass----cid----rtoken\nbad_line\n",
        "----",
    )
    assert len(account_rows) == 2
    assert account_rows[0] == {
        "email": "user@outlook.com",
        "password": "pass",
        "client_id": "cid",
        "refresh_token": "rtoken",
    }
    assert account_rows[1]["email"] == ""

    sms_rows = server.parse_sms_import_text(
        "# ignore\n+15551234567----https://sms.example.com/1\nmalformed\n",
        "----",
    )
    assert len(sms_rows) == 2
    assert sms_rows[0]["phone"] == "+15551234567"
    assert sms_rows[1]["phone"] == ""


def test_verification_code_extraction() -> None:
    assert (
        server.extract_verification_code(
            {"subject": "Your verification code", "body": "Use code: 482910 to sign in."}
        )
        == "482910"
    )
    assert (
        server.extract_verification_code(
            {"subject": "登录验证", "body": "您的验证码是 903124，5分钟内有效。"}
        )
        == "903124"
    )
    assert server.extract_verification_code({"subject": "Hello", "body": "No digits here."}) == ""

    assert server.extract_sms_code("OpenAI verification code: 774219") == "774219"
    assert server.extract_sms_code("no丨暂时没有收到消息") == ""


def test_parse_sms_response_formats() -> None:
    json_payload = '{"data": [{"sender": "OpenAI", "text": "Your code is 314159", "time": "2026-12-27 10:00"}]}'
    parsed = server.parse_sms_response(json_payload)
    assert parsed["latest_code"] == "314159"
    assert len(parsed["records"]) == 1

    plain_payload = "验证码为 885522，请勿泄露"
    parsed_plain = server.parse_sms_response(plain_payload)
    assert parsed_plain["latest_code"] == "885522"
    assert len(parsed_plain["records"]) == 1


def test_misc_helpers() -> None:
    assert server.mask_secret("1234567890abcdef") == "1234...cdef"
    assert server.mask_secret("short") == "*****"
    assert server.mask_url("https://example.com/api/sms/secret-token-value-123456").startswith("https://example.com/")
    assert server.sanitize_mailbox("INBOX") == "INBOX"
    with pytest.raises(server.ApiError):
        server.sanitize_mailbox('bad"\r\n')
    assert server.parse_uid_list("10, 20, 10, 30") == ["10", "20", "30"]
    with pytest.raises(server.ApiError):
        server.parse_uid_list("10, abc")
    assert "Hello" in server.strip_html("<div><p>Hello</p><script>alert(1)</script></div>")
    assert "alert" not in server.strip_html("<div><p>Hello</p><script>alert(1)</script></div>")
