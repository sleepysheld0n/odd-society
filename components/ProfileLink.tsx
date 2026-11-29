"use client";
import Link from "next/link";
import { useMember } from "@/lib/useMember";

export default function ProfileLink() {
  const member = useMember();
  return (
    <Link
      href={member ? `/members/${member.member_id}` : "#"}
      className="rounded-lg px-3 py-1 hover:bg-lime"
    >
      Profile
    </Link>
  );
}