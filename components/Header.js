"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/#candidates", label: "Candidates" },
  { href: "/#about", label: "About" },
];

export default function Header() {
  const pathname = usePathname();
  const { user, profile, isAdmin, loading } = useAuth();

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--line)] bg-[rgba(251,249,243,0.92)] px-6 py-4 backdrop-blur md:px-14">
      <Link href="/" className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-md"
          style={{
            background:
              "conic-gradient(from 210deg, #0e1512 0deg, #2f9e73 140deg, #1b4d3e 230deg, #0e1512 360deg)",
          }}
        >
          HOH
        </span>
        <span className="leading-tight">
          <b className="block text-[14.5px] font-extrabold tracking-wide text-[var(--ink)]">
            HOUSE OF HALLMARK
          </b>
          <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--emerald)]">
            Election Portal
          </span>
        </span>
      </Link>

      <nav className="hidden items-center gap-10 md:flex">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`border-b-2 pb-1 text-[14.5px] font-semibold ${
              pathname === n.href
                ? "border-[var(--emerald)] text-[var(--ink)]"
                : "border-transparent text-[var(--text-soft)] hover:text-[var(--ink)]"
            }`}
          >
            {n.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        {loading ? null : user ? (
          <>
            {isAdmin && (
              <Link href="/admin" className="btn btn-line btn-sm hidden sm:inline-flex">
                Admin Panel
              </Link>
            )}
            <Link href="/vote" className="btn btn-emerald btn-sm">
              {profile?.approved ? "Cast your vote" : "My account"}
            </Link>
            <button
              onClick={() => signOut(auth)}
              className="text-[13.5px] font-semibold text-[var(--text-soft)] hover:text-[var(--ink)]"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="btn btn-line btn-sm">
              Log in
            </Link>
            <Link href="/register" className="btn btn-emerald btn-sm">
              Create account
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
