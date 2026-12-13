import { useCallback, useEffect, useState } from "react";
import type { Session } from "next-auth";
import { getCurrentUser } from "@/lib/actions/users";

/** Fetches and exposes the signed-in user's long-term chat memory from Firestore. */
export function useUserMemory(session: Session | null) {
  const [userMemory, setUserMemory] = useState<Record<string, unknown> | null>(
    null,
  );

  const fetchUserMemory = useCallback(async () => {
    if (!session?.user?.email) return;
    try {
      const user = await getCurrentUser();
      setUserMemory(user?.user_memory || null);
    } catch (error) {
      console.error("Failed to fetch user memory:", error);
      setUserMemory(null);
    }
  }, [session?.user?.email]);

  useEffect(() => {
    if (session?.user?.email) {
      fetchUserMemory();
    }
  }, [session?.user?.email, fetchUserMemory]);

  return { userMemory, setUserMemory };
}
