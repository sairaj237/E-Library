# Library Management System

A full-stack library management system built with Next.js 15, NextAuth.js, Prisma, and PostgreSQL. Frontend, backend API, and database schema all live in a single Next.js project — no separate server required.

## Features

- **Role-based access** — Admin, Librarian, and Student roles with per-role route and action guards
- **Books** — Add, edit, delete, search by title/author/ISBN, filter by category, paginated listing
- **Transactions** — Issue and return books with atomic DB updates, overdue tracking, fine recording
- **Users** — Admin can create and delete user accounts for any role
- **Session auth** — NextAuth.js credentials provider with JWT sessions
- **Docker DB** — PostgreSQL runs in Docker with a single `docker compose up` command

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Auth | NextAuth.js v4 (credentials + JWT) |
| ORM | Prisma v6 |
| Database | PostgreSQL 16 (Docker) |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |

## Project Structure

```
E-Library/
├── app/                        # Unified Next.js application
│   ├── prisma/
│   │   └── schema.prisma       # User, Book, Transaction models
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── auth/[...nextauth]/   # NextAuth handler
│   │   │   │   ├── books/                # GET, POST
│   │   │   │   ├── books/[id]/           # GET, PUT, DELETE
│   │   │   │   ├── books/categories/     # GET distinct categories
│   │   │   │   ├── transactions/         # GET paginated
│   │   │   │   ├── transactions/issue/   # POST — issue book
│   │   │   │   ├── transactions/return/  # POST — return book
│   │   │   │   ├── transactions/overdue/ # GET overdue list
│   │   │   │   ├── transactions/[id]/    # GET single
│   │   │   │   ├── users/                # GET all, POST create
│   │   │   │   ├── users/[id]/           # GET, PUT, DELETE
│   │   │   │   └── health/               # GET smoke test
│   │   │   ├── dashboard/
│   │   │   ├── books/
│   │   │   ├── transactions/
│   │   │   ├── users/
│   │   │   ├── login/
│   │   │   ├── layout.js
│   │   │   └── page.js
│   │   ├── components/
│   │   │   └── Sidebar.js
│   │   ├── contexts/
│   │   │   └── AuthContext.js
│   │   └── lib/
│   │       ├── auth.js          # NextAuth config
│   │       ├── prisma.js        # PrismaClient singleton
│   │       ├── apiHelpers.js    # requireAuth / requireRole
│   │       └── api.js           # Fetch-based API client
│   ├── .env.local               # DB credentials + NextAuth secret
│   └── package.json
├── docker-compose.yml           # PostgreSQL container
├── init_docker.sql              # Schema + seed data
└── .gitignore
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) v18+
- [Docker Desktop](https://www.docker.com/products/docker-desktop)

### 1. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL 16 on port 5432, creates the `library_management` database, and seeds it with tables and demo data automatically on first run.

### 2. Configure environment

Copy the example and fill in your values (default values already match `docker-compose.yml`):

```bash
cp app/.env.local.example app/.env.local   # or edit app/.env.local directly
```

```env
DATABASE_URL="postgresql://g@localhost:5432/library_management"
NEXTAUTH_SECRET="x"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Install dependencies and generate Prisma client

```bash
cd app
npm install
npx prisma generate
```

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Librarian | `librarian1` | `librarian123` |
| Student | `student1` | `student123` |

## API Reference

All endpoints require a valid session (NextAuth cookie) except the health check.

### Books

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/books` | All | List books — supports `search`, `category`, `page`, `limit` query params |
| POST | `/api/books` | Admin, Librarian | Create a book |
| GET | `/api/books/:id` | All | Get a single book |
| PUT | `/api/books/:id` | Admin, Librarian | Update a book |
| DELETE | `/api/books/:id` | Admin | Delete a book (blocked if active transactions exist) |
| GET | `/api/books/categories` | All | List distinct categories |

### Transactions

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/transactions` | All | List transactions — students see only their own |
| POST | `/api/transactions/issue` | Admin, Librarian | Issue a book to a student |
| POST | `/api/transactions/return` | Admin, Librarian | Return a book, optionally recording a fine |
| GET | `/api/transactions/overdue` | Admin, Librarian | List all overdue transactions |
| GET | `/api/transactions/:id` | All | Get a single transaction |

### Users

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users` | Admin | List all users |
| POST | `/api/users` | Admin | Create a user |
| GET | `/api/users/:id` | Admin, Self | Get a user |
| PUT | `/api/users/:id` | Admin, Self | Update a user (only admin can change role) |
| DELETE | `/api/users/:id` | Admin | Delete a user (cannot delete own account) |

### Other

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Smoke-test endpoint |

## Database Management

```bash
# Stop the database
docker compose down

# Wipe all data and start fresh (re-runs init_docker.sql)
docker compose down -v && docker compose up -d

# Open Prisma Studio (visual DB browser)
cd app && npx prisma studio

# View PostgreSQL logs
docker compose logs postgres
```

## Role Permissions Summary

| Action | Admin | Librarian | Student |
|---|---|---|---|
| View books | ✓ | ✓ | ✓ |
| Add / edit books | ✓ | ✓ | — |
| Delete books | ✓ | — | — |
| Issue / return books | ✓ | ✓ | — |
| View all transactions | ✓ | ✓ | Own only |
| View overdue books | ✓ | ✓ | — |
| Manage users | ✓ | — | — |
