"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useNavigationRouter } from "@/hooks/useNavigationRouter";
import Image from "next/image";
import { setupUser } from "@/lib/actions/users";

// Disable prerendering for this authentication page
export const dynamic = "force-dynamic";

export default function SetupPseudoPage() {
  // Hooks must be called unconditionally at the top
  const { data: session, update, status } = useSession();
  const router = useNavigationRouter();
  const [pseudo, setPseudo] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [showCloseOption, setShowCloseOption] = useState(false);

  // Redirect if no session - must be before any conditional returns
  useEffect(() => {
    if (!session && status !== "loading") {
      router.push("/auth/signin");
    }
  }, [session, status, router]);

  // Avoid prerender errors - conditional return after hooks
  if (typeof window === "undefined") {
    return null;
  }

  const validatePseudo = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return "Please enter a username";
    if (trimmed.length < 2)
      return "Username must contain at least 2 characters";
    if (trimmed.length > 30) return "Username cannot exceed 30 characters";
    if (!/^[a-zA-Z0-9À-ÿ\s\-_]+$/.test(trimmed))
      return "Username contains invalid characters";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validatePseudo(pseudo);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError("");
    setSuccess("");
    setShowCloseOption(false);

    if (!session?.user?.email) {
      setError("Invalid session, please sign in again");
      setIsLoading(false);
      return;
    }

    try {
      // Secure retrieval of googleId from token
      const tokenResponse = await fetch("/api/auth/session-data");

      if (!tokenResponse.ok) {
        throw new Error("Failed to get session data");
      }
      const tokenData = await tokenResponse.json();

      const { userId } = await setupUser(
        pseudo.trim(),
        session.user.name || "",
        tokenData.user?.googleId || "",
      );

      await update({
        ...session,
        user: {
          ...session.user,
          id: userId,
          pseudo: pseudo.trim(),
          role: "user",
          isNewUser: false,
        },
        // Force server-side token revalidation
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });

      setSuccess(
        `🎉 Congratulations ${pseudo.trim()}! Your account has been created successfully.`,
      );

      setTimeout(() => {
        router.push("/");
      }, 2000);
    } catch (error) {
      if (error instanceof Error) {
        switch (error.message) {
          case "ACCOUNT_EXISTS":
            setError(
              "⚠️ Account already exists! Your username may have been set during a previous sign-in.",
            );
            setShowCloseOption(true);
            break;
          case "INVALID_PSEUDO_LENGTH":
            setError("Username must contain between 2 and 30 characters");
            break;
          case "MISSING_REQUIRED_FIELDS":
            setError("Missing information, please sign in again");
            break;
          default:
            setError(`An error occurred: ${error.message}. Please try again.`);
        }
      } else {
        setError("An error occurred, please try again");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseWindow = () => {
    if (typeof window !== "undefined") {
      window.close();
      // If window.close() doesn't work (modern browser), redirect
      setTimeout(() => {
        router.push("/");
      }, 500);
    }
  };

  if (!session) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-3">
        <div className="text-center mb-0">
          <div className="mx-auto w-50 h-50 sm:w-58 sm:h-58 md:w-66 md:h-66 mb-0 relative">
            <Image
              src="/assets/logo.png"
              alt="Logo"
              fill
              className="object-contain rounded-lg"
              priority
              sizes="(max-width: 640px) 160px, (max-width: 768px) 192px, 224px"
            />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1 -mt-6">
            Welcome {session.user?.name || "new user"}!
          </h1>
          <p className="text-gray-600">
            Choose your username to complete your registration
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="pseudo"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Your username *
            </label>
            <input
              id="pseudo"
              type="text"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Enter your username..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              disabled={isLoading || !!success}
              maxLength={30}
              autoFocus
              autoComplete="off"
            />
            <p className="text-xs text-gray-500 mt-1">
              Between 2 and 30 characters • Letters, numbers, spaces, hyphens
              and underscores allowed
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
              {showCloseOption && (
                <div className="mt-3 pt-3 border-t border-red-200">
                  <button
                    type="button"
                    onClick={handleCloseWindow}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    Close this window
                  </button>
                </div>
              )}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
              {success}
              <div className="mt-2 text-xs text-green-600">
                Automatic redirection in progress...
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !pseudo.trim() || !!success}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Creating your account...
              </span>
            ) : (
              "Create my account"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
