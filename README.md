# D Creator Club — AI Weekly OS

Single-Screen Operations Command Center for managing **20+ club members** across content planning, task tracking, intake forms, and executive weekly reporting (**Next Chapter by Ko Nay · AI Track**).

Prepared by **Nyan Min Myat** (Founder & CTO, M2 Console Technology).

## Live Links

| Resource | Link |
| :--- | :--- |
| **Live Web App (Vercel)** | [d-creator-club-weekly-os.vercel.app](https://d-creator-club-weekly-os.vercel.app/) |
| **Source Repository (GitHub)** | [github.com/nyanminmyat/d-creator-club-weekly-os](https://github.com/nyanminmyat/d-creator-club-weekly-os) |
| **Live Data Layer (Google Sheet — Viewer)** | [D Creator Club — Weekly OS Sheet](https://docs.google.com/spreadsheets/d/1t232I2qx8LBqdCyogj6F4oGZZDUUO6SnAKfOnMgDZsw/edit) |
| **30-Sec Member Update Form (Google Form)** | [D Creator Club — Weekly Update Form](https://docs.google.com/forms/d/e/1FAIpQLScsZfbv6FpRcXmujwY4qptrqeMmc0XSwuMmBUanXQ-mHA36Vw/viewform) |
| **Prompts & System Instructions (Google Doc)** | [D Creator Club AI Ops — Prompts & System Instructions](https://docs.google.com/document/d/11u50grLlz3_NuNse_aOzb9SO1XY8mX5VH6uJz2ey6fs/edit) |
| **Walkthrough Video (Deliverable 2)** | [D Creator Club (AI Weekly OS) Walkthrough Video (Google Drive, Viewer)](https://drive.google.com/file/d/1A943fNm6oVgty0zBa-6s3P2U0emYlxDE/view?usp=sharing) |

## Project Summary (Problem, Users & Next Improvements)

D Creator Club AI Weekly OS solves a common student-club breakdown where task ownership, deadlines, and blocker updates get lost across scattered chat threads, forcing leads to spend hours chasing statuses every weekend. Built for a 22-member operating team—1 President/Admin, 4 Team Leads (Video, Design, Copy, Community), 17 general members submitting 30-second Friday Google Form updates, and Ko Nay receiving a 1-minute weekly executive brief—the live Vercel pilot uses read-only Google Sheet CSV sync, least-privilege RBAC, strict CSP/security headers, and prompt-injection quarantine with zero client-side API keys. Next, I plan to move from the deterministic Verified Demo Engine to live Gemini API synthesis through an optional `/api/generate-report` Vercel Serverless Function proxy, automate Friday 2:00 PM MMT Telegram reminders via Google Apps Script, add a `Weekly_Reports_Archive` tab for multi-week trend tracking, and introduce authenticated write-back and live social metrics sync as the club scales beyond 50 members.

## System Architecture & Operating Flow

`30-Sec Google Form (Members)` -> `Google Sheet (Read-Only Data Layer)` -> `Weekly OS Web App (Sanitization, RBAC & AI Guardrail Layer)` -> `1-Minute Weekly Brief for Ko Nay (Telegram / Print-to-PDF)`

- **Current Live Pilot:** Static Vite build hosted on **Vercel** (`Google AI Studio -> GitHub -> Vercel`) with read-only live Google Sheet CSV sync and a deterministic **Verified Demo Engine** (zero client-side API keys).
- **Production Upgrade Path:** Optional server-side `/api/generate-report` Vercel Serverless Function proxy for live Gemini API synthesis with a strict `< 32 KB` payload cap.

## Least-Privilege RBAC Model (22 Active Members)

| Role Tier | Count | Access Level | Primary Responsibility |
| :--- | :---: | :--- | :--- |
| **President (Executive)** | 1 | `Admin/Editor` | Full sheet administration, weekly AI brief generation, escalation |
| **Team Leads** (Video, Design, Copy, Community) | 4 | `Team Lead/Editor` | Update assigned team tasks/content statuses, mid-week blocker triage |
| **General Members** | 17 | `Viewer/Form-Only` | Read-only Sheet view and 30-second weekly update submissions via Form |

## Week 1 Snapshot & Rhythm

- **Task Tracker:** 10 tasks (`5` Done / `50.0%`, `3` In Progress, `1` Blocked, `1` Overdue)
- **Content Calendar:** 5 posts (`2` Posted, `1` Ready, `1` Editing, `1` Blocked)
- **Weekly Updates Form Queue:** 5 sample updates including a `[SECURITY TEST]` prompt-injection simulation targeting `TASK-008`
- **Operating Rhythm:** **Mon** (Sprint Kick-off) -> **Wed** (Mid-Week Pulse) -> **Fri 5 PM** (Form Close) -> **Sat** (AI Weekly Report) -> **Sun** (Ko Nay Brief)

## Security & Hardening Baseline

- **Zero Client-Side Secrets:** No committed `.env` or live API keys in client code or `localStorage`; GitHub Actions Security Audit workflow enabled.
- **HTTP Security Headers (`vercel.json`):**
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self' https://docs.google.com https://*.googleusercontent.com; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://docs.google.com;`
  - `Strict-Transport-Security`: `max-age=31536000`
  - `X-Frame-Options`: `DENY`
  - `X-Content-Type-Options`: `nosniff`
  - `Referrer-Policy`: `strict-origin-when-cross-origin`
  - `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- **Prompt-Injection Isolation:** Member notes are wrapped in `[UNTRUSTED_MEMBER_UPDATES_START]` ... `[UNTRUSTED_MEMBER_UPDATES_END]` with boundary token redaction and injection pattern detection so true KPI counts and task statuses cannot be overridden.
- **CSV & Rendering Protection:** Formula injection neutralization (prefixing `=`, `+`, `-`, `@`, `\t`, `\r` with `'`) on ingest/export, strict `https:` external URL checks, and safe React text rendering.

## Deployment Notes

- **Hosting:** Vercel (`vercel.json` applies security headers on `/(.*)` and SPA rewrite fallback `/((?!api/).*)` -> `/index.html`).
- **Build Command:** `npm run build` (output: `dist`; `npm install --legacy-peer-deps` with Node 22 if peer-dependency conflicts occur).
- **Migration Note:** `netlify.toml` is retained only as historical reference from the initial Netlify configuration and is ignored by Vercel.
