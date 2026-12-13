import "server-only";
import { NextAuthOptions, type Session } from "next-auth";
import { getServerSession } from "next-auth/next";
import GoogleProvider from "next-auth/providers/google";
import { NextResponse } from "next/server";
import { getAdminDbCustom } from "@/lib/firebaseAdmin";

const SECURITY_CONFIG = {
  MAX_EMAIL_LENGTH: 254,
  MAX_NAME_LENGTH: 100,
  MAX_PSEUDO_LENGTH: 50,
  EMAIL_REGEX: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  NAME_REGEX: /^[a-zA-Z0-9\s\-'\.]+$/,
  PSEUDO_REGEX: /^[a-zA-Z0-9_\-]{2,50}$/,
};

function sanitizeString(
  input: string | undefined | null,
  maxLength: number,
): string {
  if (!input || typeof input !== "string") return "";

  return input
    .trim()
    .replace(/[<>\"'&]/g, "")
    .replace(/\s+/g, " ")
    .substring(0, maxLength);
}

function validateAndSanitizeEmail(
  email: string | undefined | null,
): string | null {
  if (!email) return null;

  const sanitized = sanitizeString(
    email,
    SECURITY_CONFIG.MAX_EMAIL_LENGTH,
  ).toLowerCase();

  if (!SECURITY_CONFIG.EMAIL_REGEX.test(sanitized)) {
    return null;
  }

  return sanitized;
}

function validateAndSanitizeName(
  name: string | undefined | null,
  maxLength: number,
  regex: RegExp,
): string {
  if (!name) return "";

  const sanitized = sanitizeString(name, maxLength);

  if (!regex.test(sanitized)) {
    return (
      sanitized.replace(/[^a-zA-Z0-9]/g, "").substring(0, maxLength) || "User"
    );
  }

  return sanitized;
}

function validateGoogleId(googleId: string | undefined): string {
  if (!googleId || typeof googleId !== "string") return "";
  if (googleId.length < 10 || googleId.length > 30) return "";
  return googleId;
}

function sanitizeGoogleProfile(
  profile: { email?: string; name?: string; sub?: string } | undefined,
): {
  email: string | null;
  name: string;
  googleId: string;
} {
  try {
    return {
      email: validateAndSanitizeEmail(profile?.email),
      name: validateAndSanitizeName(
        profile?.name,
        SECURITY_CONFIG.MAX_NAME_LENGTH,
        SECURITY_CONFIG.NAME_REGEX,
      ),
      googleId: validateGoogleId(profile?.sub),
    };
  } catch {
    return {
      email: validateAndSanitizeEmail(profile?.email),
      name: profile?.name || "User",
      googleId: profile?.sub || "",
    };
  }
}

function sanitizeFirestoreData(
  data: { pseudo?: string; role?: string; credits?: number } | undefined,
): {
  pseudo: string;
  role: "user" | "admin";
  credits: number;
} {
  return {
    pseudo: validateAndSanitizeName(
      data?.pseudo,
      SECURITY_CONFIG.MAX_PSEUDO_LENGTH,
      SECURITY_CONFIG.PSEUDO_REGEX,
    ),
    role: data?.role === "admin" || data?.role === "user" ? data.role : "user",
    credits:
      typeof data?.credits === "number" &&
      data.credits >= 0 &&
      data.credits <= 5000
        ? data.credits
        : 20,
  };
}

function validateEnvironmentVariables(): {
  googleClientId: string;
  googleClientSecret: string;
  nextAuthSecret: string;
} {
  const isBuildTime =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NEXT_PHASE === "phase-development-build";

  const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  const nextAuthSecret = process.env.NEXTAUTH_SECRET || "";

  if (!isBuildTime) {
    if (!googleClientId)
      throw new Error("GOOGLE_CLIENT_ID environment variable is required");
    if (!googleClientSecret)
      throw new Error("GOOGLE_CLIENT_SECRET environment variable is required");
    if (!nextAuthSecret)
      throw new Error("NEXTAUTH_SECRET environment variable is required");
  }

  return {
    googleClientId: googleClientId || "build-time-placeholder",
    googleClientSecret: googleClientSecret || "build-time-placeholder",
    nextAuthSecret: nextAuthSecret || "build-time-placeholder",
  };
}

const envConfig = validateEnvironmentVariables();

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: envConfig.googleClientId,
      clientSecret: envConfig.googleClientSecret,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope: "openid email profile",
        },
      },
    }),
  ],

  secret: envConfig.nextAuthSecret,

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  theme: {
    colorScheme: "light",
    logo: "/assets/logo.png",
  },

  callbacks: {
    async signIn({ user, profile }) {
      try {
        const sanitizedProfile = sanitizeGoogleProfile(profile);

        if (!sanitizedProfile.email) return false;

        const sanitizedEmail = validateAndSanitizeEmail(user.email);
        if (!sanitizedEmail || sanitizedEmail !== sanitizedProfile.email)
          return false;

        const adminDb = await getAdminDbCustom();
        const usersRef = adminDb.collection("users");

        const existingQuery = usersRef.where("email", "==", sanitizedEmail);
        const existingSnapshot = await existingQuery.get();

        if (!existingSnapshot.empty) {
          const userDoc = existingSnapshot.docs[0];
          const userData = userDoc.data();
          const sanitizedData = sanitizeFirestoreData(userData);

          await userDoc.ref.update({ lastLoginAt: new Date() });

          user.id = userDoc.id;
          user.pseudo = sanitizedData.pseudo;
          user.role = sanitizedData.role;
          user.credits = sanitizedData.credits;
          return true;
        }

        user.isNewUser = true;
        user.googleId = sanitizedProfile.googleId;
        user.name = sanitizedProfile.name;
        return true;
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.error("Auth signIn error:", error);
        }
        return false;
      }
    },

    async jwt({ token, user, account }) {
      if (user) {
        token.id = sanitizeString(user.id, 50);
        token.pseudo = sanitizeString(
          user.pseudo,
          SECURITY_CONFIG.MAX_PSEUDO_LENGTH,
        );
        token.role =
          user.role === "admin" || user.role === "user" ? user.role : "user";
        token.credits =
          typeof user.credits === "number" &&
          user.credits >= 0 &&
          user.credits <= 10000
            ? user.credits
            : 20;
        token.isNewUser = Boolean(user.isNewUser);
        token.googleId = sanitizeString(user.googleId, 50);
      }

      if (account) {
        token.accessToken = sanitizeString(account.access_token, 500);
      }

      if (token.email && !token.pseudo) {
        try {
          const sanitizedEmail = validateAndSanitizeEmail(
            token.email as string,
          );
          if (!sanitizedEmail) return token;

          const adminDb = await getAdminDbCustom();
          const usersRef = adminDb.collection("users");
          const existingQuery = usersRef.where("email", "==", sanitizedEmail);
          const existingSnapshot = await existingQuery.get();

          if (!existingSnapshot.empty) {
            const userData = existingSnapshot.docs[0].data();
            const sanitizedData = sanitizeFirestoreData(userData);

            token.id = existingSnapshot.docs[0].id;
            token.pseudo = sanitizedData.pseudo;
            token.role = sanitizedData.role;
            token.credits = sanitizedData.credits;
            token.isNewUser = false;
          }
        } catch {
          // Silent error handling
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session?.user && token) {
        session.user.id = token.id as string;
        session.user.pseudo = token.pseudo as string;
        session.user.role = (token.role as "user" | "admin") || "user";
        session.user.credits = (token.credits as number) || 20;
        session.user.isNewUser = token.isNewUser as boolean;
        session.user.googleId = token.googleId as string;
        session.accessToken = token.accessToken as string;
      }
      return session;
    },
  },

  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: true,
        maxAge: 30 * 24 * 60 * 60,
      },
    },
    callbackUrl: {
      name: `next-auth.callback-url`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: true,
        maxAge: 15 * 60,
      },
    },
    csrfToken: {
      name: `next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: true,
        maxAge: 15 * 60,
      },
    },
  },

  useSecureCookies: true,

  logger: {
    error(code, metadata) {
      if (process.env.NODE_ENV === "development") {
        console.error("NextAuth error:", code, metadata);
      }
    },
    warn(code) {
      if (process.env.NODE_ENV === "development") {
        console.warn("NextAuth warning:", code);
      }
    },
    debug() {
      // Disabled in production
    },
  },
};

/**
 * Fetches the current session for a route handler and checks it has a user email.
 * On success, returns `{ session }`. On failure, returns `{ unauthorized }` - a ready-to-return
 * 401 response - so each route keeps its own error body while sharing the session check itself.
 *
 * ```ts
 * const { session, unauthorized } = await requireSession();
 * if (unauthorized) return unauthorized;
 * ```
 */
export async function requireSession(
  unauthorizedBody: Record<string, unknown> = { error: "Unauthorized" },
): Promise<
  | { session: Session & { user: { email: string } }; unauthorized: null }
  | { session: null; unauthorized: NextResponse }
> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return {
      session: null,
      unauthorized: NextResponse.json(unauthorizedBody, { status: 401 }),
    };
  }
  return {
    session: session as Session & { user: { email: string } },
    unauthorized: null,
  };
}

/**
 * Fetches the current session for a Server Action and checks it has a user email.
 * A Server Action is a public endpoint, so every action must call this itself.
 * Throws instead of returning a response, since actions report errors to their caller.
 */
export async function requireActionSession(): Promise<
  Session & { user: { email: string } }
> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    throw new Error("Unauthorized");
  }
  return session as Session & { user: { email: string } };
}
