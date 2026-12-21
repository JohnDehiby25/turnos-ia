# Turnos IA

AI-powered appointment assistant for a small beauty salon.

It manages the salon's appointments and handles them through **WhatsApp** or **web chat** using an AI bot, with a **web dashboard (PWA)** where the owner can view and manage her day in a simple way: large text, few buttons, and no more than 3 actions per screen.

## Features
- **Appointments**: view the day, create, cancel, reschedule and mark as completed or no-show, with no double bookings (overlap validation within a transaction).
- **Schedule**: configurable weekly hours plus per-day exceptions (closed on Sundays by default).
- **Services and prices**: editable catalog. Each appointment stores the price charged (`price_charged`), so changing a price doesn't affect past appointments.
- **Summary**: appointments by status and money earned, projected and lost, by day, week and month.
- **AI bot**: replies in natural language using *tool calling*. It never makes up time slots or calculates money (it always queries the backend). Semantic search with `pgvector`.

## Tech Stack
- **Backend**: Java 21, Spring Boot 4, Maven, Spring Web / Data JPA / Security / AI, Flyway.
- **Database**: PostgreSQL 16 + `pgvector` (SQL and vectors in a single database).
- **Frontend**: React + TypeScript + Vite + Tailwind CSS (mobile-first, PWA).
- **Infrastructure**: Docker + docker-compose, CI with GitHub Actions, deployment on Railway.

## Status
In development, built in stages. See `docs/ROADMAP.md` (plan) and `docs/PROGRESO.md` (progress).

## Structure
```
backend/    frontend/    diseño/    docs/    .opencode/
```

## Documentation
- `AGENTS.md`: staged workflow protocol and project rules.
- `docs/`: requirements, architecture, roadmap, security, testing and more.

## License
MIT. See `LICENSE`.
