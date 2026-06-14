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

## 1. Database Setup (PostgreSQL)

1. Open **pgAdmin** or your PostgreSQL command line.
2. Create a new database named `mswd_db`.
3. Take note of your PostgreSQL username (default is usually `postgres`) and password (e.g., `admin`).
   - *Troubleshooting:* If you encounter a `FATAL: password authentication failed` error later, you can bypass the password by editing `C:\Program Files\PostgreSQL\<version>\data\pg_hba.conf`. Change `scram-sha-256` or `md5` to `trust` for local connections (127.0.0.1 and ::1) and restart the PostgreSQL Windows Service.

---

## 2. Backend Setup (Django)

Open a terminal (e.g., PowerShell or Command Prompt) and navigate to the backend folder:
```powershell
cd backend
```

**Step 1: Create and activate a virtual environment**
```powershell
python -m venv venv

# On Windows (PowerShell):
.\venv\Scripts\activate

# On macOS/Linux:
# source venv/bin/activate
```

**Step 2: Install dependencies**
```powershell
pip install -r requirements.txt
```

**Step 3: Configure Database Credentials**
Open `backend/mswd_backend/settings.py` and scroll down to `DATABASES`. Ensure the `NAME` is `mswd_db`, and update the `USER` and `PASSWORD` to match your local PostgreSQL setup.

**Step 4: Run Migrations**
```powershell
python manage.py makemigrations
python manage.py migrate
```

**Step 5: Create an Admin User (Optional but recommended)**
```powershell
python manage.py createsuperuser
```

**Step 6: Start the Server**
```powershell
python manage.py runserver
```
The backend API will be running at: `http://localhost:8000/api/`
The Django Admin panel will be at: `http://localhost:8000/admin/`

---

## 3. Frontend Setup (React)

Open a **new, separate terminal** and navigate to the frontend folder:
```powershell
cd frontend
```

**Step 1: Install dependencies**
```powershell
npm install
```

**Step 2: Start the development server**
```powershell
npm run dev
```

The frontend application will be running at: `http://localhost:5173`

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
