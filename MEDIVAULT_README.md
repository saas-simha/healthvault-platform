# MediVault - Enterprise Healthcare Data Platform

## Overview

MediVault is a production-ready healthcare data platform providing centralized patient lifecycle management with a developer-first API core. Built with Flask (Python) and MySQL, deployed via cPanel WSGI.

## Architecture

```
┌─────────────────────────────────────────────┐
│                   Client                     │
│         Browser / API Consumer               │
└─────────────┬───────────────────┬────────────┘
              │                   │
         Admin UI            REST API
        (Jinja2 SSR)      (JSON + API Key)
              │                   │
┌─────────────┴───────────────────┴────────────┐
│              Flask Application               │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐ │
│  │   Auth   │ │Validation│ │  API Logging  │ │
│  └──────────┘ └──────────┘ └──────────────┘ │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐ │
│  │  CRUD    │ │  Audit   │ │   Dynamic    │ │
│  │ Modules  │ │  Trail   │ │   Modules    │ │
│  └──────────┘ └──────────┘ └──────────────┘ │
└──────────────────────┬───────────────────────┘
                       │
              ┌────────┴────────┐
              │     MySQL       │
              │   Database      │
              └─────────────────┘
```

## Database Schema

| Table | Purpose |
|-------|---------|
| `users` | Admin authentication |
| `patients` | Patient demographics and medical data |
| `doctors` | Doctor profiles and specializations |
| `doctor_schedule` | Doctor availability slots |
| `appointments` | Patient-doctor appointments |
| `prescriptions` | Medical prescriptions |
| `prescription_items` | Individual prescription line items |
| `bills` | Patient billing records |
| `medicines` | Pharmacy inventory |
| `api_logs` | API request/response logging |
| `system_health` | System health snapshots |
| `audit_logs` | Action audit trail |
| `dynamic_modules` | User-created module definitions |
| `dynamic_fields` | Field definitions for dynamic modules |
| `dynamic_records` | Data records for dynamic modules |

## API Endpoints

All API endpoints (except `/api/health`) require `x-api-key` header.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | System health check |
| GET/POST | `/api/patients` | List/Create patients |
| GET/PUT/DELETE | `/api/patients/<id>` | Get/Update/Delete patient |
| GET/POST | `/api/doctors` | List/Create doctors |
| GET/PUT/DELETE | `/api/doctors/<id>` | Get/Update/Delete doctor |
| GET/POST | `/api/appointments` | List/Create appointments |
| GET/POST | `/api/bills` | List/Create bills |
| GET/POST | `/api/medicines` | List/Create medicines |
| GET | `/api/modules` | List dynamic modules |
| GET/POST | `/api/modules/<id>/records` | List/Create module records |

## Deployment

### Prerequisites
- cPanel with Python 3.9+ app configured
- MySQL database created
- GitHub repository connected

### GitHub Secrets Required
| Secret | Description |
|--------|-------------|
| `DB_HOST` | MySQL host |
| `DB_NAME` | Database name |
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password |
| `API_KEY` | API authentication key |
| `FTP_SERVER` | cPanel FTP server |
| `FTP_USERNAME` | FTP username |
| `FTP_PASSWORD` | FTP password |

### Deployment Pipeline
1. Push to `main` branch
2. GitHub Actions creates `.env` from secrets
3. FTP deploys to `/home/wdddzygb/medivault`
4. cPanel WSGI auto-restarts application
5. `app.py` auto-creates tables and admin user on first request

### Default Admin
- **Username:** `admin`
- **Password:** `admin123`

## Admin Dashboard Sections
- **Dashboard** — Overview stats and recent activity
- **Patients** — CRUD patient records
- **Doctors** — CRUD doctor profiles
- **Appointments** — Book/manage appointments
- **Billing** — Create/track bills
- **Pharmacy** — Medicine inventory management
- **Prescriptions** — Create prescriptions with items
- **API Logs** — View API request history
- **System Health** — Health records and audit trail
- **SQL Workbench** — Execute safe SQL queries
- **Dynamic Modules** — Create custom modules with fields

## Security
- Session-based admin authentication
- API key authentication for REST endpoints
- SQL injection prevention via SQLAlchemy ORM
- Destructive SQL operations blocked in workbench
- Input validation on all endpoints
- Audit logging for all operations
