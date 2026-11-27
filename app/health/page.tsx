import { Suspense } from "react";
import { createClient } from "@supabase/supabase-js";

async function Ranks() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const { data, error } = await supabase.from("ranks").select("*").order("level");
  return (
    <pre className="p-6 font-mono text-xs">{JSON.stringify(error ?? data, null, 2)}</pre>
  );
}

export default function Health() {
  return (
    <Suspense fallback={<p className="p-6 font-mono text-xs">Loading ranks…</p>}>
      <Ranks />
    </Suspense>
  );
}