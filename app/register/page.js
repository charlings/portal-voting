"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { fileToSquareDataUrl, approxDataUrlKB } from "@/lib/utils/image";
import { likelyEmailTypo, isValidEmailShape } from "@/lib/utils/validators";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [photoDataUrl, setPhotoDataUrl] = useState(null);
  const [photoKB, setPhotoKB] = useState(0);
  const [typoSuggestion, setTypoSuggestion] = useState(null);
  const [confirmTypo, setConfirmTypo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => {
      const value = e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
      if (key === "email") {
        setTypoSuggestion(likelyEmailTypo(value));
        setConfirmTypo(false);
      }
    };
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const url = await fileToSquareDataUrl(file);
      setPhotoDataUrl(url);
      setPhotoKB(approxDataUrlKB(url));
    } catch (err) {
      setError(err.message);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) return setError("Please enter your name.");
    if (!isValidEmailShape(form.email)) return setError("That doesn't look like a valid email address.");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    if (!photoDataUrl) return setError("A profile photo is required.");
    if (typoSuggestion && !confirmTypo) {
      return setError(`Did you mean ${typoSuggestion}? Tick the box below if ${form.email.split("@")[1]} is correct.`);
    }

    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
      await updateProfile(cred.user, { displayName: form.name.trim() });
      await sendEmailVerification(cred.user);

      await setDoc(doc(db, "users", cred.user.uid), {
        displayName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        photoDataUrl,
        approved: false,
        emailVerifiedCopy: false,
        createdAt: serverTimestamp(),
      });

      router.push("/verify");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap py-14">
      <div className="mx-auto max-w-[520px]">
        <h1 className="serif text-[32px] font-semibold text-[var(--ink)]">Create your account</h1>
        <p className="mt-2 text-[15px] text-[var(--text-soft)]">
          Register once — you'll be approved by an admin before you can vote.
        </p>

        <form onSubmit={onSubmit} className="card mt-8 space-y-5 p-7">
          <Field label="Full name">
            <input
              className="input"
              value={form.name}
              onChange={set("name")}
              placeholder="Jane Doe"
              autoComplete="name"
            />
          </Field>

          <Field label="Email address">
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="you@example.com"
              autoComplete="email"
            />
            {typoSuggestion && (
              <label className="mt-2 flex items-start gap-2 text-[13px] text-[var(--text-soft)]">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={confirmTypo}
                  onChange={(e) => setConfirmTypo(e.target.checked)}
                />
                Did you mean <b>&nbsp;{typoSuggestion}</b>? Tick this if {form.email.split("@")[1]} is correct as typed.
              </label>
            )}
          </Field>

          <Field label="Phone (optional)">
            <input
              className="input"
              value={form.phone}
              onChange={set("phone")}
              placeholder="+234..."
              autoComplete="tel"
            />
          </Field>

          <Field label="Password">
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={set("password")}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </Field>

          <Field label="Profile photo (required)">
            <div className="flex items-center gap-4">
              <div
                className="avatar h-16 w-16 flex-shrink-0 border border-[var(--line)]"
                style={photoDataUrl ? { backgroundImage: `url(${photoDataUrl})` } : {}}
              >
                {!photoDataUrl && <span className="text-xs text-[var(--text-soft)]">No photo</span>}
              </div>
              <div>
                <input type="file" accept="image/*" onChange={onPhoto} className="text-[13.5px]" />
                {photoDataUrl && (
                  <p className="mt-1 text-[12px] text-[var(--text-soft)]">
                    Cropped to a square, ~{photoKB}KB — stored with your account.
                  </p>
                )}
              </div>
            </div>
          </Field>

          {error && <p className="text-[13.5px] font-medium text-rose-600">{error}</p>}

          <button type="submit" disabled={busy} className="btn btn-emerald w-full">
            {busy ? "Creating account…" : "Create account"}
          </button>

          <p className="text-center text-[13.5px] text-[var(--text-soft)]">
            Already have an account?{" "}
            <a href="/login" className="font-semibold text-[var(--emerald)]">
              Log in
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

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]">{label}</span>
      {children}
    </label>
  );
}

function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code.includes("email-already-in-use")) return "An account with that email already exists — try logging in instead.";
  if (code.includes("weak-password")) return "That password is too weak — use at least 6 characters.";
  if (code.includes("invalid-email")) return "That email address isn't valid.";
  return err?.message || "Something went wrong — please try again.";
}
