# WhatsApp CRM

A production-ready WhatsApp CRM built as a monorepo.

- **`server/`** — Node.js + Express REST API, Socket.IO realtime layer, PostgreSQL (Sequelize), Redis + BullMQ background jobs.
- **`client/`** — React (Vite) SPA styled with Tailwind CSS.

> This is the **initial project setup / scaffolding**. Business logic (WhatsApp integration, contacts, conversations, campaigns, etc.) is intentionally **not** implemented yet — the foundation, wiring, and best practices are in place so features can be added cleanly.

---

## Tech Stack

| Layer         | Technology                          |
| ------------- | ----------------------------------- |
| Frontend      | React 18, Vite, Tailwind CSS        |
| Backend       | Node.js, Express 4                  |
| Database      | PostgreSQL + Sequelize ORM          |
| Realtime      | Socket.IO                           |
| Cache / PubSub| Redis                               |
| Job Queue     | BullMQ (backed by Redis)            |
| Logging       | Winston + Morgan                    |
| Validation    | Joi (env), request validation ready |

---

## Prerequisites

- Node.js **>= 20**
- PostgreSQL **>= 14**
- Redis **>= 6**
- npm **>= 10**

Or just use Docker: `docker compose up -d` (starts Postgres + Redis).

---

## Getting Started

```bash
# 1. Start infrastructure (Postgres + Redis)
docker compose up -d

# 2. Backend
cd server
cp .env.example .env          # then edit values
npm install
npm run db:migrate            # run migrations
npm run db:seed               # optional seed data
npm run dev                   # starts API on http://localhost:8080

# 3. Frontend (separate terminal)
cd client
cp .env.example .env
npm install
npm run dev                   # starts SPA on http://localhost:5173
```

---

## Repository Layout

```
whatsapp-crm/
├── docker-compose.yml        # Postgres + Redis for local dev
├── server/                   # Backend API (see server/README-ish comments)
└── client/                   # React frontend
```

See `server/` for the full backend folder structure and `client/` for the frontend.

---

## Backend Scripts (`server/`)

| Script                | Description                                  |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | Start API with hot reload (nodemon)          |
| `npm start`           | Start API in production                      |
| `npm run db:migrate`  | Run pending Sequelize migrations             |
| `npm run db:migrate:undo` | Revert the last migration                |
| `npm run db:seed`     | Run all seeders                              |
| `npm run db:seed:undo`| Revert all seeders                           |
| `npm run db:reset`    | Drop, create, migrate, and seed (dev only)   |
| `npm run lint`        | Run ESLint                                   |
| `npm run format`      | Run Prettier                                 |
| `npm run worker`      | Start the BullMQ worker process              |

---

## License

Proprietary — Elegant Microweb.
