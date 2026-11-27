import { DEMO_USER } from "@/lib/ranks";

const LINKS = ["Missions", "Departments", "Archive", "Profile"];

export default function Header() {
  return (
    <header className="border-b-[3px] border-ink bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 lg:px-6">
        <div>
          <div className="font-pixel text-2xl leading-none">ODD SOCIETY®</div>
          <div className="text-xs text-mute">An organisation for the unnecessarily curious.</div>
        </div>
        <nav className="ml-auto flex items-center gap-1 font-pixel">
          {LINKS.map((l) => (
            <a key={l} href="#" className="rounded-lg px-3 py-1 hover:bg-lime">{l}</a>
          ))}
          <button aria-label="Notifications" className="relative rounded-lg px-2 py-1 hover:bg-lime">
            ✉<span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-reject" />
          </button>
          <span className="ml-2 rounded-md border-2 border-ink bg-sun px-2 py-1 font-mono text-xs">
            {DEMO_USER.memberId}
          </span>
        </nav>
      </div>
    </header>
  );
}