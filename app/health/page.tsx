import Tower from "@/components/Tower";
import CurrentFloor from "@/components/CurrentFloor";
import QuizPanel from "@/components/QuizPanel";
import Mascot from "@/components/Mascot";
import ProgressPanel from "@/components/ProgressPanel";
import ScorePanel from "@/components/ScorePanel";
import StickyNote from "@/components/StickyNote";

export default function Home() {
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)_300px]">
      <div className="order-2 flex flex-col gap-4 lg:order-none">
        <Tower />
        <CurrentFloor />
      </div>
      <div className="order-1 lg:order-none">
        <QuizPanel />
        <Mascot />
      </div>
      <div className="order-3 flex flex-col gap-4 lg:order-none">
        <ProgressPanel />
        <ScorePanel />
        <StickyNote />
      </div>
    </div>
  );
}