# VoiceScript: Court Reporting Workflow Manager

VoiceScript is a fullstack court reporting workflow management system built on a modern TypeScript monorepo stack (React, Express, TanStack Router, Drizzle ORM, and PostgreSQL).

## Workflow & Roles

The platform facilitates job creation, transcription, review, and payout management across three key roles:

*   **ADMIN**: Creates jobs, assigns reporters and editors, specifies payments, and oversees workflow.
*   **REPORTER**: Claims/is assigned to jobs, uploads audio, and transcribes court proceedings.
*   **EDITOR**: Reviews and refines transcriptions, ensuring maximum accuracy before completion.

### Job Status Lifecycle
`NEW` ➜ `ASSIGNED` ➜ `TRANSCRIBED` ➜ `REVIEWED` ➜ `COMPLETED`

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Setup
1. Configure your PostgreSQL connection string in `apps/server/.env`.
2. Push the schema to your database:
```bash
npm run db:push
```
3. Seed the initial Administrator user:
```bash
npm run db:seed
```
This runs the seed script [seed.ts](apps/server/src/seed.ts) to populate the database with a default Admin account. You can optionally customize these environment variables in your server `.env`:
*   `ADMIN_EMAIL` (default: `superadmin@mail.com`)
*   `ADMIN_PASSWORD` (default: `12345678`)
*   `ADMIN_NAME` (default: `Super Admin`)
*   `ADMIN_LOCATION` (default: `Jakarta`)

### 3. Run Development Servers
```bash
npm run dev
```
*   **Frontend Client**: [http://localhost:5173](http://localhost:5173) (React + TanStack Router)
*   **Backend Server**: [http://localhost:3000](http://localhost:3000) (Express API)

---

## Project Structure

*   `apps/web`: Frontend React SPA.
*   `apps/server`: Backend Express API (includes the [API Documentation](apps/server/api-docs.md)).
*   `packages/db`: Drizzle schema definitions and migrations.
*   `packages/ui`: Shared shadcn components and global styles.

---

## Stack & Monorepo Structure

This project is built using the [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack) monorepo architecture. For detailed boilerplate documentation—including guidelines on customizing shared UI primitives, styling configurations, and packages orchestration—please refer to the [Legacy README](legacy-readme.md).

---

## API Documentation

The complete REST API endpoints specification, detailing validation rules, authentication policies, and route matrices, can be found in the [API Documentation](apps/server/api-docs.md).

## Key Scripts

*   `npm run dev` — Start all services in development mode
*   `npm run build` — Build all workspace projects
*   `npm run check-types` — Type check the entire monorepo
*   `npm run db:push` — Push schema updates to database
*   `npm run db:seed` — Seed the database with the initial Administrator user
*   `npm run db:studio` — Open Drizzle Studio

---

## Screenshots

<details>
<summary>📸 View App Screenshots</summary>

### Authentication & Dashboard
| Login | Dashboard |
|:---:|:---:|
| ![Login](screenshot/login.png) | ![Dashboard](screenshot/dashboard.png) |

### Job Management
| Job List | Job Details | Job Creation |
|:---:|:---:|:---:|
| ![Job List](screenshot/job-list.png) | ![Job Details](screenshot/job-details.png) | ![Job Creation](screenshot/job-creation.png) |

### User Management
| User List | User Creation |
|:---:|:---:|
| ![User List](screenshot/user-list.png) | ![User Creation](screenshot/user-creation.png) |

### Submissions & Payouts
| Submission Creation | Submission Update | Payment List |
|:---:|:---:|:---:|
| ![Submission Creation](screenshot/submission-creation.png) | ![Submission Update](screenshot/submission-update.png) | ![Payment List](screenshot/payment-list.png) |

</details>