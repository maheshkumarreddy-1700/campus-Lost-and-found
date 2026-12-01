# Found@Sai — Campus Lost and Found Portal

A full-stack individual project for Sai University. Students can register, publish lost/found reports, search and filter listings, submit claims, and manage their activity. Admin accounts can view basic portal statistics.

## Features

- Responsive semantic HTML/CSS/ES6 frontend served by Express
- JWT authentication with hashed passwords and protected routes
- MongoDB/Mongoose persistent data models: users, items, and claims
- Search, listing-type/category filters, and date sorting
- Claim submission with ownership and duplicate-claim checks
- Personal dashboard and admin statistics dashboard
- **Custom feature: duplicate-item alert** when creating a report
- Ten sample records via seed script

## Run locally

1. Install Node.js and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env`, then set `MONGODB_URI` and a secure `JWT_SECRET`.
3. Install and seed:

```bash
npm install
npm run seed
npm start
```

Open `http://localhost:5000`.

Seeded admin: `admin@saiuniversity.edu.in` / `Password123!`.

## API routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register account |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Current user (protected) |
| GET/POST | `/api/items` | Search listings / create report |
| GET/PATCH/DELETE | `/api/items/:id` | Read, update, delete item |
| POST | `/api/claims` | Submit a claim |
| GET | `/api/claims/mine` | My claims |
| GET | `/api/claims/received` | Claims on my listings |
| PATCH | `/api/claims/:id` | Approve/reject claim |
| GET | `/api/dashboard` | User dashboard |
| GET | `/api/admin/stats` | Admin statistics |

Protected calls require `Authorization: Bearer <token>`.

## Postman evidence: 8 suggested tests

1. POST `/api/auth/register` — valid user → `201`.
2. POST `/api/auth/register` — duplicate email → `409`.
3. POST `/api/auth/login` — valid credentials → `200`, save `token`.
4. GET `/api/items?category=Electronics&type=found` → `200`.
5. POST `/api/items` without bearer token → `401`.
6. POST `/api/items` with a complete body/token → `201` and duplicate alerts.
7. POST `/api/claims` with another user's item/token → `201`.
8. PATCH `/api/items/:id` as non-owner → `403`.
9. GET `/api/admin/stats` as student → `403`; repeat with admin token → `200`.

Example item body:

```json
{"name":"Blue umbrella","category":"Accessories","description":"Navy umbrella with a wooden handle","location":"Library","date":"2026-11-20","type":"lost"}
```

## Deployment

Deploy the Node application to Render/Railway and use MongoDB Atlas. Set `MONGODB_URI`, `JWT_SECRET`, and `PORT` in the host’s environment variables. The Express server serves the frontend and API from one deployment.

## AI-use disclosure

If required by your course, disclose that AI assistance was used for code scaffolding and documentation, then ensure you understand, test, and can explain every submitted component.
