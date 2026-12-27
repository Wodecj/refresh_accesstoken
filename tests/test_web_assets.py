from __future__ import annotations

import re
import shutil
import subprocess
import tomllib
from pathlib import Path

import pytest

import server

ROOT = Path(__file__).resolve().parent.parent


def test_version_matches_pyproject() -> None:
    pyproject = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))
    assert pyproject["project"]["version"] == server.APP_VERSION


def test_all_js_dom_ids_exist_in_html() -> None:
    html = (ROOT / "web" / "index.html").read_text(encoding="utf-8")
    js = (ROOT / "web" / "app.js").read_text(encoding="utf-8")

    html_ids = set(re.findall(r'\bid="([^"]+)"', html))
    js_ids = set(re.findall(r'document\.querySelector\("#([^"]+)"\)', js))

    missing = sorted(js_ids - html_ids)
    assert not missing, f"DOM IDs queried in web/app.js but missing in web/index.html: {missing}"


def test_vault_edit_modal_stacks_above_detail_modal() -> None:
    css = (ROOT / "web" / "styles.css").read_text(encoding="utf-8")
    modal_match = re.search(r"\.modal\s*\{[^}]*z-index:\s*(\d+)", css)
    edit_match = re.search(r"#vaultEditModal\s*\{[^}]*z-index:\s*(\d+)", css)
    assert modal_match and edit_match
    assert int(edit_match.group(1)) > int(modal_match.group(1))


def test_frontend_js_syntax() -> None:
    node = shutil.which("node")
    if not node:
        pytest.skip("node not installed")
    result = subprocess.run([node, "--check", str(ROOT / "web" / "app.js")], capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
