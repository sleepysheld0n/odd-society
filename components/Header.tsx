import MemberBadge from "@/components/MemberBadge";
import Link from "next/link";
import ProfileLink from "@/components/ProfileLink";

const LINKS = ["Missions", "Departments", "Archive"];

export default function Header() {
  return (
    <header className="border-b-[3px] border-ink bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 lg:px-6">
       <Link href="/">
          <div className="font-pixel text-2xl leading-none">ODD SOCIETY®</div>
          <div className="text-xs text-mute">An organisation for the unnecessarily curious.</div>
        </Link>
        <nav className="ml-auto flex items-center gap-1 font-pixel">
          {LINKS.map((l) => (
            <a key={l} href="#" className="rounded-lg px-3 py-1 hover:bg-lime">{l}</a>
          ))}
          <button aria-label="Notifications" className="relative rounded-lg px-2 py-1 hover:bg-lime">
            ✉<span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-reject" />
          </button>
          <ProfileLink />
          <MemberBadge />
        </nav>
      </div>
    </header>
  );
}