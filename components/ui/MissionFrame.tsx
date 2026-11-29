export default function MissionFrame({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-3xl border-[3px] border-ink bg-paper shadow-hard ${className}`}>
      <div className="bg-ink px-5 py-3 font-mono text-lg font-bold tracking-wide text-lime sm:text-xl">
        MISSION #042
      </div>
      <div className="p-5 sm:p-8">{children}</div>
    </div>
  );
}