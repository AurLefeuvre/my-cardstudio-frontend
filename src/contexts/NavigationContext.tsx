"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface NavigationContextType {
  isNavigating: boolean;
  startNavigation: () => void;
}

const NavigationContext = createContext<NavigationContextType | null>(null);

export function useNavigation() {
  const context = useContext(NavigationContext);
  if (!context) {
    // Return a safe fallback if used outside provider
    return {
      isNavigating: false,
      startNavigation: () => {},
    };
  }
  return context;
}

export function NavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isNavigating, setIsNavigating] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // When pathname or searchParams change, navigation is complete
    setIsNavigating(false);
  }, [pathname, searchParams]);

  const startNavigation = useCallback(() => {
    setIsNavigating(true);
  }, []);

  // Intercept link clicks to trigger loading state
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest("a");

      if (link) {
        const href = link.getAttribute("href");
        // Check if it's an internal navigation link (not external, not anchor, not special)
        if (
          href &&
          href.startsWith("/") &&
          !href.startsWith("//") &&
          !link.hasAttribute("download") &&
          link.target !== "_blank" &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.shiftKey
        ) {
          // Check if it's actually a route change (not same page)
          const currentPath = window.location.pathname + window.location.search;
          if (href !== currentPath && href !== pathname) {
            setIsNavigating(true);
          }
        }
      }
    };

    // Also intercept router.push calls by listening for popstate
    const handlePopState = () => {
      setIsNavigating(true);
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [pathname]);

  return (
    <NavigationContext.Provider value={{ isNavigating, startNavigation }}>
      {children}
    </NavigationContext.Provider>
  );
}
