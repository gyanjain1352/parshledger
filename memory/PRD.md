# ParshLedger — PRD

## Original Problem Statement
Build a premium mobile-first web app named ParshLedger for personal finance and lightweight business cashflow tracking. Black/white/gold premium aesthetic, glassmorphism, smooth animations, dark mode default. Features: fast add, voice entry (multilingual), dashboard, charts, client advances, reminders, ledger history, PDF/Excel export.

## User Choices (locked)
- Auth: JWT email/password (bcrypt + PyJWT, 30-day token)
- Voice NLP: Gemini 3 Flash via Emergent Universal LLM key
- Voice-to-text: Browser Web Speech API (hi-IN locale)
- Stack: FastAPI + MongoDB (motor) + React + Tailwind + Recharts + sonner
- Export: PDF (reportlab) + Excel (openpyxl) — implemented now

## Architecture
- Backend (`/app/backend/server.py`): All routes prefixed `/api`. Endpoints:
  auth/register, auth/login, auth/me, transactions (CRUD + filters), dashboard/summary,
  advances (CRUD), reminders (CRUD), voice/parse, export/excel, export/pdf.
- Mongo collections: users, transactions, advances, reminders.
- Frontend pages: Login, Register, Dashboard, Voice, Ledger, Reports, Advances, Settings.
- Routing protected by AuthContext + token in localStorage.
- Design: Instrument Serif (display) + Plus Jakarta Sans (body), gold #D4AF37, obsidian #0A0A0C, glass cards.

## Personas
- Solo founder / small business owner tracking daily personal + business cashflow.
- Power users want fast add (5-sec), voice quick capture in Hindi/Hinglish.

## Implemented (2026-02)
- JWT auth + protected routes
- Transactions CRUD with filters (period, type, category, mode, person, search)
- Dashboard summary cards + wallet split + recent activity
- Voice entry: hi-IN STT + Gemini 3 Flash AI parser + rule-based fallback
- Charts: weekly bar, 6-month income vs expense line, category pie
- Client Advances with status badges + progress
- Smart Reminders (CRUD, mark done)
- PDF + Excel export (period filter)
- Premium dark theme: glass cards, gold accents, mic pulse rings, FAB, bottom nav

## Backlog (P1)
- PWA manifest + offline cache (service worker)
- Swipe actions (left=delete, right=edit) on transaction rows
- Pull-to-refresh on Dashboard
- True transfer between wallets (source + destination mode)
- Per-month accurate compare (relativedelta)
- Smart insights (auto wasteful spending detection)

## Backlog (P2)
- Multi-currency
- Recurring transactions
- Budget envelopes
- Tax-ready summaries
- Tag system
