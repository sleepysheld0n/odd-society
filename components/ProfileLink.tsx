"use client";
import Link from "next/link";
import { useMember } from "@/lib/useMember";
import { pill } from "@/lib/ui";

export default function ProfileLink() {
  const member = useMember();
  return (
    <Link href={member ? `/members/${member.member_id}` : "#"} className={pill}>
      Profile
    </Link>
  );
}