"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// Whether to SHOW bank sync. This is only UI — the Edge Functions enforce it.
export function usePluggyAccess(): boolean {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const owner = process.env.NEXT_PUBLIC_PLUGGY_OWNER_ID;
    if (!owner || !supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setAllowed(data.session?.user.id === owner));
  }, []);

  return allowed;
}
