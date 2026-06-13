.PHONY: lint typecheck test format e2e install build placeholders dev venv

VENV := .venv
PYTHON := $(VENV)/bin/python
PIP := $(VENV)/bin/pip

venv:
	python3 -m venv $(VENV)
	$(PIP) install -e "backend/.[dev]"

install: venv
	cd frontend && npm install
	cd tests/e2e && npm install
	cd tests/e2e && PLAYWRIGHT_BROWSERS_PATH=../../.playwright-browsers npx playwright install chromium

placeholders:
	$(PYTHON) scripts/generate_placeholders.py

build: placeholders
	cd frontend && npm run build

lint:
	cd backend && ../$(VENV)/bin/ruff check .
	cd backend && ../$(VENV)/bin/ruff format --check .
	cd frontend && npm run lint

typecheck:
	cd backend && ../$(VENV)/bin/mypy soundbar
	cd frontend && npm run typecheck

test:
	cd backend && ../$(VENV)/bin/pytest ../tests/backend -q
	cd frontend && npm run test

format:
	cd backend && ../$(VENV)/bin/ruff format .
	cd frontend && npm run format

e2e: build
	cd tests/e2e && PLAYWRIGHT_BROWSERS_PATH=../../.playwright-browsers npx playwright test

dev: build
	cd backend && ../$(PYTHON) -m soundbar.cli
