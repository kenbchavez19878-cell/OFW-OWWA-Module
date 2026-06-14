# MSWD Program Management System

Fullstack web application for managing OFW (Overseas Filipino Worker) and OWWA (Overseas Workers Welfare Administration) services.

```
APP-DEV-Application/
├── backend/          Django REST API
│   ├── core_profiles/    App: models, views, serializers, admin
│   ├── mswd_backend/     Project config (settings, urls, wsgi, asgi)
│   ├── manage.py
│   └── requirements.txt
├── frontend/         React + Vite + TypeScript
│   ├── src/
│   │   ├── api/          Axios clients
│   │   ├── app/
│   │   │   ├── components/   UI pages and shared components
│   │   │   ├── data/         Static seed data
│   │   │   └── utils/        Export helpers
│   │   └── styles/       Global CSS / Tailwind theme
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── .gitignore
├── ATTRIBUTIONS.md
├── LICENSE
└── README.md
```

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL 14+

---

## Backend setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Configure database
# Edit mswd_backend/settings.py → DATABASES → PASSWORD

# Apply migrations
python manage.py migrate

# Create admin user
python manage.py createsuperuser

# Start server
python manage.py runserver 0.0.0.0:8000
```

Backend available at:
- API: http://localhost:8000/api/
- Admin: http://localhost:8000/admin/

---

## Frontend setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend available at: http://localhost:5173

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend framework | Django 6 + Django REST Framework |
| Authentication | SimpleJWT + dj-rest-auth + django-allauth |
| Database | PostgreSQL |
| CORS | django-cors-headers |
| Frontend framework | React 18 + TypeScript |
| Build tool | Vite 6 |
| Styling | Tailwind CSS v4 + shadcn/ui |
| UI components | Radix UI + Material UI |
| HTTP client | Axios |
| Routing | React Router v7 |
| Forms | React Hook Form |
| Charts | Recharts |
