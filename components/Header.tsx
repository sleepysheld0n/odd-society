import Link from "next/link";
import MemberBadge from "@/components/MemberBadge";
import ProfileLink from "@/components/ProfileLink";
import { pill } from "@/lib/ui";

const LINKS = ["Missions", "Departments", "Archive"];

function Globe() {
  return (
    <svg width="56" height="30" viewBox="0 0 56 30" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <ellipse cx="28" cy="15" rx="26" ry="13" />
      <ellipse cx="28" cy="15" rx="12" ry="13" />
      <path d="M2 15h52M6 7h44M6 23h44" />
    </svg>
  );
}

export default function Header() {
  return (
    <header className="border-b-[3px] border-ink bg-paper/95">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 lg:px-6">
        <Link href="/" className="flex items-center gap-5">
          <div className="font-sans text-3xl font-black leading-[0.85] tracking-tight">
            <div className="flex items-center gap-2">ODD <Globe /></div>
            <div>SOCIETY<span className="align-top text-xs">®</span></div>
          </div>
        </Link>

        <div className="hidden h-12 w-px bg-ink md:block" />
        <p className="hidden max-w-[11rem] font-mono text-xs leading-snug md:block">
          An organisation for the unnecessarily curious.
        </p>

        <nav className="ml-auto flex flex-wrap items-center gap-3">
          {LINKS.map((l) => (
            <a key={l} href="#" className={pill}>{l}</a>
          ))}
          <ProfileLink />
          <button aria-label="Notifications" className="relative rounded-lg p-1.5 hover:bg-lime">
            <svg width="30" height="24" viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="2" y="3" width="26" height="18" rx="2" />
              <path d="M2 5l13 9 13-9" />
            </svg>
            {/* placeholder count until notifications exist */}
            <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-reject font-mono text-[10px] font-bold text-paper">
              3
            </span>
          </button>
          <MemberBadge />
        </nav>
      </div>
    </header>
  );
}