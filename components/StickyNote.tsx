export default function StickyNote() {
  return (
    <div className="rotate-[-2deg] border-2 border-ink bg-sun p-4 shadow-hard transition-transform hover:rotate-0">
      <div className="mb-1 font-pixel text-xs uppercase tracking-widest">Fun fact</div>
      <p className="text-sm font-semibold">
        Placeholder: a real, slightly suspicious fact goes here.
      </p>
    </div>
  );
}