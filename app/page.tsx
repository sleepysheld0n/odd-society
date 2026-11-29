import Tower from "@/components/Tower";
import QuizPanel from "@/components/QuizPanel";
import ProgressPanel from "@/components/ProgressPanel";
import StickyNote from "@/components/StickyNote";

export default function Home() {
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr_300px]">
      <div className="order-2 lg:order-none"><Tower /></div>
      <div className="order-1 lg:order-none"><QuizPanel /></div>
      <div className="order-3 flex flex-col gap-6 lg:order-none">
        <ProgressPanel />
        <StickyNote />
      </div>
    </div>
  );
}