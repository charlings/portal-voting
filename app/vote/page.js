"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  watchApprovedProfiles,
  watchAllTenures,
  pickOpenTenure,
  computeWinHistory,
  myVoteFor,
  castVote,
} from "@/lib/data";
import CandidateAvatar from "@/components/CandidateAvatar";
import Countdown from "@/components/Countdown";

const CATEGORIES = [
  { key: "hoh", label: "Head of House" },
  { key: "asstHoh", label: "Assistant HOH" },
];

function toDate(ts) {
  if (!ts) return null;
  return ts.toDate ? ts.toDate() : new Date(ts);
}

export default function VotePage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [tenures, setTenures] = useState([]);
  const [category, setCategory] = useState("hoh");
  const [myVotes, setMyVotes] = useState({ hoh: null, asstHoh: null });
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const unsub1 = watchApprovedProfiles(setProfiles);
    const unsub2 = watchAllTenures(setTenures);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  const openTenure = useMemo(() => pickOpenTenure(tenures), [tenures]);
  const winHistory = useMemo(() => computeWinHistory(tenures), [tenures]);

  useEffect(() => {
    if (!user || !openTenure) return;
    (async () => {
      const [h, a] = await Promise.all([
        myVoteFor(user.uid, openTenure.id, "hoh"),
        myVoteFor(user.uid, openTenure.id, "asstHoh"),
      ]);
      setMyVotes({ hoh: h, asstHoh: a });
    })();
  }, [user, openTenure]);

  if (loading) return null;

  if (!user) {
    return <StatusCard title="Log in to vote" body="You need an account to take part in the election." cta={{ href: "/login", label: "Log in" }} />;
  }
  if (!profile?.approved) {
    return (
      <StatusCard
        title="Your account isn't approved yet"
        body="An admin needs to approve your account before you can vote."
        cta={{ href: "/verify", label: "Check verification status" }}
      />
    );
  }
  if (!openTenure) {
    return <StatusCard title="Voting isn't open right now" body="Check back when the next window opens." cta={{ href: "/", label: "Back to home" }} />;
  }

  const poolForCategory = category === "hoh" ? openTenure.poolsHOH || [] : openTenure.poolsAsstHOH || [];
  const candidates = profiles.filter((p) => poolForCategory.includes(p.id));
  const alreadyVoted = myVotes[category];
  const selected = alreadyVoted ? alreadyVoted.candidateUid : picked;

  async function submit() {
    if (!picked) return;
    setBusy(true);
    setError("");
    try {
      await castVote({ uid: user.uid, tenureId: openTenure.id, category, candidateUid: picked });
      setMyVotes((v) => ({ ...v, [category]: { candidateUid: picked } }));
      setDone(true);
      setTimeout(() => setDone(false), 2400);
    } catch (err) {
      setError(err?.message?.includes("permission") ? "That vote wasn't accepted — the window may have just closed." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pb-28">
      <div className="wrap pt-8">
        <button onClick={() => router.push("/")} className="text-[13.5px] font-semibold text-[var(--text-soft)] hover:text-[var(--ink)]">
          ← Back
        </button>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="serif text-[28px] font-semibold text-[var(--ink)]">Cast your vote</h1>
          <Countdown target={toDate(openTenure.endAt)} />
        </div>

        <div className="mt-6 flex gap-2 rounded-full bg-[var(--cream-2)] p-1.5">
          {CATEGORIES.map((c, i) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`flex-1 rounded-full px-4 py-2.5 text-[13.5px] font-bold transition ${
                category === c.key ? "bg-[var(--ink)] text-white shadow-sm" : "text-[var(--text-soft)]"
              }`}
            >
              {i + 1}. {c.label}
              {myVotes[c.key] && <span className="ml-1.5">✓</span>}
            </button>
          ))}
        </div>

        {alreadyVoted && (
          <div className="mt-6 rounded-xl bg-[var(--emerald-soft)] p-4 text-[14px] font-semibold text-[var(--emerald-2)]">
            You've already voted in this category — thanks for taking part.
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {candidates.map((c) => {
            const isSelected = selected === c.id;
            const hist = winHistory[c.id];
            const wins = (hist?.hoh.length || 0) + (hist?.asstHoh.length || 0);
            return (
              <button
                key={c.id}
                disabled={!!alreadyVoted}
                onClick={() => setPicked(c.id)}
                className={`card relative flex flex-col items-center gap-3 p-5 text-center transition ${
                  isSelected ? "ring-2 ring-[var(--emerald)]" : "hover:border-[var(--emerald)]"
                } ${alreadyVoted ? "cursor-default opacity-80" : "cursor-pointer"}`}
              >
                {isSelected && (
                  <span className="absolute right-3 top-3 rounded-full bg-[var(--emerald)] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                    Your pick
                  </span>
                )}
                <CandidateAvatar uid={c.id} name={c.displayName} photoDataUrl={c.photoDataUrl} size={64} />
                <div>
                  <div className="text-[14.5px] font-bold text-[var(--ink)]">{c.displayName}</div>
                  <div className="mt-0.5 text-[12px] text-[var(--text-soft)]">
                    {wins > 0 ? `${wins} previous win${wins > 1 ? "s" : ""}` : "First time running"}
                  </div>
                </div>
                <span
                  className={`mt-1 h-4 w-4 rounded-full border-2 ${
                    isSelected ? "border-[var(--emerald)] bg-[var(--emerald)]" : "border-[var(--line)]"
                  }`}
                />
              </button>
            );
          })}
          {candidates.length === 0 && (
            <p className="col-span-full text-center text-[14.5px] text-[var(--text-soft)]">
              No candidates on this week's {category === "hoh" ? "Head of House" : "Assistant HOH"} ballot.
            </p>
          )}
        </div>

        {error && <p className="mt-4 text-[13.5px] font-medium text-rose-600">{error}</p>}
      </div>

      {!alreadyVoted && candidates.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-white/95 backdrop-blur">
          <div className="wrap flex items-center justify-between py-4">
            <span className="text-[14px] text-[var(--text-soft)]">
              {picked ? (
                <>
                  Voting for <b className="text-[var(--ink)]">{profiles.find((p) => p.id === picked)?.displayName}</b>
                </>
              ) : (
                "Select a candidate above"
              )}
            </span>
            <button onClick={submit} disabled={!picked || busy} className="btn btn-emerald">
              {busy ? "Submitting…" : done ? "Vote recorded ✓" : "Submit vote →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusCard({ title, body, cta }) {
  return (
    <div className="wrap py-24 text-center">
      <div className="card mx-auto max-w-[460px] p-8">
        <h1 className="serif text-[24px] font-semibold text-[var(--ink)]">{title}</h1>
        <p className="mt-3 text-[14.5px] text-[var(--text-soft)]">{body}</p>
        <a href={cta.href} className="btn btn-emerald mt-6 inline-flex">
          {cta.label}
        </a>
      </div>
    </div>
  );
}
