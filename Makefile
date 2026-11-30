.PHONY: certs up down up-backend down-backend up-dev down-dev dev dev-stop dev-logs seed build test test-backend test-integration test-frontend lint fmt clean

# Use the compose CLI plugin when available, fall back to standalone docker-compose
DOCKER_COMPOSE := $(shell docker compose version >/dev/null 2>&1 && echo "docker compose" || echo "docker-compose")

certs:
	@command -v mkcert >/dev/null 2>&1 || { echo "mkcert not found — install it first: https://github.com/FiloSottile/mkcert#installation"; exit 1; }
	mkcert -install
	mkdir -p certs
	mkcert -cert-file certs/localhost.pem -key-file certs/localhost-key.pem localhost 127.0.0.1 ::1

up:
	$(DOCKER_COMPOSE) up --build

down:
	$(DOCKER_COMPOSE) down

up-backend:
	$(DOCKER_COMPOSE) -f docker-compose.backend.yml up --build

down-backend:
	$(DOCKER_COMPOSE) -f docker-compose.backend.yml down

up-dev:
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml up -d

down-dev:
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml down

dev:
	@set -e; \
	for f in .env backend/.env frontend/.env; do \
		if [ ! -f "$$f" ]; then echo "Creating $$f from $$f.example"; cp "$$f.example" "$$f"; fi; \
	done; \
	if [ ! -d frontend/node_modules ]; then \
		echo "Installing frontend dependencies..."; \
		$(MAKE) -C frontend install; \
	fi; \
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml up -d; \
	echo "Waiting for Postgres to become healthy..."; \
	until [ "$$(docker inspect -f '{{.State.Health.Status}}' $$($(DOCKER_COMPOSE) -f docker-compose.dev.yml ps -q postgres) 2>/dev/null)" = "healthy" ]; do sleep 1; done; \
	echo "Postgres is up on localhost:$${POSTGRES_PORT:-5432}."; \
	test -f certs/localhost.pem || echo "No local TLS certs found — run 'make certs' first (see README's HTTPS section)."; \
	mkdir -p .dev-logs; \
	$(MAKE) -C backend dev > .dev-logs/backend.log 2>&1 & backend_pid=$$!; \
	$(MAKE) -C frontend dev > .dev-logs/frontend.log 2>&1 & frontend_pid=$$!; \
	cleanup() { \
		echo; echo "Stopping dev stack..."; \
		kill $$backend_pid $$frontend_pid 2>/dev/null || true; \
		pkill -f 'air.*\.air\.toml' 2>/dev/null || true; \
		pkill -f 'backend/tmp/[s]erver' 2>/dev/null || true; \
		pkill -f '[v]ite' 2>/dev/null || true; \
		$(DOCKER_COMPOSE) -f docker-compose.dev.yml down; \
		exit 0; \
	}; \
	trap cleanup INT TERM; \
	scheme=https; test -f certs/localhost.pem || scheme=http; \
	echo; \
	echo "Dev stack running:"; \
	echo "  Frontend: $$scheme://localhost:5173"; \
	echo "  Backend:  $$scheme://localhost:$${BACKEND_PORT:-8080}"; \
	echo "  Logs:     .dev-logs/backend.log  .dev-logs/frontend.log"; \
	echo "Press Ctrl+C to stop everything."; \
	wait $$backend_pid $$frontend_pid

dev-stop:
	$(DOCKER_COMPOSE) -f docker-compose.dev.yml down
	pkill -f 'air.*\.air\.toml' 2>/dev/null || true
	pkill -f 'backend/tmp/[s]erver' 2>/dev/null || true
	pkill -f '[v]ite' 2>/dev/null || true

dev-logs:
	tail -f .dev-logs/backend.log .dev-logs/frontend.log

seed:
	$(DOCKER_COMPOSE) exec backend /server -seed

build:
	$(DOCKER_COMPOSE) build

test: test-backend test-frontend

test-backend:
	$(MAKE) -C backend test

test-integration:
	$(MAKE) -C backend test-integration

test-frontend:
	$(MAKE) -C frontend test

lint:
	$(MAKE) -C backend lint
	$(MAKE) -C frontend lint

fmt:
	$(MAKE) -C backend fmt
	$(MAKE) -C frontend format

clean:
	$(DOCKER_COMPOSE) down -v
