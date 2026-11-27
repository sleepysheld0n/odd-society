"use client";
import { useMember } from "@/lib/useMember";

export default function MemberBadge() {
  const member = useMember();
  return (
    <span className="ml-2 rounded-md border-2 border-ink bg-sun px-2 py-1 font-mono text-xs">
      {member?.member_id ?? "ODD-······"}
    </span>
  );
}