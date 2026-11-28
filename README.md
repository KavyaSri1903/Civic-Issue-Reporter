# Civic Report MVP (Clean UI)

Quick prototype (mobile-first) with:
- Citizen UI to submit reports (photo, GPS, category, description).
- Admin UI to triage, assign, resolve, or mark invalid with reason.
- Simple server using Express + SQLite (better-sqlite3) and local file uploads.

## Run locally
1. Save repo and `cd` into it.
2. `npm install`
3. `node init-db.js`
4. `node server.js`
5. Open `http://localhost:3000` (citizen) or `http://localhost:3000/admin.html` (admin)

This is a prototype — for production: add auth, cloud storage, Postgres/PostGIS, push notifications, and rate-limiting.
