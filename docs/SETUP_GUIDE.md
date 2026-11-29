# House of Hallmark — Election Portal: Firebase console setup

This app runs entirely on Firebase's **free Spark plan** — no billing account,
no credit card, ever. It uses only **Authentication** and **Firestore**.
Cloud Storage and Cloud Functions are never touched anywhere in this
codebase (Storage now requires the paid Blaze plan too), so there's nothing
in this guide that can accidentally put you on a bill.

Follow this top to bottom, in order, the first time you set the project up.

---

## 1. Create the Firebase project

1. Go to **https://console.firebase.google.com** and click **Add project**.
2. Name it anything you like (e.g. `hoh-election-portal`). When asked about
   Google Analytics, switch it **off** — not needed here.
3. Click **Create project** and wait for it to finish.

(One Firebase term worth knowing: a **project** holds one Firestore
database and one Authentication user list. Inside a project you register a
**web app**, which is what gives you the 6 config values in step 4.)

## 2. Turn on Email/Password sign-in

1. In the left sidebar: **Build → Authentication → Get started**.
2. Under **Sign-in method**, click **Email/Password**, toggle it **Enable**, **Save**.

## 3. Create the Firestore database

1. **Build → Firestore Database → Create database**.
2. Pick a location close to your users (e.g. `eur3` for Europe/Africa) —
   **this cannot be changed later**, so choose carefully.
3. Start in **Production mode**.
4. Once it's created, open the **Rules** tab. Delete everything in the
   editor and paste in the **entire contents** of this repo's
   `firestore.rules` file. Click **Publish**.

