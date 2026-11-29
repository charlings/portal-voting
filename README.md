# House of Hallmark — Election Portal

A weekly Head of House / Assistant HOH election portal. Every approved
member is eligible every cycle — there's no automatic past-winner
exclusion; admins curate each week's ballot by hand.

- **Stack:** Next.js (App Router) + Tailwind CSS + Firebase (Auth + Firestore)
- **Hosting:** Vercel (free Hobby plan)
- **Firebase plan:** Spark (free) — no Cloud Storage, no Cloud Functions,
  vote integrity enforced entirely by `firestore.rules`

## Getting started

See **[`docs/SETUP_GUIDE.md`](./docs/SETUP_GUIDE.md)** for the full,
step-by-step Firebase console walkthrough — start there before running
anything locally.

Quick reference once Firebase is configured:

```bash
npm install
cp .env.local.example .env.local   # fill in your Firebase web app config
npm run dev                        # http://localhost:3000
```

## How it works, briefly

- **Accounts** register with a required profile photo (cropped to a square
  and stored as a compressed data URL directly in Firestore — no Storage
  bucket needed) and are approved by an admin before they can vote.
- **Voting windows** ("tenures") run a fixed Thursday 2:00pm → following
  Thursday 1:00pm (Africa/Lagos time), built from a date plus a fixed
  UTC+1 offset so the schedule never drifts with anyone's local clock.
- **Candidate pools** are admin-curated per window, per category (Head of
  House / Assistant HOH) — every approved member is eligible every time.
- **Votes** are write-once documents keyed by
  `${voterUid}_${tenureId}_${category}`, so Firestore itself (via `create`
  never overwriting an existing document) guarantees one vote per person,
  per category, per window.
- **Announcing winners** is a single admin action that tallies votes and
  writes the winner's name and photo directly onto the window's own
  document — the home page listens live, so the result appears immediately.

## Project structure

```
app/            routes (home, register, login, verify, vote, admin)
components/     shared + admin UI components
contexts/       auth/session context
lib/            firebase client, Firestore data helpers, utilities
firestore.rules the entire vote-integrity / access-control layer
docs/           setup guide
```
