"use client";

import { useEffect, useMemo, useState } from "react";
import { watchApprovedProfiles, watchAllTenures, scheduleWindows, deleteWindow, tallyVotes, announceWinners, undoAnnouncement } from "@/lib/data";
import { upcomingThursdays, formatWAT, tenureStatus, tenureStartInstant, tenureEndInstant } from "@/lib/utils/tenure";
import { useAuth } from "@/contexts/AuthContext";
import CandidateAvatar from "@/components/CandidateAvatar";

const STATUS_STYLE = {
  upcoming: "bg-slate-100 text-slate-600",
  open: "bg-[var(--emerald-soft)] text-[var(--emerald-2)]",
  closed: "bg-amber-100 text-amber-700",
  announced: "bg-[var(--ink)] text-white",
};
const STATUS_LABEL = {
  upcoming: "Upcoming",
  open: "Voting open",
  closed: "Ended — announce winners",
  announced: "Announced",
};

function toDate(ts) {
  return ts?.toDate ? ts.toDate() : new Date(ts);
}

export default function WindowsPanel() {
  const { user } = useAuth();
  const [tenures, setTenures] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [expanded, setExpanded] = useState(null);

  const [firstThursday, setFirstThursday] = useState(upcomingThursdays(1)[0]);
  const [count, setCount] = useState(1);
  const [carry, setCarry] = useState(true);
  const [schedErr, setSchedErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const u1 = watchAllTenures(setTenures);
    const u2 = watchApprovedProfiles(setProfiles);
    return () => {
      u1();
      u2();
    };
  }, []);

  const profileMap = useMemo(() => Object.fromEntries(profiles.map((p) => [p.id, p])), [profiles]);
  const options = upcomingThursdays(16);
  const latestTenureId = tenures[0]?.id;

  async function onSchedule(e) {
    e.preventDefault();
    setSchedErr("");
    setBusy(true);
    try {
      await scheduleWindows({
        firstThursday,
        count: Number(count),
        carryPoolsFrom: carry ? latestTenureId : null,
        adminUid: user.uid,
      });
    } catch (err) {
      setSchedErr(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={onSchedule} className="card space-y-4 p-5">
        <h3 className="text-[14.5px] font-bold text-[var(--ink)]">Schedule new window(s)</h3>
        <p className="text-[13px] text-[var(--text-soft)]">
          Every window runs Thursday 2:00pm &rarr; the following Thursday 1:00pm, Nigerian time — fixed, you only pick which Thursday.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-[var(--ink)]">First window starts on</span>
            <select className="input w-full" value={firstThursday} onChange={(e) => setFirstThursday(e.target.value)}>
              {options.map((d) => (
                <option key={d} value={d}>
                  {formatWAT(tenureStartInstant(d))}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-[var(--ink)]">How many weeks in a row?</span>
            <input className="input w-full" type="number" min={1} max={12} value={count} onChange={(e) => setCount(e.target.value)} />
          </label>
          <label className="flex items-end gap-2 pb-2.5">
            <input type="checkbox" checked={carry} onChange={(e) => setCarry(e.target.checked)} />
            <span className="text-[13px] text-[var(--text-soft)]">Carry over current candidate pools</span>
          </label>
        </div>

        <div className="rounded-lg border border-[var(--line)] bg-[var(--cream-2)] p-3 text-[13px] text-[var(--text)]">
          <b>Check this before you save:</b> opens {formatWAT(tenureStartInstant(firstThursday))} — closes{" "}
          {formatWAT(tenureEndInstant(firstThursday))}
          {Number(count) > 1 && ` (and ${Number(count) - 1} more week${Number(count) > 2 ? "s" : ""} after that)`}.
        </div>

        {schedErr && <p className="text-[13.5px] font-medium text-rose-600">{schedErr}</p>}
        <button type="submit" disabled={busy} className="btn btn-emerald">
          Create window{Number(count) > 1 ? "s" : ""}
        </button>
      </form>

      <h3 className="mb-3 mt-8 text-[14.5px] font-bold text-[var(--ink)]">All windows</h3>
      <div className="space-y-3">
        {tenures.map((t) => {
          const status = tenureStatus(t);
          return (
            <div key={t.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-[11.5px] font-bold ${STATUS_STYLE[status]}`}>
                  {STATUS_LABEL[status]}
                </span>
                <span className="text-[14px] font-semibold text-[var(--ink)]">
                  {formatWAT(toDate(t.startAt))} &rarr; {formatWAT(toDate(t.endAt))}
                </span>
                <div className="ml-auto flex gap-2">
                  {status === "closed" && (
                    <button onClick={() => setExpanded(expanded === t.id ? null : t.id)} className="btn btn-emerald btn-sm">
                      {expanded === t.id ? "Close" : "Announce winners"}
                    </button>
                  )}
                  {status === "announced" && (
                    <button onClick={() => undoAnnouncement(t.id, user.uid)} className="btn btn-line btn-sm">
                      Undo announcement
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm("Delete this window? Its votes will no longer count toward anything.")) {
                        deleteWindow(t.id, user.uid);
                      }
                    }}
                    className="btn btn-line btn-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {status === "announced" && (
                <div className="mt-4 flex flex-wrap gap-6 border-t border-[var(--line)] pt-4">
                  <WinnerChip label="Head of House" winner={t.winners?.hoh} />
                  <WinnerChip label="Assistant HOH" winner={t.winners?.asstHoh} />
                </div>
              )}

              {expanded === t.id && (
                <AnnounceForm tenure={t} profileMap={profileMap} onDone={() => setExpanded(null)} adminUid={user.uid} />
              )}
            </div>
          );
        })}
        {tenures.length === 0 && <p className="py-10 text-center text-[14.5px] text-[var(--text-soft)]">No windows yet.</p>}
      </div>

      <style jsx>{`
        .input {
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 9px 12px;
          font-size: 13.5px;
          background: #fff;
          outline: none;
        }
      `}</style>
    </div>
  );
}

function WinnerChip({ label, winner }) {
  if (!winner) return null;
  return (
    <div className="flex items-center gap-3">
      <CandidateAvatar uid={winner.uid} name={winner.displayName} photoDataUrl={winner.photoDataUrl} size={40} />
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-soft)]">{label}</div>
        <div className="text-[14px] font-bold text-[var(--ink)]">{winner.displayName}</div>
      </div>
    </div>
  );
}

function AnnounceForm({ tenure, profileMap, onDone, adminUid }) {
  const [tally, setTally] = useState(null);
  const [hohUid, setHohUid] = useState("");
  const [asstUid, setAsstUid] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const t = await tallyVotes(tenure.id);
      setTally(t);
      setHohUid(t.hoh[0]?.uid || "");
      setAsstUid(t.asstHoh[0]?.uid || "");
    })();
  }, [tenure.id]);

  if (!tally) return <p className="mt-4 text-[13.5px] text-[var(--text-soft)]">Tallying votes…</p>;

  const hohTie = tally.hoh.length > 1 && tally.hoh[0].votes === tally.hoh[1].votes;
  const asstTie = tally.asstHoh.length > 1 && tally.asstHoh[0].votes === tally.asstHoh[1].votes;

  async function confirm_() {
    if (!hohUid || !asstUid) return setErr("Pick a winner for both categories.");
    setBusy(true);
    setErr("");
    try {
      await announceWinners({ tenureId: tenure.id, hohUid, asstHohUid: asstUid, adminUid });
      onDone();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-4 border-t border-[var(--line)] pt-4">
      <TallyPicker title="Head of House" rows={tally.hoh} profileMap={profileMap} value={hohUid} onChange={setHohUid} tie={hohTie} />
      <TallyPicker title="Assistant HOH" rows={tally.asstHoh} profileMap={profileMap} value={asstUid} onChange={setAsstUid} tie={asstTie} />
      <p className="text-[13px] text-[var(--text-soft)]">{tally.total} total vote(s) counted.</p>
      {err && <p className="text-[13.5px] font-medium text-rose-600">{err}</p>}
      <button onClick={confirm_} disabled={busy} className="btn btn-emerald">
        Announce winners
      </button>
    </div>
  );
}

function TallyPicker({ title, rows, profileMap, value, onChange, tie }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-[13px] font-bold text-[var(--ink)]">{title}</span>
        {tie && <span className="text-[12px] font-semibold text-rose-600">Tie — pick who wins</span>}
      </div>
      <div className="space-y-1.5">
        {rows.length === 0 && <p className="text-[13px] text-[var(--text-soft)]">No votes cast.</p>}
        {rows.map((r) => (
          <label key={r.uid} className="flex items-center gap-3 rounded-lg border border-[var(--line)] p-2.5">
            <input type="radio" checked={value === r.uid} onChange={() => onChange(r.uid)} />
            <span className="text-[13.5px] font-semibold text-[var(--ink)]">
              {profileMap[r.uid]?.displayName || r.uid}
            </span>
            <span className="ml-auto text-[13px] text-[var(--text-soft)]">{r.votes} vote(s)</span>
          </label>
        ))}
      </div>
    </div>
  );
}
