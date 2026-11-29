"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import AccountsPanel from "@/components/admin/AccountsPanel";
import WindowsPanel from "@/components/admin/WindowsPanel";
import PoolsPanel from "@/components/admin/PoolsPanel";
import AuditPanel from "@/components/admin/AuditPanel";

const TABS = [
  { key: "accounts", label: "Accounts", Comp: AccountsPanel },
  { key: "windows", label: "Voting Windows", Comp: WindowsPanel },
  { key: "pools", label: "Candidate Pools", Comp: PoolsPanel },
  { key: "audit", label: "Audit Log", Comp: AuditPanel },
];

export default function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const [tab, setTab] = useState("accounts");

  if (loading) return null;

  if (!user || !isAdmin) {
    return (
      <div className="wrap py-24 text-center">
        <div className="card mx-auto max-w-[460px] p-8">
          <h1 className="serif text-[24px] font-semibold text-[var(--ink)]">Admins only</h1>
          <p className="mt-3 text-[14.5px] text-[var(--text-soft)]">
            You don't have access to this page.
          </p>
          <a href="/" className="btn btn-emerald mt-6 inline-flex">
            Back to home
          </a>
        </div>
      </div>
    );
  }

  const Active = TABS.find((t) => t.key === tab).Comp;

  return (
    <div className="wrap py-10">
      <h1 className="serif text-[28px] font-semibold text-[var(--ink)]">Admin Panel</h1>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--line)] pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-[13.5px] font-bold ${
              tab === t.key ? "bg-[var(--ink)] text-white" : "bg-[var(--cream-2)] text-[var(--text-soft)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <Active />
      </div>
    </div>
  );
}
