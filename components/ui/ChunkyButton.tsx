export default function ChunkyButton(
  { className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>
) {
  return (
    <button
      {...props}
      className={`rounded-xl border-[3px] border-ink bg-lime px-6 py-2 font-pixel text-lg shadow-hard
        transition-transform hover:-translate-y-0.5
        active:translate-x-[3px] active:translate-y-[3px] active:shadow-none
        disabled:cursor-not-allowed disabled:bg-mute/30 disabled:shadow-none ${className}`}
    />
  );
}