# Penates - Startup Instructions and Credentials

This document contains all startup instructions and credentials required to run the Penates inventory management system locally.

---

## Table of Contents

- [Quick Start](#quick-start)
- [Detailed Startup Options](#detailed-startup-options)
- [Dummy User Credentials](#dummy-user-credentials)
- [Database Credentials](#database-credentials)
- [Environment Configuration](#environment-configuration)
- [Seeding the Database](#seeding-the-database)
- [Accessing Services](#accessing-services)
- [Troubleshooting](#troubleshooting)

---

## Quick Start

The fastest way to get Penates running with all dummy data:

```bash
# 1. Copy the example environment file
cp .env.example .env

# 2. Generate TLS certificates (requires mkcert)
make certs

# 3. Build and start all services (Postgres, Backend, Frontend)
make up
```

Once all containers are healthy (may take 1-2 minutes on first run), open:
**https://localhost:3000**

Log in with the admin credentials below.

---

## Detailed Startup Options

### Option 1: Full Docker Stack (Production-like)

```bash
# Start everything: Postgres + Backend + Frontend
make up

# Stop everything
make down

# Access the application at: https://localhost:3000
```

### Option 2: Backend + Database Only

```bash
# Start Postgres + Backend (no frontend)
make up-backend

# Stop
make down-backend

# Backend API accessible at: https://localhost:8080
```

### Option 3: Local Development (Recommended)

This runs Postgres in Docker but develops backend and frontend natively with hot reload.

```bash
# 1. Start Postgres in Docker
make up-dev

# 2. In a separate terminal - Backend with hot reload
cd backend
cp .env.example .env
make dev
# Backend runs on: https://localhost:8080

# 3. In a separate terminal - Frontend with hot reload
cd frontend
make install  # Install dependencies (first time only)
make dev
# Frontend runs on: https://localhost:5173
```

### Option 4: Native Development (All Local)

```bash
# Prerequisites: Postgres running locally on port 5432

# Backend
cd backend
cp .env.example .env
# Update DATABASE_URL in backend/.env to match your local Postgres
make run

# Frontend (in separate terminal)
cd frontend
make install
make dev
```

---

## Dummy User Credentials

All passwords below are **for development only**. Change them before any production deployment.

### Administrator Accounts

| Email                 | Password                         | Role  | Organisation |
| --------------------- | -------------------------------- | ----- | ------------ |
| `admin@penates.local` | `change-me-to-a-strong-password` | Admin | Default      |

This account is created automatically on first startup via `SEED_ADMIN_*` environment variables.

### Logistics Accounts

| Email                     | Password           | Role      | Organisation           |
| ------------------------- | ------------------ | --------- | ---------------------- |
| `logistics@penates.local` | `logistics-pw-123` | Logistics | Fachbereich Informatik |

### Student Accounts

| Email                    | Password         | Role    | Organisation               |
| ------------------------ | ---------------- | ------- | -------------------------- |
| `student1@penates.local` | `student-pw-123` | Student | Fachbereich Informatik     |
| `student2@penates.local` | `student-pw-123` | Student | Fachbereich Elektrotechnik |

---

## Database Credentials

### PostgreSQL (Docker)

| Parameter    | Value                                                               |
| ------------ | ------------------------------------------------------------------- |
| **Host**     | `postgres` (from within Docker network) or `localhost` (if exposed) |
| **Port**     | `5432` (container) / `5432` (host, if `make up-dev`)                |
| **Username** | `postgres`                                                          |
| **Password** | `postgres`                                                          |
| **Database** | `penates`                                                           |

### PostgreSQL (Local Development)

If using `make up-dev`, Postgres is exposed on the host at `localhost:5432` with the same credentials.

---

## Environment Configuration

### Main Environment Variables (.env)

```bash
# Database
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=penates

# Ports
BACKEND_PORT=8080
FRONTEND_PORT=3000
POSTGRES_PORT=5432

# Backend Configuration
JWT_SECRET=change-me-to-a-long-random-secret
JWT_EXPIRY=24h
CORS_ALLOWED_ORIGINS=https://localhost:3000,https://localhost:5173
SEED_ADMIN_EMAIL=admin@penates.local
SEED_ADMIN_PASSWORD=change-me-to-a-strong-password
SEED_ADMIN_ORG=Default
MAX_UPLOAD_SIZE_MB=10
LOGIN_RATE_LIMIT_ATTEMPTS=5
LOGIN_RATE_LIMIT_WINDOW=1m
```

### Important Security Notes

1. **JWT_SECRET**: Must be changed to a long, random string before production use
2. **SEED_ADMIN_PASSWORD**: Change this immediately for any non-development environment
3. **Database passwords**: Change from defaults for production

---

## Seeding the Database

The database can be populated with dummy data (users, items, organizations, loan requests) using:

```bash
# If using Docker (any compose configuration)
make seed

# This runs: docker compose exec backend /server -seed
```

The seed operation is **idempotent** - running it multiple times won't create duplicates.

### What Gets Seeded

**Organizations:**

- Fachbereich Informatik
- Fachbereich Elektrotechnik

**Users:**

- 1 Admin (from SEED*ADMIN*\*)
- 1 Logistics user
- 2 Student users

**Items:**

- 6 sample items including laptops, projector, toolbox, multimeters, folding tables, soldering station

**Loan Requests:**

- 3 sample loan requests in various states (pending, approved, returned)

---

## Accessing Services

### Web Application

- **URL**: https://localhost:3000
- **Username**: admin@penates.local
- **Password**: change-me-to-a-strong-password

### API Endpoints

- **Base URL**: https://localhost:8080
- **Health Check**: https://localhost:8080/healthz
- **API Docs**: See README.md for full API documentation

### Database Access

```bash
# Access Postgres inside Docker container
docker compose exec postgres psql -U postgres -d penates

# Run a query without interactive session
docker compose exec postgres psql -U postgres -d penates -c "SELECT * FROM users;"

# Common psql commands once connected:
# \dt              # List tables
# \d users         # Describe table structure
# \d organisations # Describe table structure
# \d items         # Describe table structure
# \d loan_requests # Describe table structure
# \q              # Quit
```

---

## Troubleshooting

### Certificates Not Found

If you see HTTPS errors:

```bash
make certs
```

Requires [mkcert](https://github.com/FiloSottile/mkcert#installation) to be installed.

### Port Already in Use

```bash
# Check what's using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### Containers Won't Start

```bash
# Clean up and restart
docker compose down -v
make certs
make up
```

### Database Connection Issues

```bash
# Verify Postgres is running
docker compose ps

# Check logs
docker compose logs postgres
```

### Login Not Working

1. Verify the seed ran: `docker compose exec backend /server -seed`
2. Check the credentials in your `.env` file
3. Verify the backend is healthy: `curl -k https://localhost:8080/healthz`

---

## Additional Commands

```bash
# Run all tests
make test

# Run backend tests only
make test-backend

# Run frontend tests only
make test-frontend

# Run integration tests
make test-integration

# Run linters
make lint

# Clean everything (including volumes)
make clean
```

---

## File Locations

- **Main env file**: `.env`
- **Backend env file**: `backend/.env`
- **Frontend env file**: `frontend/.env`
- **Certificates**: `certs/localhost.pem` and `certs/localhost-key.pem`
- **Docker logs**: `docker compose logs [service]`

---

_For more information, see the main [README.md](README.md) file._
