"use client";

import { useEffect, useMemo, useState } from "react";
import { watchApprovedProfiles, watchAllTenures, savePools, computeWinHistory } from "@/lib/data";
import { formatWAT, tenureStartInstant } from "@/lib/utils/tenure";
import { useAuth } from "@/contexts/AuthContext";
import CandidateAvatar from "@/components/CandidateAvatar";

export default function PoolsPanel() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [tenures, setTenures] = useState([]);
  const [tenureId, setTenureId] = useState(null);
  const [search, setSearch] = useState("");
  const [poolsHOH, setPoolsHOH] = useState(new Set());
  const [poolsAsstHOH, setPoolsAsstHOH] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => {
    const u1 = watchApprovedProfiles(setProfiles);
    const u2 = watchAllTenures((list) => {
      setTenures(list);
      if (!tenureId && list.length) setTenureId(list[0].id);
    });
    return () => {
      u1();
      u2();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tenure = tenures.find((t) => t.id === tenureId);

  useEffect(() => {
    if (!tenure) return;
    setPoolsHOH(new Set(tenure.poolsHOH || []));
    setPoolsAsstHOH(new Set(tenure.poolsAsstHOH || []));
  }, [tenureId, tenure?.poolsHOH, tenure?.poolsAsstHOH]); // eslint-disable-line react-hooks/exhaustive-deps

  const winHistory = useMemo(() => computeWinHistory(tenures), [tenures]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles
      .filter((p) => !q || p.displayName?.toLowerCase().includes(q))
      .sort((a, b) => (a.displayName || "").localeCompare(b.displayName || ""));
  }, [profiles, search]);

  function toggle(set, setSet, uid) {
    const next = new Set(set);
    next.has(uid) ? next.delete(uid) : next.add(uid);
    setSet(next);
  }

  function setAll(setSet, on) {
    setSet(on ? new Set(filtered.map((p) => p.id)) : new Set());
  }

  async function save() {
    if (!tenure) return;
    setSaving(true);
    try {
      await savePools(tenure.id, [...poolsHOH], [...poolsAsstHOH], user.uid);
      setSavedAt(Date.now());
    } finally {
      setSaving(false);
    }
  }

  if (!tenures.length) return <p className="py-10 text-center text-[14.5px] text-[var(--text-soft)]">Schedule a window first.</p>;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select className="input" value={tenureId || ""} onChange={(e) => setTenureId(e.target.value)}>
          {tenures.map((t) => (
            <option key={t.id} value={t.id}>
              {formatWAT(tenureStartInstant(t.id))}
            </option>
          ))}
        </select>
        <input className="input max-w-[240px]" placeholder="Search members…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse">
          <thead>
            <tr className="text-left text-[12px] font-bold uppercase tracking-wide text-[var(--text-soft)]">
              <th className="py-2">Member</th>
              <th className="py-2 text-center">
                HOH{" "}
                <button onClick={() => setAll(setPoolsHOH, true)} className="ml-1 text-[var(--emerald)]">all</button>/
                <button onClick={() => setAll(setPoolsHOH, false)} className="text-[var(--emerald)]">none</button>
              </th>
              <th className="py-2 text-center">
                Asst. HOH{" "}
                <button onClick={() => setAll(setPoolsAsstHOH, true)} className="ml-1 text-[var(--emerald)]">all</button>/
                <button onClick={() => setAll(setPoolsAsstHOH, false)} className="text-[var(--emerald)]">none</button>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const hist = winHistory[p.id];
              const wins = (hist?.hoh.length || 0) + (hist?.asstHoh.length || 0);
              return (
                <tr key={p.id} className="border-t border-[var(--line)]">
                  <td className="py-2.5">
                    <div className="flex items-center gap-3">
                      <CandidateAvatar uid={p.id} name={p.displayName} photoDataUrl={p.photoDataUrl} size={32} />
                      <div>
                        <div className="text-[13.5px] font-semibold text-[var(--ink)]">{p.displayName}</div>
                        {wins > 0 && <div className="text-[11.5px] text-[var(--text-soft)]">{wins} previous win(s) — still eligible</div>}
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 text-center">
                    <input type="checkbox" checked={poolsHOH.has(p.id)} onChange={() => toggle(poolsHOH, setPoolsHOH, p.id)} />
                  </td>
                  <td className="py-2.5 text-center">
                    <input type="checkbox" checked={poolsAsstHOH.has(p.id)} onChange={() => toggle(poolsAsstHOH, setPoolsAsstHOH, p.id)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn btn-emerald">
          {saving ? "Saving…" : "Save pools"}
        </button>
        {savedAt && Date.now() - savedAt < 3000 && <span className="text-[13px] text-[var(--emerald)]">Saved ✓</span>}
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
