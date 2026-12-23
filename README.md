<!-- portfolio-language-guide -->
# airport-management-system

**English** · [Deutsch](#deutsch) · [Français](#français)

Airport operations for flights, gates, passengers and staff. · TypeScript

<details>
<summary>Deutsch</summary>

## Deutsch

Flughafenverwaltung für Flüge, Gates, Passagiere und Personal. · TypeScript

</details>

<details>
<summary>Français</summary>

## Français

Gestion des vols, portes, passagers et employés d’un aéroport. · TypeScript

</details>

---

# Airport Management System

A full-stack airport operations application for organizing flights, gates, employees, and passengers.

## Application areas

- Flight schedules and status tracking
- Gate availability and assignment
- Passenger records and check-in state
- Employee roles and flight or gate assignments
- Authenticated Express API routes

## Technology

- React, TypeScript, Vite, and Wouter
- Node.js and Express
- PostgreSQL with Drizzle ORM
- Passport sessions and Zod validation

## Run locally

Requirements: Node.js, npm, and a PostgreSQL database.

```bash
git clone https://github.com/AhmedAmineBejaoui/airport-management-system.git
cd airport-management-system
npm ci
```

Create a local `.env` file from `.env.example` and supply your own database connection and session secret:

```bash
cp .env.example .env
```

Apply the database schema and start the development server:

```bash
npm run db:push
npm run dev
```

Build the application with:

```bash
npm run build
```

Keep real credentials in your local environment or secret store. Do not commit populated `.env` files.

## Repository layout

- `client/` — airport operations dashboard
- `server/` — authentication, API routes, and data handlers
- `shared/` — database schema and shared types

Business API requests require a signed-in session; authentication responses expose only the public user ID and username. HTTP request logs do not include response bodies. Run `npm run test:security` for focused regression tests. The Airport API security workflow additionally builds the application and verifies real registration, login, logout, and authenticated endpoints using a disposable PostgreSQL service and synthetic data. Registration remains open; this change does not add staff roles or per-resource authorization. This is a portfolio application. Review its implementation and configuration before using it with real passenger or operational data.
