export default function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-[var(--ink)] text-[#c9c2b4]">
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{
          background: "linear-gradient(90deg, transparent, var(--emerald-bright), transparent)",
        }}
      />
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-10 px-6 pb-10 pt-14 sm:grid-cols-2 md:px-14 lg:grid-cols-4">
        <div>
          <span className="flex items-center gap-3">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold text-white"
              style={{
                background:
                  "conic-gradient(from 210deg, #0e1512 0deg, #2f9e73 140deg, #1b4d3e 230deg, #0e1512 360deg)",
              }}
            >
              HOH
            </span>
            <b className="text-[14.5px] font-extrabold text-white">HOUSE OF HALLMARK</b>
          </span>
          <p className="mt-4 max-w-[280px] text-sm leading-relaxed text-[#9c9486]">
            A transparent, weekly leadership election for the house — every member
            eligible, every week, every vote counted in the open.
          </p>
          <div className="mt-5 flex gap-2.5">
            {["ig", "x", "yt", "wa"].map((s) => (
              <span
                key={s}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#39322a] text-[12px] uppercase text-[#c9c2b4]"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#7d7667]">
            Election
          </h4>
          <ul className="space-y-3 text-[14.5px]">
            <li><a className="text-[#c9c2b4] hover:text-white" href="/#candidates">Candidates</a></li>
            <li><a className="text-[#c9c2b4] hover:text-white" href="/vote">Cast your vote</a></li>
            <li><a className="text-[#c9c2b4] hover:text-white" href="/#winners">Past winners</a></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#7d7667]">
            Account
          </h4>
          <ul className="space-y-3 text-[14.5px]">
            <li><a className="text-[#c9c2b4] hover:text-white" href="/register">Create account</a></li>
            <li><a className="text-[#c9c2b4] hover:text-white" href="/login">Log in</a></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#7d7667]">
            Rules
          </h4>
          <ul className="space-y-3 text-[14.5px]">
            <li className="text-[#c9c2b4]">Every member eligible, every cycle</li>
            <li className="text-[#c9c2b4]">One vote per category, per window</li>
            <li className="text-[#c9c2b4]">Thu 2pm &rarr; Thu 1pm, weekly</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 border-t border-[#2a241c] px-6 py-6 text-[13px] text-[#7d7667] sm:flex-row sm:justify-between md:px-14">
        <span>&copy; {new Date().getFullYear()} House of Hallmark Election Portal</span>
        <span>Built for transparent, weekly leadership elections</span>
      </div>
    </footer>
  );
}
