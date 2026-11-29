"use client";

import { useEffect, useState } from "react";
import { watchAuditLog } from "@/lib/data";

function toDate(ts) {
  return ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
}

export default function AuditPanel() {
  const [log, setLog] = useState([]);

  useEffect(() => watchAuditLog(setLog), []);

  return (
    <div className="space-y-2">
      {log.map((e) => (
        <div key={e.id} className="card flex flex-wrap items-center gap-3 p-3.5 text-[13.5px]">
          <span className="rounded-full bg-[var(--cream-2)] px-2.5 py-1 font-bold text-[var(--ink)]">{e.action}</span>
          <span className="text-[var(--text-soft)]">{JSON.stringify(e.details)}</span>
          <span className="ml-auto text-[12px] text-[var(--text-soft)]">{toDate(e.at)?.toLocaleString() || "…"}</span>
        </div>
      ))}
      {log.length === 0 && <p className="py-10 text-center text-[14.5px] text-[var(--text-soft)]">No admin actions yet.</p>}
    </div>
  );
}
