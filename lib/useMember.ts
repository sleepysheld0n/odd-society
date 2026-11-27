"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Member = {
  id: string;
  member_id: string;
  username: string;
  total_xp: number;
};

let cache: Member | null = null;
let inflight: Promise<Member | null> | null = null;
const listeners = new Set<(m: Member | null) => void>();

async function loadMember(): Promise<Member | null> {
  const supabase = createClient();

  let { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("Guest sign-in failed:", error.message);
      return null;
    }
    session = data.session;
  }
  if (!session) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, member_id, username, total_xp")
    .eq("id", session.user.id)
    .single();
  return profile;
}

// Resolves once the member is signed in and their profile is loaded
export function ensureMember(): Promise<Member | null> {
  inflight ??= loadMember().then((m) => (cache = m));
  return inflight.then(() => cache);
}

// Call after something changes the member's data (e.g. finishing a quiz)
export async function refreshMember() {
  cache = await loadMember();
  listeners.forEach((l) => l(cache));
}

export function useMember() {
  const [member, setMember] = useState<Member | null>(cache);
  useEffect(() => {
    listeners.add(setMember);
    ensureMember().then(() => setMember(cache));
    return () => { listeners.delete(setMember); };
  }, []);
  return member;
}