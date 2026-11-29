"use client";

import { useEffect, useState } from "react";

export default function Countdown({ target }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    function tick() {
      const ms = Math.max(0, target.getTime() - Date.now());
      const s = Math.floor(ms / 1000);
      setLeft({
        days: Math.floor(s / 86400),
        hours: Math.floor((s % 86400) / 3600),
        minutes: Math.floor((s % 3600) / 60),
        seconds: s % 60,
      });
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (!left) return null;

  const units = [
    ["Days", left.days],
    ["Hours", left.hours],
    ["Minutes", left.minutes],
    ["Seconds", left.seconds],
  ];

  return (
    <div className="flex gap-3">
      {units.map(([label, val]) => (
        <div key={label} className="rounded-xl bg-white px-4 py-2.5 text-center shadow-sm">
          <div className="serif text-[20px] font-semibold leading-none text-[var(--ink)]">
            {String(val).padStart(2, "0")}
          </div>
          <div className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--text-soft)]">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
