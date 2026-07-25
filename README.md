# HealthBridge

A full-stack-style healthcare management platform built for the CountryEdu
"HealthBridge" internship assignment (Full Stack Developer track).
Patients book appointments and view medical records; doctors manage
appointments and update patient records; admins oversee doctors, patients,
appointments and reports.

**Live demo accounts** (auto-seeded on first load):

| Role    | Email                          | Password     |
|---------|---------------------------------|--------------|
| Admin   | admin@healthbridge.com          | Admin@123    |
| Doctor  | anika.sharma@healthbridge.com   | Doctor@123   |
| Patient | patient@healthbridge.com        | Patient@123  |

You can also register your own patient or doctor account from the app.

## How this project is built — please read

This is deployed as a **static site** (plain HTML/CSS/JS, no build step),
which is exactly what GitHub Pages can host for free. Because GitHub Pages
cannot run a server, the "backend" and "database" for this MVP live in the
browser: `js/db.js` is a data-access layer written like a REST API
(`HealthBridgeAPI.login()`, `.createAppointment()`, etc.) but backed by
`localStorage` instead of a real server + MongoDB.

Every module the assignment asks for is fully implemented and working:
registration, login, role-based dashboards, appointment booking and status
workflow, medical records, admin management, and reports. The only
difference from a "real" backend is *where* the data layer's code runs —
the shape of the API and the database schema are documented in
`docs/API_DOCUMENTATION.md` and `docs/DATABASE_SCHEMA.md` exactly as they'd
look on a real server, so it's straightforward to swap in Node/Express +
MongoDB later without touching the UI code (see "Going further" below).

**Data is per-browser.** Since there's no shared server, data you create in
one browser (or in incognito mode) won't show up in another browser or
device. This is expected for a static MVP — mention it in your
presentation as a known scope boundary of the deployment target.

## Project structure

```
healthbridge/
├── index.html                # Login page
├── register.html             # Registration (patient / doctor)
├── patient-dashboard.html    # Patient module (book, appointments, records, profile)
├── doctor-dashboard.html     # Doctor module (appointments, patient records, profile)
├── admin-dashboard.html      # Admin module (doctors, patients, appointments, reports)
├── css/
│   └── style.css             # Design system (colors, type, components)
├── js/
│   ├── db.js                 # Data layer — emulates REST API + database
│   ├── auth.js                # Session handling + role-based access control
│   ├── patient.js             # Patient dashboard logic
│   ├── doctor.js              # Doctor dashboard logic
│   └── admin.js               # Admin dashboard logic
└── docs/
    ├── DATABASE_SCHEMA.md
    └── API_DOCUMENTATION.md
```

## Modules implemented (mapped to the assignment brief)

- **Authentication Module** — register, login, logout, role-based access control (`js/auth.js`)
- **Patient Module** — registration, login, dashboard, book appointments, view medical records, appointment history, profile
- **Doctor Module** — login, dashboard, manage appointments, update patient records, profile
- **Admin Module** — login, dashboard, manage doctors, manage patients, manage appointments, view reports
- **Database Module** — `users`, `appointments`, `medicalRecords` collections (`docs/DATABASE_SCHEMA.md`)
- **API Module** — REST-style methods in `js/db.js`, documented in `docs/API_DOCUMENTATION.md`
- **Frontend Module** — responsive UI, dashboards, patient portal, role-based navigation

## Run locally

No build tools or installs needed. Any static file server works, e.g.:

```bash
# from inside the healthbridge/ folder
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` directly in a browser (works fine for this project).

## Deploy to GitHub Pages

1. Create a new GitHub repository, e.g. `healthbridge`.
2. Push this folder's contents to the repository root:
   ```bash
   cd healthbridge
   git init
   git add .
   git commit -m "Initial commit: HealthBridge full-stack MVP"
   git branch -M main
   git remote add origin https://github.com/<your-username>/healthbridge.git
   git push -u origin main
   ```
3. On GitHub: go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Pick branch `main`, folder `/ (root)`, then **Save**.
6. Wait 1–2 minutes, then your site is live at:
   `https://<your-username>.github.io/healthbridge/`

That link is what you submit as your **live deployed project**, and the
repository link is what you submit as your **source code on GitHub**.

## Going further (optional, for a stronger grade)

To turn this into a true full-stack app with a real backend + database:
1. Build a Node.js + Express server exposing the endpoints listed in
   `docs/API_DOCUMENTATION.md`.
2. Use MongoDB (or PostgreSQL) with the schema in `docs/DATABASE_SCHEMA.md`.
3. Replace the internals of `js/db.js` with `fetch()` calls to that API —
   no other file needs to change, since every page only ever calls
   `HealthBridgeAPI.*`.
4. Deploy the backend on Render/Railway and keep the frontend on GitHub
   Pages (or deploy both together on Render).

Happy to help build that backend version too if you want to submit it as
an upgrade — just ask.