This single rules file is the entire vote-integrity layer for the app —
nothing works correctly (and most things won't work at all) until it's
published.

## 4. Skip Storage — on purpose

**Do not click "Storage"** in the left sidebar. It will prompt you to enable
billing. This app was built specifically to avoid needing it — every photo
is compressed in the browser and stored directly inside Firestore.

## 5. Register the web app and get your config

1. Click the **gear icon → Project settings**.
2. Under **Your apps**, click the **`</>`** (web) icon.
3. Give it a nickname (e.g. "Election Portal Web"). Leave "Also set up
   Firebase Hosting" **unticked** — this app deploys on Vercel, not Firebase
   Hosting.
4. Click **Register app**. Copy the six values shown in the `firebaseConfig`
   object — you'll need all of them in the next step.

## 6. Configure the app

1. In this repo, copy `.env.local.example` to `.env.local`.
2. Fill in the six values:

   | `.env.local` key | from the Firebase config object |
   |---|---|
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
   | `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
   | `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |

3. Run it locally:
   ```bash
   npm install
   npm run dev      # http://localhost:3000
   ```

No Firebase CLI, no `firebase deploy`, no indexes to create
(`firestore.indexes.json` is intentionally empty) — everything above is
copy-paste in the console.

## 7. Register yourself and become the first admin

There's deliberately no "sign up as admin" option — admin status is granted
by hand, once, like this:

1. Open `/register` and create your own account like anyone else would
   (photo required).
2. Firebase Console → **Authentication → Users**. Find your row and copy
   the **User UID** (a long string like `k3J9x…`).
3. Firebase Console → **Firestore Database → Data → Start collection**:
   - Collection ID: `admins`
   - Document ID: **paste your UID exactly** — no spaces, no quotes
   - Add one field: name `note`, type `string`, value `first admin`. **Save.**
4. Back in the app: **log out, then log back in.** An **Admin Panel** link
   now appears in the header.
5. Go to **Admin Panel → Accounts** and approve **yourself** too, so you can
   vote as well as administer.

From here on, you manage admins from inside the app itself (Accounts →
*Make admin* / *Remove admin*) — you'll never need to touch the Firestore
console again for this.

## 8. Registering everyone else

1. Each member registers at `/register` (name, email, password, required
   photo).
2. Firebase emails them a verification link.
3. They open the site while logged in — the "Almost there" page has an
   **I've verified my email** button once they've clicked the link.
4. You approve them at **Admin Panel → Accounts**. Each row shows *Email
   verified ✓* or *Email not verified*. **Approve all N with verified
   email** does them in one click.
5. Only approved members can be added to a candidate pool, and only
   approved members can vote.

## 9. Scheduling voting windows (the part that used to go wrong)

**You never type a time anywhere.** Every window is fixed, by code, as:

> **Thursday 2:00 PM → the following Thursday 1:00 PM, Nigerian time (WAT)**

You only ever pick *which Thursday it starts on*. The exact instant is built
from that date plus a fixed `+01:00` offset — not from your computer's
clock or timezone — so it is the same regardless of where you, or anyone
voting, happens to be.

**Steps** — Admin Panel → **Voting Windows → Schedule new window(s)**:

1. Pick a Thursday from the dropdown.
2. Choose how many weeks in a row to schedule (1 for just the next window,
   or more to plan ahead).
3. Read the green/amber confirmation box — for example it should read:
   *"opens Thu, 01 Oct 2026, 2:00pm — closes Thu, 08 Oct 2026, 1:00pm"*.
4. Click **Create window(s)**.

Whether a window is open is decided purely by comparing the current time
(Google's server clock, inside the security rules) against `startAt` /
`endAt` — nothing needs to be switched on manually at 2pm or 1pm.

**Made a mistake?** Delete the window from the list and schedule it again —
you can't create two overlapping windows.

## 10. Candidate pools — no automatic exclusion

Go to **Admin Panel → Candidate Pools**, pick a window at the top, then tick
**HOH** and/or **Asst. HOH** for whoever is running that week.

- Every approved member is eligible, every single time — **past winners are
  never hidden or blocked.** Their win history shows as a small badge
  ("2 previous wins") next to their name, purely informational.
- Use the **all / none** shortcuts next to each column heading (combine
  with the search box to narrow first).
- Click **Save pools**.

## 11. Announcing winners — and why it shows up immediately now

After a window's voting period ends, it shows as **"Ended — announce
winners"** in **Admin Panel → Voting Windows**.

1. Click **Announce winners** on that window.
2. The panel tallies every vote in that window and pre-selects the leader
   in each category. If there's a tie, it says so — pick the winner
   yourself from the list.
3. Click **Announce winners** to confirm.

The winner's name and photo are written **directly onto the window's own
record** at the moment you click — not fetched separately afterwards — and
the home page is listening live for exactly this write. That combination
is what fixes the old "doesn't show up right away" bug: there's no second
request racing to catch up, and no stale cached page to wait out.

Made a mistake? **Undo announcement** reverses it.

## 12. Try it before you launch for real

1. Register and approve 2–3 test accounts.
2. Schedule a short window (even a few hours ahead) and put the test
   accounts on its candidate pools.
3. Vote from more than one account; confirm a second vote in the same
   category is rejected.
4. Once it closes, practice announcing winners and check the home page
   updates immediately.
5. **Delete** the test window when you're done.

## 13. Hosting on Vercel (free)

1. Push this repo to GitHub (already done if you're reading this from the
   repo).
2. On vercel.com → **Add New → Project**, import this repo.
3. Under **Environment Variables**, add the same six `NEXT_PUBLIC_FIREBASE_*`
   values from your `.env.local`.
4. Deploy.
5. Firebase Console → **Authentication → Settings → Authorized domains →
   Add domain** → add your `*.vercel.app` URL (and any custom domain later).

## 14. Free-tier usage to be aware of

Spark plan daily quotas: **50,000 reads · 20,000 writes**, 1 GiB stored.
This app is light on writes (one per vote, a handful per admin action).
Reads scale roughly with the number of approved members shown on the home
page per visit — comfortably supports a house of dozens of members with
thousands of visits a day. If a quota is ever hit, the app simply pauses
until it resets the next day — you are never billed on Spark.

## 15. Troubleshooting

| You see | Usually means |
|---|---|
| "Missing or insufficient permissions" everywhere | Rules weren't published — redo step 3.4 (paste the whole file, click Publish) |
| No Admin Panel link after step 7 | The `admins` document ID doesn't exactly match your UID, or you haven't logged out and back in |
| "That vote wasn't accepted" | Window just closed, you already voted in that category, your account isn't approved yet, or that candidate isn't on this window's ballot |
| Registration fails to save | Rules not published, or an unusual image file — try a plain JPG/PNG |
| Home page candidate list is empty | No candidates ticked yet for the open window — Admin Panel → Candidate Pools |
| Verification email never arrives | Check spam; use **Resend verification email** on the "Almost there" page |
