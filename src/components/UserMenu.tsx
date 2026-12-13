"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useNavigationRouter } from "@/hooks/useNavigationRouter";
import Image from "next/image";
import { getCurrentUser } from "@/lib/actions/users";

export default function UserMenu() {
  const { data: session, status, update } = useSession();
  const router = useNavigationRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [localCredits, setLocalCredits] = useState<number | null>(null);
  const [showCreditsPopup, setShowCreditsPopup] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const lastRefreshRef = useRef<number>(0);
  const hasInitializedRef = useRef<boolean>(false);

  const refreshCredits = useCallback(
    async (force = false) => {
      if (!session?.user?.email) return;

      // Throttle: avoid refreshing too often (min 10s between calls)
      const now = Date.now();
      const timeSinceLastRefresh = now - lastRefreshRef.current;
      if (!force && timeSinceLastRefresh < 10000) {
        return;
      }

      lastRefreshRef.current = now;

      try {
        const user = await getCurrentUser();
        if (user && typeof user.credits === "number") {
          setLocalCredits(user.credits);

          await update({
            ...session,
            user: {
              ...session.user,
              credits: user.credits,
            },
          });
        }
      } catch (error) {
        console.error("Failed to refresh credits:", error);
      }
    },
    [session, update],
  );

  useEffect(() => {
    if (session?.user?.credits !== undefined && localCredits === null) {
      setLocalCredits(session.user.credits);
    }
  }, [session?.user?.credits, localCredits]);

  useEffect(() => {
    if (session?.user?.email && !hasInitializedRef.current) {
      refreshCredits(true);
      hasInitializedRef.current = true;
    }
  }, [session?.user?.email, refreshCredits]);

  // Refresh credits only when navigating to the Card Creator page ('/') from elsewhere,
  // and only after the initial load (avoids a double refresh on mount)
  useEffect(() => {
    if (pathname === "/" && session?.user?.email && hasInitializedRef.current) {
      refreshCredits();
    }
  }, [pathname, session?.user?.email, refreshCredits]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleCreditsUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ credits?: number }>;
      if (customEvent.detail?.credits !== undefined) {
        setLocalCredits(customEvent.detail.credits);
      } else {
        refreshCredits();
      }
    };

    window.addEventListener("credits-updated", handleCreditsUpdate);
    return () =>
      window.removeEventListener("credits-updated", handleCreditsUpdate);
  }, [refreshCredits]);

  useEffect(() => {
    if (session?.user?.isNewUser) {
      // Defer navigation to avoid a render-phase error
      setTimeout(() => {
        router.push("/auth/setup-pseudo");
      }, 0);
    }
  }, [session, router]);

  // Avoid showing a loader that makes the menu disappear; only show sign-in when truly unauthenticated
  if (!session && status !== "loading") {
    return (
      <button
        onClick={() => signIn()}
        className="nav-btn nav-btn-highlighted cursor-pointer"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 4C13.0609 4 14.0783 4.42143 14.8284 5.17157C15.5786 5.92172 16 6.93913 16 8C16 9.06087 15.5786 10.0783 14.8284 10.8284C14.0783 11.5786 13.0609 12 12 12C10.9391 12 9.92172 11.5786 9.17157 10.8284C8.42143 10.0783 8 9.06087 8 8C8 6.93913 8.42143 5.92172 9.17157 5.17157C9.92172 4.42143 10.9391 4 12 4ZM12 14C16.42 14 20 15.79 20 18V20H4V18C4 15.79 7.58 14 12 14Z" />
        </svg>
        Sign in
      </button>
    );
  }

  if (status === "loading" && !session) {
    return (
      <div className="relative flex items-center gap-2">
        <div className="credit-counter opacity-50">
          <span className="credit-amount">--</span>
          <span className="credit-label">credits</span>
        </div>

        <div className="nav-btn">
          <div className="w-6 h-6 rounded-full bg-slate-600/50 animate-pulse"></div>
          <span className="hidden sm:inline text-slate-400">Loading...</span>
          <svg
            className="w-4 h-4 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="relative flex items-center gap-2" ref={menuRef}>
      <div
        className="credit-counter cursor-pointer"
        onClick={() => {
          refreshCredits(true); // force refresh, bypassing throttling
          setShowCreditsPopup(true);
        }}
        title="Click to refresh credits and buy more"
      >
        <span className="credit-amount">
          {localCredits ?? session.user.credits ?? 0}
        </span>
        <span className="credit-label">credits</span>
      </div>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="nav-btn cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {session.user.image ? (
          <Image
            src={session.user.image}
            alt={session.user.name || "User"}
            width={24}
            height={24}
            className="rounded-full"
          />
        ) : (
          <div className="w-6 h-6 rounded-full flex items-center justify-center bg-gradient-to-br from-gold to-[#9f7a30]">
            <span className="text-xs font-bold text-[#1a1f2e]">
              {session.user.name?.[0] || session.user.email?.[0] || "U"}
            </span>
          </div>
        )}
        <span className="hidden sm:inline">
          {session.user.pseudo || session.user.name || "User"}
        </span>
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      <div
        className={`user-menu-dropdown absolute right-0 top-full mt-2 w-56 transition-all duration-200 origin-top-right ${
          isOpen
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
        style={{ zIndex: 9999 }}
      >
        <div className="user-menu-header px-4 py-3">
          <p className="user-menu-name text-sm font-semibold">
            {session.user.pseudo || session.user.name}
          </p>
          <p className="user-menu-email text-xs">{session.user.email}</p>
        </div>

        <div className="py-1">
          <button
            onClick={() => {
              router.push("/decks");
              setIsOpen(false);
            }}
            className="user-menu-item w-full text-left px-4 py-2.5 text-sm cursor-pointer flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 6.75c-1.25-1-2.75-1.5-4.5-1.5S4 5.75 3 6.75v10.5c1-1 2.5-1.5 4.5-1.5s3.25.5 4.5 1.5V6.75z" />
              <path d="M12 6.75c1.25-1 2.75-1.5 4.5-1.5S20 5.75 21 6.75v10.5c-1-1-2.5-1.5-4.5-1.5s-3.25.5-4.5 1.5V6.75z" />
              <path d="M12 6.75v10.5" />
            </svg>
            My Decks
          </button>

          {session.user.isNewUser && (
            <button
              onClick={() => {
                router.push("/auth/setup-pseudo");
                setIsOpen(false);
              }}
              className="user-menu-item user-menu-item-profile w-full text-left px-4 py-2.5 text-sm cursor-pointer flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              Complete my profile
            </button>
          )}
        </div>

        <div className="user-menu-divider pt-1 pb-1">
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="user-menu-item user-menu-item-signout w-full text-left px-4 py-2.5 text-sm cursor-pointer flex items-center gap-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Sign out
          </button>
        </div>
      </div>

      {showCreditsPopup && (
        <div className="fixed inset-0 flex items-center justify-center z-[100] bg-black/70 backdrop-blur-sm">
          <div className="panel max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-title font-bold text-gold drop-shadow-md">
                Need More Credits?
              </h3>
              <button
                onClick={() => setShowCreditsPopup(false)}
                className="text-slate-400 hover:text-red-400 hover:scale-110 transition-all duration-200"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="mb-6">
              <p className="text-center font-body text-foreground leading-relaxed">
                For now, please ask Aurélien for more credits.
              </p>
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => setShowCreditsPopup(false)}
                className="btn-primary px-6 py-2.5 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
