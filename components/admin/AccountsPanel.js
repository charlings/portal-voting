"use client";

import { useEffect, useMemo, useState } from "react";
import { watchAllUsers, watchAllAdmins, approveUser, unapproveUser, setAdmin } from "@/lib/data";
import { useAuth } from "@/contexts/AuthContext";
import CandidateAvatar from "@/components/CandidateAvatar";

export default function AccountsPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState(new Set());
  const [search, setSearch] = useState("");
  const [busyUid, setBusyUid] = useState(null);

  useEffect(() => {
    const u1 = watchAllUsers(setUsers);
    const u2 = watchAllAdmins(setAdmins);
    return () => {
      u1();
      u2();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => !q || u.displayName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))
      .sort((a, b) => (a.displayName || "").localeCompare(b.displayName || ""));
  }, [users, search]);

  const verifiedUnapproved = filtered.filter((u) => !u.approved && u.emailVerifiedCopy);

  async function bulkApprove() {
    setBusyUid("__bulk__");
    try {
      for (const u of verifiedUnapproved) await approveUser(u.id, user.uid);
    } finally {
      setBusyUid(null);
    }
  }

  async function toggleApprove(u) {
    setBusyUid(u.id);
    try {
      if (u.approved) await unapproveUser(u.id, user.uid);
      else await approveUser(u.id, user.uid);
    } finally {
      setBusyUid(null);
    }
  }

  async function toggleAdmin(u) {
    setBusyUid(u.id);
    try {
      await setAdmin(u.id, !admins.has(u.id), user.uid);
    } finally {
      setBusyUid(null);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          className="input max-w-[280px]"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {verifiedUnapproved.length > 0 && (
          <button onClick={bulkApprove} disabled={busyUid === "__bulk__"} className="btn btn-emerald btn-sm">
            Approve all {verifiedUnapproved.length} with verified email
          </button>
        )}
      </div>

      <div className="mt-5 space-y-2">
        {filtered.map((u) => (
          <div key={u.id} className="card flex flex-wrap items-center gap-4 p-4">
            <CandidateAvatar uid={u.id} name={u.displayName} photoDataUrl={u.photoDataUrl} size={44} />
            <div className="min-w-[160px] flex-1">
              <div className="text-[14.5px] font-bold text-[var(--ink)]">{u.displayName}</div>
              <div className="text-[12.5px] text-[var(--text-soft)]">{u.email}</div>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                u.emailVerifiedCopy ? "bg-[var(--emerald-soft)] text-[var(--emerald-2)]" : "bg-amber-100 text-amber-700"
              }`}
            >
              {u.emailVerifiedCopy ? "Email verified ✓" : "Email not verified"}
            </span>

            {admins.has(u.id) && (
              <span className="rounded-full bg-[var(--ink)] px-2.5 py-1 text-[11.5px] font-bold text-white">Admin</span>
            )}

            <div className="ml-auto flex gap-2">
              <button
                onClick={() => toggleApprove(u)}
                disabled={busyUid === u.id}
                className={`btn btn-sm ${u.approved ? "btn-line" : "btn-emerald"}`}
              >
                {u.approved ? "Unapprove" : "Approve"}
              </button>
              <button onClick={() => toggleAdmin(u)} disabled={busyUid === u.id} className="btn btn-line btn-sm">
                {admins.has(u.id) ? "Remove admin" : "Make admin"}
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="py-10 text-center text-[14.5px] text-[var(--text-soft)]">No accounts match.</p>}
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
