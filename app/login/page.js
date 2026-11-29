"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.push("/");
    } catch (err) {
      const code = err?.code || "";
      if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
        setError("That email and password don't match any account.");
      } else {
        setError(err?.message || "Something went wrong — please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap py-14">
      <div className="mx-auto max-w-[440px]">
        <h1 className="serif text-[32px] font-semibold text-[var(--ink)]">Welcome back</h1>
        <p className="mt-2 text-[15px] text-[var(--text-soft)]">Log in to vote or manage the portal.</p>

        <form onSubmit={onSubmit} className="card mt-8 space-y-5 p-7">
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]">Email address</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]">Password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          {error && <p className="text-[13.5px] font-medium text-rose-600">{error}</p>}

          <button type="submit" disabled={busy} className="btn btn-emerald w-full">
            {busy ? "Logging in…" : "Log in"}
          </button>

          <p className="text-center text-[13.5px] text-[var(--text-soft)]">
            New here?{" "}
            <a href="/register" className="font-semibold text-[var(--emerald)]">
              Create an account
            </a>
          </p>
        </form>
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 11px 14px;
          font-size: 14.5px;
          background: #fff;
          outline: none;
        }
        .input:focus {
          border-color: var(--emerald);
          box-shadow: 0 0 0 3px var(--emerald-soft);
        }
      `}</style>
    </div>
  );
}
