"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { watchApprovedProfiles, watchAllTenures, pickOpenTenure, pickLatestAnnounced, computeWinHistory } from "@/lib/data";
import { formatWAT } from "@/lib/utils/tenure";
import Countdown from "@/components/Countdown";
import CandidateAvatar from "@/components/CandidateAvatar";

function toDate(ts) {
  if (!ts) return null;
  return ts.toDate ? ts.toDate() : new Date(ts);
}

export default function HomePage() {
  const { user, profile } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [tenures, setTenures] = useState([]);

  useEffect(() => {
    const unsub1 = watchApprovedProfiles(setProfiles);
    // Live listener here is the fix for the old bug: the instant an
    // admin announces winners, this page updates — no refresh needed.
    const unsub2 = watchAllTenures(setTenures);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  const openTenure = useMemo(() => pickOpenTenure(tenures), [tenures]);
  const announced = useMemo(() => pickLatestAnnounced(tenures), [tenures]);
  const winHistory = useMemo(() => computeWinHistory(tenures), [tenures]);

  const poolUids = useMemo(() => {
    if (!openTenure) return new Set(profiles.map((p) => p.id));
    return new Set([...(openTenure.poolsHOH || []), ...(openTenure.poolsAsstHOH || [])]);
  }, [openTenure, profiles]);

  const visibleCandidates = profiles.filter((p) => poolUids.has(p.id));

  return (
    <div>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url(/images/team-hero.jpg)" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, rgba(14,21,18,0.92) 0%, rgba(14,21,18,0.78) 38%, rgba(14,21,18,0.42) 62%, rgba(14,21,18,0.15) 100%)",
          }}
        />
        <div className="wrap relative py-20 md:py-28">
          <div className="max-w-[640px]">
            <span className="mb-4 inline-block text-[12.5px] font-bold uppercase tracking-[0.18em] text-[var(--emerald-bright)]">
              House of Hallmark
            </span>
            <h1 className="serif text-[40px] font-semibold leading-[1.08] text-white md:text-[56px]">
              Head of House
              <br />
              <span style={{ color: "var(--emerald-bright)" }}>Election Portal</span>
            </h1>
            <p className="mt-5 max-w-[480px] text-[16px] leading-relaxed text-[#d7d2c4]">
              Every member eligible, every cycle — a transparent weekly vote for who leads the house next.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {!user ? (
                <Link href="/register" className="btn btn-emerald">
                  Log in / Create account
                </Link>
              ) : profile?.approved ? (
                <Link href="/vote" className="btn btn-emerald">
                  Cast your vote →
                </Link>
              ) : (
                <Link href="/verify" className="btn btn-emerald">
                  Finish setting up your account
                </Link>
              )}
              <a href="#about" className="btn btn-ghost-dark">
                Learn more
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Candidates ---------------- */}
      <section id="candidates" className="wrap py-16">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-2 flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.14em] text-[var(--emerald)]">
              <span className="h-[2px] w-6 bg-[var(--emerald)]" /> Meet the candidates
            </span>
            <h2 className="serif text-[30px] font-semibold text-[var(--ink)] md:text-[34px]">
              Everyone eligible this cycle
            </h2>
            <p className="mt-2 max-w-[520px] text-[14.5px] text-[var(--text-soft)]">
              Past winners included — there's no automatic exclusion. Admins curate each week's ballot;
              nobody is blocked for having served before.
            </p>
          </div>
          {openTenure && (
            <div>
              <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--text-soft)]">
                Voting ends in
              </div>
              <Countdown target={toDate(openTenure.endAt)} />
            </div>
          )}
        </div>

        {!openTenure ? (
          <p className="mt-10 rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-[14.5px] text-[var(--text-soft)]">
            There's no open voting window right now — check back soon.
          </p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCandidates.map((c) => {
              const hist = winHistory[c.id];
              const wins = (hist?.hoh.length || 0) + (hist?.asstHoh.length || 0);
              return (
                <div key={c.id} className="card flex items-center gap-4 p-5">
                  <CandidateAvatar uid={c.id} name={c.displayName} photoDataUrl={c.photoDataUrl} size={56} />
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-bold text-[var(--ink)]">{c.displayName}</div>
                    <div className="mt-0.5 text-[12.5px] text-[var(--text-soft)]">
                      {wins > 0 ? `${wins} previous win${wins > 1 ? "s" : ""}` : "Running for the first time"}
                    </div>
                  </div>
                </div>
              );
            })}
            {visibleCandidates.length === 0 && (
              <p className="col-span-full text-center text-[14.5px] text-[var(--text-soft)]">
                No candidates have been added to this week's ballot yet.
              </p>
            )}
          </div>
        )}
      </section>

      {/* ---------------- Winners banner (live) ---------------- */}
      <section id="winners" className="relative overflow-hidden bg-[var(--ink)] py-16 text-white">
        <div className="wrap relative">
          <span className="mb-3 inline-block rounded-full bg-[var(--emerald-bright)] px-4 py-1.5 text-[12.5px] font-bold uppercase tracking-wide text-[#06241a]">
            🏆 Head of House for the week
          </span>
          {!announced ? (
            <p className="mt-4 text-[15px] text-[#c9c2b4]">Winners haven't been announced yet.</p>
          ) : (
            <>
              <p className="mt-3 text-[14.5px] text-[#c9c2b4]">
                Serving {formatWAT(toDate(announced.serviceStart))} &rarr; {formatWAT(toDate(announced.serviceEnd))}
              </p>
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <WinnerCard title="Head of House" winner={announced.winners?.hoh} />
                <WinnerCard title="Assistant Head of House" winner={announced.winners?.asstHoh} />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function WinnerCard({ title, winner }) {
  if (!winner) return null;
  return (
    <div className="flex items-center gap-5 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
      <CandidateAvatar uid={winner.uid} name={winner.displayName} photoDataUrl={winner.photoDataUrl} size={72} crown />
      <div>
        <div className="text-[12.5px] font-bold uppercase tracking-wide text-[var(--emerald-bright)]">{title}</div>
        <div className="serif mt-1 text-[22px] font-semibold text-white">{winner.displayName}</div>
      </div>
    </div>
  );
}
