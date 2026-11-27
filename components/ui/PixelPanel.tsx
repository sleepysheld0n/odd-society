export default function PixelPanel({
  title, children, className = "",
}: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border-[3px] border-ink bg-paper p-4 shadow-hard ${className}`}>
      {title && (
        <h2 className="mb-3 font-pixel text-sm uppercase tracking-widest text-mute">{title}</h2>
      )}
      {children}
    </section>
  );
}