"use client";
import { useMember } from "@/lib/useMember";

export default function MemberBadge() {
  const member = useMember();
  return (
    <span className="rounded-xl bg-ink px-3 py-1.5 font-mono text-[11px] leading-tight text-paper">
      <span className="flex items-center gap-1.5">
        MEMBER ID: <span className="h-2 w-2 rounded-full bg-lime" />
      </span>
      <span className="font-bold text-lime">{member?.member_id ?? "ODD-······"}</span>
    </span>
  );
}