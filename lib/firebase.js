"use client";

// Client-side Firebase init. Auth + Firestore only — this app runs
// entirely on the free Spark plan, so Cloud Storage and Cloud
// Functions are deliberately never imported anywhere in this project.
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Guarded on purpose: this module is evaluated during `next build`'s
// prerender pass even though every page here is client-only, so a build
// run with no .env.local (or a fresh checkout before Firebase is wired
// up) must not crash the whole build. With real config — always present
// in Vercel's env vars — this behaves exactly like a normal Firebase init.
const hasConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const app = hasConfig ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

if (!hasConfig && typeof window !== "undefined") {
  // eslint-disable-next-line no-console
  console.warn(
    "Firebase isn't configured (missing NEXT_PUBLIC_FIREBASE_* env vars) — the app will not be able to sign in or read data until .env.local / your host's environment variables are set."
  );
}
