"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useNavigation } from "@/contexts/NavigationContext";

/**
 * Custom router hook that triggers the loading state when navigating
 * Use this instead of useRouter() when you want to show the loading animation
 */
export function useNavigationRouter() {
  const router = useRouter();
  const { startNavigation } = useNavigation();

  const push = useCallback(
    (href: string, options?: Parameters<typeof router.push>[1]) => {
      startNavigation();
      router.push(href, options);
    },
    [router, startNavigation],
  );

  const replace = useCallback(
    (href: string, options?: Parameters<typeof router.replace>[1]) => {
      startNavigation();
      router.replace(href, options);
    },
    [router, startNavigation],
  );

  return {
    ...router,
    push,
    replace,
  };
}
