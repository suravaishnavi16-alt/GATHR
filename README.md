# GATHR

> **"Connect willingly. Participate confidently. Grow through experiences."**

GATHR is a student-focused, event-centred connection and collaboration platform. It helps students discover events, voluntarily connect with compatible attendees, form purpose-based groups, coordinate real-world meetups, track self-reported arrival readiness, and build a verified participation portfolio.

GATHR is **not** a general-purpose social network. All discovery, connections, messaging, and group collaboration are scoped to real event participation and explicit user consent.

---

## Problem Statement

Students attending hackathons, workshops, conferences, and campus festivals often face two extremes:
1. **Unstructured social feeds & group chats** that expose personal contact details or overwhelm attendees with noise.
2. **Missed collaborations** because there is no consent-first, event-scoped way to find compatible teammates, coordinate venue arrival, or reflect on shared experiences.

## Proposed Solution

GATHR grounds every interaction in an **event context** and **explicit consent**:
- Joining an event keeps your profile **private by default**.
- Event-specific discovery, connection requests, and group invitations are **separate permissions**.
- Accepting a 1-to-1 connection **never** adds anyone to a group automatically.
- Direct 1-to-1 chat is unlocked **only** after a mutually accepted event connection.
- Self-reported achievements and arrival check-ins are clearly distinguished from organiser-verified records.

---

## Key Features

- **Authentication & Persistent Onboarding:** Supabase Auth (Sign up, Login, Logout, Forgot/Reset Password, session persistence) with idempotent `profiles` creation and `onboarding_completed` routing.
- **Home Dashboard:** Personalised greeting, upcoming events, joined events, pending connection/group requests, active groups, upcoming meetup plans, and recent notifications.
- **Event Discovery & Participation Intent:** Search, category, date, and location filters; separate participation intent, attending reason, event-specific interests, and per-event consent toggles (`is_discoverable`, `allow_connection_requests`, `allow_group_requests`).
- **Consent-First People Discovery & Matching Engine:** Database-enforced `SECURITY DEFINER` RPCs + deterministic scoring (`0.35 * purpose + 0.30 * interest + 0.20 * skill + 0.15 * language`) with separate **Connection** and **Project Group (Complementary Skills)** modes and transparent explanations.
- **Event-Scoped Connections & Safety:** Request lifecycle (`pending` → `accepted` / `rejected` / `cancelled`), disconnect, block, and report controls with Realtime updates.
- **Persistent Real-Time 1-to-1 Chat:** PostgreSQL-persisted `conversations`, `conversation_members`, and `messages` unlocked only for accepted, non-blocked connections with Supabase Realtime updates.
- **Purpose-Based Group Formation:** 5 circle types (`Learning Circle`, `Networking Circle`, `Project Circle`, `Competition Team`, `Social Circle`), capacity enforcement (max 5) via `SELECT ... FOR UPDATE` transactional RPCs, skills needed, owner controls, and live readiness metrics.
- **Meetup & Arrival Coordination:** UTC-to-local meetup plans, live countdowns, self-reported arrival statuses (`not_updated`, `confirmed`, `on_the_way`, `arrived`, `unable_to_attend`), selective notifications, and Realtime sync without continuous GPS tracking.
- **Experiences, Achievements & Mutual Feedback:** Event-scoped posts with Supabase Storage media (`gathr-media`), non-auto-verified achievements, 4-dimension mutual peer feedback, and content reporting.
- **Notifications & Privacy Settings:** Header notification bell with unread count, `/notifications` feed, and `/settings` for profile/event visibility, blocklist management, password updates, and account deletion requests.
- **Cross-Device Responsive UX:** Mobile-first layouts, bottom navigation bar (`<768px`), collapsible tablet drawer (`768px–1023px`), full desktop nav (`1024px+`), and `prefers-reduced-motion` support.

---

## Technology Stack

- **Frontend:** React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, React Router v7, TanStack Query v5, React Hook Form, Zod, Lucide React
- **Backend & Database:** Supabase (PostgreSQL, Auth, Realtime, Storage, Row Level Security, transactional `SECURITY DEFINER` RPCs)
- **Testing & Quality:** Vitest, TypeScript (`tsc --noEmit`), `oxlint`
- **Deployment:** Vercel (frontend SPA) + Supabase (backend)

---

## Architecture Overview

