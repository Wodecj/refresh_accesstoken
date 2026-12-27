PYTHON ?= python3
PORT ?= 8765

.PHONY: test check run build up down logs smoke clean

test:
	$(PYTHON) -m pytest -v

check:
	$(PYTHON) -m py_compile server.py
	node --check web/app.js
	$(PYTHON) -m pytest -v

run:
	$(PYTHON) server.py --host 127.0.0.1 --port $(PORT)

build:
	docker compose build

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f refresh-accesstoken

smoke:
	$(PYTHON) -c "import json, urllib.request; d = json.loads(urllib.request.urlopen('http://127.0.0.1:8766/api/health', timeout=5).read().decode()); assert d['ok']; print('OK', d)"

clean:
	rm -rf .pytest_cache .ruff_cache __pycache__ tests/__pycache__ dist build *.egg-info
