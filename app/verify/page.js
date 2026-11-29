"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";

export default function VerifyPage() {
  const router = useRouter();
  const { user, profile, resendVerification } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  if (!user) {
    return (
      <div className="wrap py-20 text-center">
        <p className="text-[15px] text-[var(--text-soft)]">
          You need to be logged in to see this page.{" "}
          <a href="/login" className="font-semibold text-[var(--emerald)]">
            Log in
          </a>
        </p>
      </div>
    );
  }

  async function checkVerified() {
    setBusy(true);
    setMsg("");
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        await updateDoc(doc(db, "users", user.uid), { emailVerifiedCopy: true });
        setMsg("Verified! An admin will approve your account shortly.");
      } else {
        setMsg("Still not verified — check your inbox (and spam folder) for the link.");
      }
    } catch (err) {
      setMsg(err.message || "Couldn't check right now — try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setMsg("");
    try {
      await resendVerification();
      setMsg("Verification email sent again.");
    } catch (err) {
      setMsg(err.message || "Couldn't resend right now — try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap py-20">
      <div className="card mx-auto max-w-[520px] p-8 text-center">
        <h1 className="serif text-[26px] font-semibold text-[var(--ink)]">Almost there</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-soft)]">
          We sent a verification link to <b className="text-[var(--ink)]">{user.email}</b>. Click it, then
          come back here.
        </p>

        {profile?.approved ? (
          <div className="mt-6 rounded-xl bg-[var(--emerald-soft)] p-4 text-[14.5px] font-semibold text-[var(--emerald-2)]">
            Your account is approved — you're all set.
          </div>
        ) : (
          <p className="mt-2 text-[13.5px] text-[var(--text-soft)]">
            After verifying, an admin still needs to approve your account before you can vote.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button onClick={checkVerified} disabled={busy} className="btn btn-emerald">
            I've verified my email
          </button>
          <button onClick={resend} disabled={busy} className="btn btn-line">
            Resend verification email
          </button>
        </div>

        {msg && <p className="mt-4 text-[13.5px] text-[var(--text-soft)]">{msg}</p>}

        <button
          onClick={() => router.push("/")}
          className="mt-6 text-[13.5px] font-semibold text-[var(--emerald)]"
        >
          Back to home
        </button>
      </div>
    </div>
  );
}