- **Presentation & Pages (`src/pages/`, `src/layouts/`):** Route-level views (`LandingPage`, `DashboardPage`, `EventsPage`, `EventDetailsPage`, `DiscoverPage`, `ConnectionsPage`, `ChatPage`, `GroupsPage`, `GroupDetailPage`, `ExperiencesPage`, `PortfolioPage`, `ProfilePage`, `NotificationsPage`, `SettingsPage`).
- **Feature Modules (`src/features/`):** Self-contained domains (`auth`, `profile`, `dashboard`, `events`, `discovery`, `connections`, `chat`, `groups`, `meetup`, `experiences`, `notifications`, `settings`) owning their types, Zod schemas, services, hooks, and UI cards/dialogs.
- **Shared Primitives (`src/components/ui/`, `src/components/common/`):** Design-token-backed `Button`, `Input`, `PasswordInput`, `Dialog`, `Badge`, `Avatar`, `Skeleton`, `TagInput`, `EmptyState`, `ErrorBoundary`, `PageHeader`.
- **Database & Security (`supabase/migrations/`):** PostgreSQL schema, RLS policies, and transactional RPCs enforcing privacy, capacity, and block rules server-side.

---

## Project Folder Structure

```text
GATHR/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   └── ui/
│   ├── features/
│   │   ├── auth/
│   │   ├── chat/
│   │   ├── connections/
│   │   ├── dashboard/
│   │   ├── discovery/
│   │   ├── events/
│   │   ├── experiences/
│   │   ├── groups/
│   │   ├── meetup/
│   │   ├── notifications/
│   │   ├── profile/
│   │   └── settings/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   │   └── auth/
│   ├── types/
│   └── utils/
├── supabase/
│   └── migrations/
│       ├── 001_profiles_and_auth.sql
│       ├── 002_events_and_dashboard.sql
│       ├── 003_discovery_and_matching.sql
│       ├── 004_connections_and_safety.sql
│       ├── 005_groups_and_readiness.sql
│       ├── 006_meetup_and_arrival.sql
│       ├── 007_experiences_and_trust.sql
│       ├── 008_notifications_and_settings.sql
│       └── 009_workflow_chat_and_event_interests.sql
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.app.json
├── vercel.json
└── vite.config.ts
```

---

## Installation & Environment Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase project credentials (never commit `.env.local` or expose a `service_role` key):
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   VITE_APP_NAME=GATHR
   VITE_APP_ENV=development
   ```

3. **Run Supabase Database Migrations:**
   Execute each migration file in `supabase/migrations/` in order (`001` through `009`) inside your Supabase **SQL Editor**.

4. **Configure Supabase Auth Redirect URLs:**
   In **Supabase → Authentication → URL Configuration**, add:
   - `http://localhost:5173/onboarding` (local) / `https://your-domain.vercel.app/onboarding` (production)
   - `http://localhost:5173/reset-password` (local) / `https://your-domain.vercel.app/reset-password` (production)

---

## Development, Testing & Build Commands

```bash
# Start local development server
npm run dev

# Run TypeScript strict type check
npx tsc --noEmit

# Run linter
npm run lint

# Run automated unit tests
npm test

# Build production bundle
npm run build

# Preview production bundle locally
npm run preview
```

---

## Deployment (Vercel + Supabase)

1. Import the GitHub repository into **Vercel** (Framework Preset: `Vite`, Build Command: `npm run build`, Output Directory: `dist`).
2. Set Production Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_NAME=GATHR`
   - `VITE_APP_ENV=production`
3. `vercel.json` is included for SPA client-side route rewrites and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## Security & Privacy Considerations

- **No Service-Role Keys in Frontend:** Only the public `VITE_SUPABASE_ANON_KEY` is used client-side.
- **Database-Enforced Privacy:** Discovery, profiles, groups, meetup plans, chat, experiences, and notifications are protected by PostgreSQL Row Level Security and `SECURITY DEFINER` RPCs.
- **No Continuous GPS Tracking:** Arrival coordination is strictly self-reported.
- **No Auto-Verified Achievements:** User-uploaded certificates default to `self_reported` or `submitted_for_verification`.

---

## Current Implementation Status & Future Scope

- **Implemented:** Modules 0–9 (Foundation, Auth & Onboarding, Dashboard & Events, People Discovery & Matching, Connections & Safety, Direct Realtime Chat, Purpose-Based Groups, Meetup & Arrival Coordination, Experiences & Achievements, Notifications & Privacy Settings, and Cross-Device Responsive Optimization).
- **Future Scope:** Organiser verification dashboard for `achievements`, Edge Function for automated `auth.users` purge on approved deletion requests, and signed-URL media delivery for private-only experiences.
