"use client";

import { Suspense } from "react";
import { SessionProvider } from "next-auth/react";
import { NavigationProvider } from "@/contexts/NavigationContext";
import RouteLoader from "./RouteLoader";

// Wrapper with Suspense for NavigationProvider (required for useSearchParams)
function NavigationWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <NavigationProvider>
        {children}
        <RouteLoader />
      </NavigationProvider>
    </Suspense>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <NavigationWrapper>{children}</NavigationWrapper>
    </SessionProvider>
  );
}
