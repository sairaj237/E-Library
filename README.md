# Library Management System

Full-stack library app — Next.js 15, NextAuth.js, Prisma, PostgreSQL in Docker. No separate backend server.

## Stack

- **Next.js 15** (App Router) — pages + API route handlers
- **NextAuth.js v4** — credentials login, JWT sessions
- **Prisma v6** — ORM for PostgreSQL
- **PostgreSQL 16** — runs via Docker
- **Tailwind CSS v4**

## Setup

### 1. Start the database

```bash
docker compose up -d
```

### 2. Configure environment

Edit `app/.env.local`:

```env
DATABASE_URL="postgresql://libraryuser:librarypass@localhost:5432/library_management"
NEXTAUTH_SECRET="any-random-string"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Install and run

```bash
cd app
npm install
npx prisma generate
npm run dev
```

App at **http://localhost:3000**


## Database

```bash
# Wipe and reseed
docker compose down -v && docker compose up -d

# Visual DB browser
cd app && npx prisma studio

# Logs
docker compose logs postgres
```
